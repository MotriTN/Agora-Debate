/*
 * Comment ça marche : sur la page Détail, le bouton « Résumer les deux camps »
 * crée un Summarizer (type key-points, format markdown, longueur short) et
 * résume séparément la colonne Pour puis la colonne Contre, en flux continu.
 * Si l'API n'existe pas, le bouton reste caché et la synthèse écrite à la main
 * (déjà dans la page) sert de repli.
 */
import { availability, isUsable, create, stream, label, withStop, isAbort, miniMarkdown } from './ai-core.js';
import { SUMMARY_CONTEXT } from './prompts.js';

export async function initSummarize(motion) {
  const panel = document.querySelector('[data-ai-panel]');
  const button = panel?.querySelector('[data-ai-summarize]');
  const options = { type: 'key-points', format: 'markdown', length: 'short', outputLanguage: 'fr', expectedInputLanguages: ['fr'] };
  if (!button || !isUsable(await availability('Summarizer', options))) return;

  panel.querySelector('[data-ai-unsupported]').hidden = true;
  panel.querySelector('[data-ai-actions]').hidden = false;
  button.hidden = false;
  const output = panel.querySelector('[data-ai-output]');
  const progress = panel.querySelector('[data-ai-progress]');
  const stop = panel.querySelector('[data-ai-stop]');

  button.addEventListener('click', async () => {
    button.disabled = true;
    output.replaceChildren();
    let summarizer;
    try {
      await withStop(stop, async (signal) => {
        summarizer = await create('Summarizer', options, progress, signal);
        for (const side of ['pro', 'con']) {
          const block = document.createElement('div');
          block.className = 'c-ai-block';
          block.innerHTML = `<h3>${side === 'pro' ? 'Pour' : 'Contre'} : points clés</h3><div></div>`;
          output.append(block);
          const target = block.lastElementChild;
          const text = motion[side].map((a) => `- ${a.text}`).join('\n');
          const result = await stream(
            summarizer.summarizeStreaming(text, { context: SUMMARY_CONTEXT(side, motion.title), signal }),
            target,
          );
          target.innerHTML = miniMarkdown(result);
        }
      });
    } catch (error) {
      output.append(isAbort(error) ? 'Résumé interrompu.' : 'Le résumé a échoué. La synthèse rédigée ci-dessous reste disponible.');
    } finally {
      label(output);
      summarizer?.destroy();
      button.disabled = false;
    }
  });
}
