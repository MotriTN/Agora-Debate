/*
 * Comment ça marche : « steelman » = présenter le camp adverse sous sa meilleure
 * forme. On demande d'abord à l'utilisateur son camp (son vote local, sinon Pour),
 * puis on envoie au LanguageModel les arguments du camp OPPOSÉ avec un prompt
 * système de coach bienveillant. La réponse s'affiche en flux ; Stop l'interrompt.
 */
import { languageModelOptions, create, stream, label, withStop, isAbort } from './ai-core.js';
import { STEELMAN_SYSTEM, STEELMAN_PROMPT } from './prompts.js';
import { load } from '../storage.js';

export async function initSteelman(motion) {
  const panel = document.querySelector('[data-ai-panel]');
  const button = panel?.querySelector('[data-ai-steelman]');
  const langs = button ? await languageModelOptions() : null;
  if (!langs) return;

  panel.querySelector('[data-ai-unsupported]').hidden = true;
  panel.querySelector('[data-ai-actions]').hidden = false;
  button.hidden = false;
  const output = panel.querySelector('[data-ai-output]');
  const progress = panel.querySelector('[data-ai-progress]');
  const stop = panel.querySelector('[data-ai-stop]');

  button.addEventListener('click', async () => {
    const userSide = load('votes', {})[motion.id] ?? 'pro';
    const opposite = userSide === 'pro' ? 'con' : 'pro';
    button.disabled = true;
    output.replaceChildren();
    const block = document.createElement('div');
    block.className = 'c-ai-block';
    block.innerHTML = `<h3>Le meilleur du camp ${opposite === 'pro' ? 'Pour' : 'Contre'}</h3><p></p>`;
    output.append(block);
    let session;
    try {
      await withStop(stop, async (signal) => {
        session = await create('LanguageModel', { ...langs, initialPrompts: [{ role: 'system', content: STEELMAN_SYSTEM }] }, progress, signal);
        const args = motion[opposite].map((a) => `- ${a.text}`).join('\n');
        await stream(session.promptStreaming(STEELMAN_PROMPT(motion.title, userSide, args), { signal }), block.lastElementChild);
      });
    } catch (error) {
      block.lastElementChild.textContent += isAbort(error) ? ' (interrompu)' : 'La génération a échoué.';
    } finally {
      label(output);
      session?.destroy();
      button.disabled = false;
    }
  });
}
