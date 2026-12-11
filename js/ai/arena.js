/*
 * Comment ça marche : l'Arène oppose l'utilisateur à un adversaire IA en 3 manches.
 * - Au clic sur « Commencer », on crée une session LanguageModel avec initialPrompts :
 *   un prompt système qui fixe la motion, le camp de l'IA (l'opposé de l'utilisateur)
 *   et les règles (court, respectueux, réfuter puis argumenter).
 * - À chaque envoi, la réponse arrive en flux (promptStreaming) dans une bulle ;
 *   le bouton Stop l'interrompt (AbortController). La session garde le fil du débat.
 * - Après la 3e manche, judge.js note la transcription et l'historique est sauvegardé.
 * Sans IA locale, la page garde le match de démonstration écrit à la main.
 */
import { languageModelOptions, create, stream, withStop, isAbort } from './ai-core.js';
import { OPPONENT_SYSTEM } from './prompts.js';
import { judge, showVerdict, total } from './judge.js';
import { load, push } from '../storage.js';
import { announce } from '../a11y.js';

const ROUNDS = 3;
const SIDE_LABEL = { pro: 'Pour', con: 'Contre' };

const $ = (sel) => document.querySelector(sel);
const escapeHTML = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

function bubble(who, text = '') {
  const li = document.createElement('li');
  li.className = `c-bubble c-bubble--${who}`;
  const icon = who === 'user' ? 'users' : 'ai';
  const name = who === 'user' ? 'Vous' : 'Adversaire IA';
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
        `<li class="c-history__item"><strong>${escapeHTML(h.title)}</strong><br>${SIDE_LABEL[h.side]} · ${h.score}/40 · ${new Date(h.date).toLocaleDateString('fr-FR')}</li>`,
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
      announce('Fiche indisponible');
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
    $('[data-arena-sub]').textContent = `Vous défendez le camp ${SIDE_LABEL[side]}. L'IA défend le camp ${SIDE_LABEL[aiSide]}. Ouvrez la manche 1.`;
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
      announce('Match lancé, manche 1');
    } catch {
      $('[data-arena-sub]').textContent = "Impossible de démarrer le modèle sur cet appareil.";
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
    state.transcript.push(`Étudiant (manche ${state.round}) : ${message}`);
    const target = bubble('ai');
    composer.querySelector('[type="submit"]').disabled = true;
    try {
      const reply = await withStop(stop, (signal) =>
        stream(session.promptStreaming(message, { signal }), target, { onChunk: () => target.scrollIntoView({ block: 'nearest' }) }),
      );
      state.transcript.push(`IA : ${reply}`);
    } catch (error) {
      target.textContent += isAbort(error) ? ' (interrompu)' : 'Réponse impossible.';
      state.transcript.push(`IA : ${target.textContent}`);
    } finally {
      composer.querySelector('[type="submit"]').disabled = false;
    }

    if (state.round < ROUNDS) {
      state.round += 1;
      setRound(state.round);
      announce(`Manche ${state.round}`);
      input.focus();
      return;
    }

    setRound(ROUNDS, true);
    composer.hidden = true;
    session.destroy();
    session = null;
    $('[data-arena-sub]').textContent = 'Match terminé. Le juge IA délibère…';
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
      $('[data-arena-sub]').textContent = `Match terminé : ${total(lastVerdict)}/40.`;
      showVerdict(lastVerdict, { generated: true });
    } catch {
      $('[data-arena-sub]').textContent = 'Le juge IA n’a pas pu rendre sa fiche.';
    }
  });
}
