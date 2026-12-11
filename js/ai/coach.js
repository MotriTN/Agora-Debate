/*
 * Comment ça marche : sur le formulaire, le « Coach IA » analyse l'argument avant
 * l'envoi. On envoie le texte au LanguageModel avec responseConstraint = COACH_SCHEMA :
 * la réponse est un JSON { tone, fallacies[], suggestion }. On affiche le ton, les
 * sophismes repérés et une reformulation. L'utilisateur choisit : « Utiliser la
 * suggestion » remplace son texte (il peut encore le modifier), « Ignorer » ferme.
 * Le coach n'empêche jamais l'envoi : la décision reste à l'auteur.
 */
import { languageModelOptions, create, label, withStop, isAbort } from './ai-core.js';
import { COACH_SYSTEM, COACH_PROMPT, COACH_SCHEMA } from './prompts.js';
import { announce } from '../a11y.js';

const TONE = { respectueux: 'Respectueux', neutre: 'Neutre', agressif: 'Agressif' };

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
      output.textContent = 'Écrivez au moins quelques phrases avant de lancer l’analyse.';
      return;
    }
    run.disabled = true;
    choice.hidden = true;
    output.replaceChildren();
    output.setAttribute('aria-busy', 'true');
    output.textContent = 'Analyse en cours…';
    let session;
    try {
      const result = await withStop(stop, async (signal) => {
        session = await create('LanguageModel', { ...langs, initialPrompts: [{ role: 'system', content: COACH_SYSTEM }] }, box.querySelector('[data-ai-progress]'), signal);
        const motion = form.elements.motion.selectedOptions[0]?.textContent ?? '';
        const raw = await session.prompt(COACH_PROMPT(motion, form.elements.camp.value, text), { responseConstraint: COACH_SCHEMA, signal });
        return JSON.parse(raw);
      });
      suggestion = result.suggestion;
      output.innerHTML = '';
      const tone = document.createElement('p');
      tone.innerHTML = `<strong>Ton :</strong> `;
      tone.append(TONE[result.tone] ?? result.tone);
      const fallacies = document.createElement('div');
      if (result.fallacies.length) {
        fallacies.innerHTML = '<strong>Sophismes possibles :</strong><ul></ul>';
        for (const f of result.fallacies) {
          const li = document.createElement('li');
          li.innerHTML = '<strong></strong> : ';
          li.firstChild.textContent = f.name;
          li.append(f.explanation);
          fallacies.querySelector('ul').append(li);
        }
      } else {
        fallacies.innerHTML = '<p><strong>Sophismes :</strong> aucun repéré.</p>';
      }
      const sug = document.createElement('div');
      sug.innerHTML = '<strong>Suggestion :</strong><p></p>';
      sug.lastChild.textContent = suggestion;
      output.append(tone, fallacies, sug);
      label(output);
      choice.hidden = false;
      announce('Analyse du coach terminée');
    } catch (error) {
      output.textContent = isAbort(error) ? 'Analyse interrompue.' : 'Analyse impossible sur cet appareil.';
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
    announce('Suggestion insérée, vous pouvez encore la modifier');
  });
  box.querySelector('[data-coach-ignore]').addEventListener('click', () => {
    choice.hidden = true;
    output.replaceChildren();
    announce('Suggestion ignorée');
  });
}
