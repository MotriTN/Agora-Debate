/*
 * How it works: after 3 rounds, the match transcript goes to a NEW LanguageModel
 * session with an impartial-judge prompt and responseConstraint = JUDGE_SCHEMA: the
 * model must answer JSON with four integer scores 0–10 (logic, evidence, clarity,
 * respect) and written feedback, shown in a <dialog>. Without AI, the demo verdict
 * (data/arena-demo.json) is shown.
 */
import { create, label } from './ai-core.js';
import { JUDGE_SYSTEM, JUDGE_PROMPT, JUDGE_SCHEMA } from './prompts.js';

const CRITERIA = [
  ['logic', 'Logic'],
  ['evidence', 'Evidence'],
  ['clarity', 'Clarity'],
  ['respect', 'Respect'],
];

export async function judge({ title, side, transcript, langs, progress, signal }) {
  const session = await create('LanguageModel', { ...langs, initialPrompts: [{ role: 'system', content: JUDGE_SYSTEM }] }, progress, signal);
  try {
    const raw = await session.prompt(JUDGE_PROMPT(title, side, transcript), { responseConstraint: JUDGE_SCHEMA, signal });
    const result = JSON.parse(raw);
    for (const [key] of CRITERIA) result[key] = Math.max(0, Math.min(10, Math.round(Number(result[key]) || 0)));
    return result;
  } finally {
    session.destroy();
  }
}

export function showVerdict(verdict, { generated }) {
  const dialog = document.querySelector('[data-judge-dialog]');
  dialog.querySelector('[data-judge-scores]').innerHTML = CRITERIA.map(
    ([key, name]) =>
      `<li class="c-scorecard__row"><span>${name}</span><meter min="0" max="10" low="4" high="7" optimum="10" value="${verdict[key]}">${verdict[key]}/10</meter><span class="c-scorecard__value">${verdict[key]}/10</span></li>`,
  ).join('');
  const feedback = dialog.querySelector('[data-judge-feedback]');
  feedback.textContent = verdict.feedback;
  dialog.querySelector('[data-judge-label]').hidden = !generated;
  if (!generated) feedback.textContent = `Demo match verdict (written by hand). ${verdict.feedback}`;
  dialog.showModal();
}

export function total(verdict) {
  return CRITERIA.reduce((sum, [key]) => sum + verdict[key], 0);
}

export { label };
