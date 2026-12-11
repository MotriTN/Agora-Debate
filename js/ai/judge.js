/*
 * Comment ça marche : à la fin des 3 manches, la transcription du match est envoyée
 * à une NOUVELLE session LanguageModel avec un prompt de juge impartial. On passe
 * responseConstraint = JUDGE_SCHEMA : le modèle doit répondre en JSON avec quatre
 * notes entières de 0 à 10 (logique, preuves, clarté, respect) et un retour écrit.
 * La fiche est ensuite affichée dans un <dialog>. Sans IA, c'est le verdict de la
 * démo (data/arena-demo.json) qui est affiché.
 */
import { create, label } from './ai-core.js';
import { JUDGE_SYSTEM, JUDGE_PROMPT, JUDGE_SCHEMA } from './prompts.js';

const CRITERIA = [
  ['logique', 'Logique'],
  ['preuves', 'Preuves'],
  ['clarte', 'Clarté'],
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
  if (!generated) feedback.textContent = `Verdict du match de démonstration (écrit à la main). ${verdict.feedback}`;
  dialog.showModal();
}

export function total(verdict) {
  return CRITERIA.reduce((sum, [key]) => sum + verdict[key], 0);
}

export { label };
