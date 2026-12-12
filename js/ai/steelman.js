/*
 * How it works: "steelman" = presenting the other side at its strongest. We take
 * the user's stance (For by default), send the OPPOSITE side's arguments to the
 * LanguageModel with a supportive-coach system prompt, and stream the answer;
 * Stop interrupts it.
 */
import { languageModelOptions, create, stream, label, withStop, isAbort } from './ai-core.js';
import { STEELMAN_SYSTEM, STEELMAN_PROMPT } from './prompts.js';

export async function initSteelman(getMotion, getSide) {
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
    const motion = getMotion();
    const userSide = getSide() ?? 'pro';
    const opposite = userSide === 'pro' ? 'con' : 'pro';
    button.disabled = true;
    output.replaceChildren();
    const block = document.createElement('div');
    block.className = 'c-ai-block';
    block.innerHTML = `<h3>The best of the ${opposite === 'pro' ? 'For' : 'Against'} side</h3><p></p>`;
    output.append(block);
    let session;
    try {
      await withStop(stop, async (signal) => {
        session = await create('LanguageModel', { ...langs, initialPrompts: [{ role: 'system', content: STEELMAN_SYSTEM }] }, progress, signal);
        const args = motion[opposite].map((a) => `- ${a.text}`).join('\n');
        await stream(session.promptStreaming(STEELMAN_PROMPT(motion.title, userSide, args), { signal }), block.lastElementChild);
      });
    } catch (error) {
      block.lastElementChild.textContent += isAbort(error) ? ' (stopped)' : 'Generation failed.';
    } finally {
      label(output);
      session?.destroy();
      button.disabled = false;
    }
  });
}
