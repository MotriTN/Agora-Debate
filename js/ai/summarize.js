/*
 * How it works: on the debate page, "Summarise both sides" creates a Summarizer
 * (key-points, markdown, short) and summarises the For column, then the Against
 * column, streaming. If the API is missing, the button stays hidden and the
 * official summary already on the page is the fallback.
 */
import { availability, isUsable, create, stream, label, withStop, isAbort, miniMarkdown } from './ai-core.js';
import { SUMMARY_CONTEXT } from './prompts.js';

export async function initSummarize(getMotion) {
  const panel = document.querySelector('[data-ai-panel]');
  const button = panel?.querySelector('[data-ai-summarize]');
  const options = { type: 'key-points', format: 'markdown', length: 'short', outputLanguage: 'en', expectedInputLanguages: ['en'] };
  if (!button || !isUsable(await availability('Summarizer', options))) return;

  panel.querySelector('[data-ai-unsupported]').hidden = true;
  panel.querySelector('[data-ai-actions]').hidden = false;
  button.hidden = false;
  const output = panel.querySelector('[data-ai-output]');
  const progress = panel.querySelector('[data-ai-progress]');
  const stop = panel.querySelector('[data-ai-stop]');

  button.addEventListener('click', async () => {
    const motion = getMotion();
    button.disabled = true;
    output.replaceChildren();
    let summarizer;
    try {
      await withStop(stop, async (signal) => {
        summarizer = await create('Summarizer', options, progress, signal);
        for (const side of ['pro', 'con']) {
          const block = document.createElement('div');
          block.className = 'c-ai-block';
          block.innerHTML = `<h3>${side === 'pro' ? 'For' : 'Against'}: key points</h3><div></div>`;
          output.append(block);
          const target = block.lastElementChild;
          if (!motion[side].length) { target.textContent = 'No argument yet.'; continue; }
          const text = motion[side].map((a) => `- ${a.text}`).join('\n');
          const result = await stream(
            summarizer.summarizeStreaming(text, { context: SUMMARY_CONTEXT(side, motion.title), signal }),
            target,
          );
          target.innerHTML = miniMarkdown(result);
        }
      });
    } catch (error) {
      output.append(isAbort(error) ? 'Summary stopped.' : 'The summary failed. The official summary below is still available.');
    } finally {
      label(output);
      summarizer?.destroy();
      button.disabled = false;
    }
  });
}
