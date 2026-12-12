/*
 * How it works: the AI coach checks an argument before posting. The text goes to
 * the LanguageModel with responseConstraint = COACH_SCHEMA, so the answer is JSON
 * { tone, fallacies[], suggestion }. We show the tone, the fallacies found and a
 * rewording; the user chooses "Use the suggestion" or "Ignore". The coach never
 * blocks posting: the author decides. initInlineCoach() does the same in the
 * debate page's composer.
 */
import { languageModelOptions, create, label, withStop, isAbort } from './ai-core.js';
import { COACH_SYSTEM, COACH_PROMPT, COACH_SCHEMA } from './prompts.js';
import { announce } from '../a11y.js';

const TONE = { respectful: 'Respectful', neutral: 'Neutral', aggressive: 'Aggressive' };

export async function initCoach() {
  const box = document.querySelector('[data-coach]');
  const langs = box ? await languageModelOptions() : null;
  if (!langs) return;
  box.hidden = false;
  const form = box.closest('form');
  const run = box.querySelector('[data-coach-run]');
  const stop = box.querySelector('[data-coach-stop]');
  const output = box.querySelector('[data-coach-output]');
  const choice = box.querySelector('[data-coach-choice]');
  let suggestion = '';

  run.addEventListener('click', async () => {
    const text = form.elements.argument.value.trim();
    if (text.length < 20) {
      output.textContent = 'Write a few sentences before running the analysis.';
      return;
    }
    run.disabled = true;
    choice.hidden = true;
    output.replaceChildren();
    output.setAttribute('aria-busy', 'true');
    output.textContent = 'Analysing…';
    let session;
    try {
      const result = await withStop(stop, async (signal) => {
        session = await create('LanguageModel', { ...langs, initialPrompts: [{ role: 'system', content: COACH_SYSTEM }] }, box.querySelector('[data-ai-progress]'), signal);
        const motion = form.elements.motion.selectedOptions[0]?.textContent ?? '';
        const raw = await session.prompt(COACH_PROMPT(motion, form.elements.side.value, text), { responseConstraint: COACH_SCHEMA, signal });
        return JSON.parse(raw);
      });
      suggestion = result.suggestion;
      output.innerHTML = '';
      const tone = document.createElement('p');
      tone.innerHTML = `<strong>Tone:</strong> `;
      tone.append(TONE[result.tone] ?? result.tone);
      const fallacies = document.createElement('div');
      if (result.fallacies.length) {
        fallacies.innerHTML = '<strong>Possible fallacies:</strong><ul></ul>';
        for (const f of result.fallacies) {
          const li = document.createElement('li');
          li.innerHTML = '<strong></strong>: ';
          li.firstChild.textContent = f.name;
          li.append(f.explanation);
          fallacies.querySelector('ul').append(li);
        }
      } else {
        fallacies.innerHTML = '<p><strong>Fallacies:</strong> none found.</p>';
      }
      const sug = document.createElement('div');
      sug.innerHTML = '<strong>Suggestion:</strong><p></p>';
      sug.lastChild.textContent = suggestion;
      output.append(tone, fallacies, sug);
      label(output);
      choice.hidden = false;
      announce('Coach analysis done');
    } catch (error) {
      output.textContent = isAbort(error) ? 'Analysis stopped.' : 'Analysis is not available on this device.';
    } finally {
      output.setAttribute('aria-busy', 'false');
      session?.destroy();
      run.disabled = false;
    }
  });

  box.querySelector('[data-coach-accept]').addEventListener('click', () => {
    form.elements.argument.value = suggestion;
    form.elements.argument.dispatchEvent(new Event('input', { bubbles: true }));
    choice.hidden = true;
    form.elements.argument.focus();
    announce('Suggestion inserted, you can still edit it');
  });
  box.querySelector('[data-coach-ignore]').addEventListener('click', () => {
    choice.hidden = true;
    output.replaceChildren();
    announce('Suggestion ignored');
  });
}

/** Tone check inside the debate page composer (same model call, compact output). */
export async function initInlineCoach(getMotion) {
  const button = document.querySelector('[data-coach-inline]');
  const langs = button ? await languageModelOptions() : null;
  if (!langs) return;
  button.hidden = false;
  const form = button.closest('form');
  const output = form.querySelector('[data-coach-inline-output]');
  button.addEventListener('click', async () => {
    const text = form.elements.body.value.trim();
    if (text.length < 20) return (output.textContent = 'Write a few sentences first.');
    button.disabled = true;
    output.setAttribute('aria-busy', 'true');
    output.textContent = 'Analysing…';
    let session;
    try {
      session = await create('LanguageModel', { ...langs, initialPrompts: [{ role: 'system', content: COACH_SYSTEM }] });
      const r = JSON.parse(await session.prompt(COACH_PROMPT(getMotion().title, form.elements.side.value, text), { responseConstraint: COACH_SCHEMA }));
      output.textContent = `Tone: ${TONE[r.tone] ?? r.tone}. ${r.fallacies.length ? `Possible fallacies: ${r.fallacies.map((f) => f.name).join(', ')}.` : 'No fallacy found.'}\nSuggestion: ${r.suggestion}`;
      label(output);
    } catch {
      output.textContent = 'Analysis is not available on this device.';
    } finally {
      output.setAttribute('aria-busy', 'false');
      session?.destroy();
      button.disabled = false;
    }
  });
}
