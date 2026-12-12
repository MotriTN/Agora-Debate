/*
 * How it works: the Arena pits the user against an AI opponent over 3 rounds.
 * - On "Start", we create a LanguageModel session with initialPrompts: a system
 *   prompt fixing the motion, the AI's side (opposite to the user's) and the rules.
 * - Each reply streams (promptStreaming) into a bubble; Stop interrupts it
 *   (AbortController). The session keeps the debate's memory.
 * - After round 3, judge.js scores the transcript and the history is saved.
 * Without on-device AI, the page keeps the hand-written demo match.
 */
import { languageModelOptions, create, stream, withStop, isAbort } from './ai-core.js';
import { OPPONENT_SYSTEM } from './prompts.js';
import { judge, showVerdict, total } from './judge.js';
import { load, push } from '../storage.js';
import { announce } from '../a11y.js';

const ROUNDS = 3;
const SIDE_LABEL = { pro: 'For', con: 'Against' };

const $ = (sel) => document.querySelector(sel);
const escapeHTML = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

function bubble(who, text = '') {
  const li = document.createElement('li');
  li.className = `c-bubble c-bubble--${who}`;
  const icon = who === 'user' ? 'users' : 'ai';
  const name = who === 'user' ? 'You' : 'AI opponent';
  li.innerHTML = `<span class="c-bubble__who"><svg class="u-icon" aria-hidden="true" focusable="false"><use href="#i-${icon}"></use></svg> ${name}</span><span></span>`;
  li.lastElementChild.textContent = text;
  $('[data-arena-thread]').append(li);
  li.scrollIntoView({ block: 'nearest' });
  return li.lastElementChild;
}

function setRound(n, done = false) {
  $('[data-arena-round]').textContent = `${Math.min(n, ROUNDS)}/${ROUNDS}`;
  $('[data-arena-rounds]').innerHTML = Array.from({ length: ROUNDS }, (_, i) => {
    const state = i + 1 < n || done ? 'done' : i + 1 === n ? 'current' : 'todo';
    return `<li class="c-rounds__item" data-state="${state}">${i + 1}</li>`;
  }).join('');
}

function renderHistory() {
  const list = $('[data-arena-history]');
  const history = load('arena-history', []);
  if (!history.length) return;
  list.innerHTML = history
    .slice(0, 5)
    .map(
      (h) =>
        `<li class="c-history__item"><strong>${escapeHTML(h.title)}</strong><br>${SIDE_LABEL[h.side]} · ${h.score}/40 · ${new Date(h.date).toLocaleDateString('en-GB')}</li>`,
    )
    .join('');
}

async function loadDemoVerdict() {
  const res = await fetch('data/arena-demo.json');
  return (await res.json()).verdict;
}

export async function initArena() {
  renderHistory();
  const verdictButton = $('[data-arena-verdict]');
  let lastVerdict = null;
  let generated = false;
  verdictButton.addEventListener('click', async () => {
    try {
      showVerdict(lastVerdict ?? (await loadDemoVerdict()), { generated });
    } catch {
      announce('Scorecard unavailable');
    }
  });

  const setup = $('[data-arena-setup]');
  const preset = new URLSearchParams(location.search).get('motion');
  if (preset && setup.elements.motion.querySelector(`option[value="${CSS.escape(preset)}"]`)) setup.elements.motion.value = preset;

  const langs = await languageModelOptions();
  const startButton = setup.querySelector('[data-arena-start]');
  if (!langs) {
    startButton.disabled = true;
    startButton.setAttribute('aria-describedby', 'arena-unsupported');
    setup.querySelector('[data-ai-unsupported]').id = 'arena-unsupported';
    return;
  }
  setup.querySelector('[data-ai-unsupported]').hidden = true;

  const composer = $('[data-arena-composer]');
  const input = composer.elements.message;
  const stop = $('[data-arena-stop]');
  const thread = $('[data-arena-thread]');
  let session = null;
  let state = null;

  setup.addEventListener('submit', async (event) => {
    event.preventDefault();
    session?.destroy();
    const motionId = setup.elements.motion.value;
    const side = setup.elements.side.value;
    const title = setup.elements.motion.selectedOptions[0].textContent;
    const aiSide = side === 'pro' ? 'con' : 'pro';
    state = { motionId, title, side, round: 1, transcript: [] };
    thread.replaceChildren();
    $('[data-arena-heading]').textContent = title;
    $('[data-arena-sub]').textContent = `You defend ${SIDE_LABEL[side]}. The AI defends ${SIDE_LABEL[aiSide]}. Open round 1.`;
    $('[data-arena-side]').textContent = SIDE_LABEL[side];
    setRound(1);
    lastVerdict = null;
    startButton.disabled = true;
    try {
      session = await create(
        'LanguageModel',
        { ...langs, initialPrompts: [{ role: 'system', content: OPPONENT_SYSTEM(title, aiSide) }] },
        setup.querySelector('[data-ai-progress]'),
      );
      composer.hidden = false;
      input.focus();
      announce('Match started, round 1');
    } catch {
      $('[data-arena-sub]').textContent = 'Cannot start the model on this device.';
    } finally {
      startButton.disabled = false;
    }
  });

  composer.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!session || !state) return;
    if (!input.checkValidity()) {
      input.setAttribute('aria-invalid', 'true');
      input.reportValidity();
      return;
    }
    input.removeAttribute('aria-invalid');
    const message = input.value.trim();
    input.value = '';
    bubble('user', message);
    state.transcript.push(`Student (round ${state.round}): ${message}`);
    const target = bubble('ai');
    composer.querySelector('[type="submit"]').disabled = true;
    try {
      const reply = await withStop(stop, (signal) =>
        stream(session.promptStreaming(message, { signal }), target, { onChunk: () => target.scrollIntoView({ block: 'nearest' }) }),
      );
      state.transcript.push(`AI: ${reply}`);
    } catch (error) {
      target.textContent += isAbort(error) ? ' (stopped)' : 'No answer.';
      state.transcript.push(`AI: ${target.textContent}`);
    } finally {
      composer.querySelector('[type="submit"]').disabled = false;
    }

    if (state.round < ROUNDS) {
      state.round += 1;
      setRound(state.round);
      announce(`Round ${state.round}`);
      input.focus();
      return;
    }

    setRound(ROUNDS, true);
    composer.hidden = true;
    session.destroy();
    session = null;
    $('[data-arena-sub]').textContent = 'Match over. The AI judge is deliberating…';
    try {
      lastVerdict = await judge({
        title: state.title,
        side: state.side,
        transcript: state.transcript.join('\n'),
        langs,
        progress: setup.querySelector('[data-ai-progress]'),
      });
      generated = true;
      push('arena-history', { title: state.title, side: state.side, score: total(lastVerdict), date: new Date().toISOString() }, 10);
      renderHistory();
      $('[data-arena-sub]').textContent = `Match over: ${total(lastVerdict)}/40.`;
      showVerdict(lastVerdict, { generated: true });
    } catch {
      $('[data-arena-sub]').textContent = 'The AI judge could not return a scorecard.';
    }
  });
}
