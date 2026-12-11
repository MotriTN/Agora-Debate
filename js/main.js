/*
 * Comment ça marche : point d'entrée unique, chargé en module sur toutes les pages.
 * Il initialise ce qui est commun (thème, menu, accessibilité), puis lit
 * <body data-page="…"> pour lancer seulement les modules utiles à la page.
 * Les modules d'IA sont chargés à la demande (import dynamique) pour ne rien
 * télécharger quand la page n'en a pas besoin.
 */
import { initTheme } from './theme.js';
import { initMenu } from './menu.js';
import { initA11y, announce } from './a11y.js';
import { renderList, renderDetail } from './render.js';
import { initFilters, reapplyFilters } from './filters.js';
import { initVote } from './vote.js';
import { initForm } from './form.js';
import { registerServiceWorker } from './pwa.js';

function initShare() {
  const copy = document.querySelector('[data-share-copy]');
  const native = document.querySelector('[data-share-native]');
  copy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      announce('Lien copié');
      copy.lastChild.textContent = ' Lien copié';
    } catch {
      announce('Copie impossible, copiez l’adresse depuis la barre du navigateur');
    }
  });
  if (native && navigator.share) {
    native.hidden = false;
    native.addEventListener('click', () => navigator.share({ title: document.title, url: location.href }).catch(() => {}));
  }
}

const pages = {
  async debats() {
    initFilters();
    await renderList();
    reapplyFilters();
  },
  async debat() {
    const motion = await renderDetail();
    initVote(motion);
    initShare();
    if (!motion) return;
    const [summarize, steelman, translate] = await Promise.all([
      import('./ai/summarize.js'),
      import('./ai/steelman.js'),
      import('./ai/translate.js'),
    ]);
    summarize.initSummarize(motion);
    steelman.initSteelman(motion);
    translate.initTranslate();
  },
  async arene() {
    (await import('./ai/arena.js')).initArena();
  },
  async proposer() {
    initForm();
    (await import('./ai/coach.js')).initCoach();
  },
};

initTheme();
initMenu();
initA11y();
registerServiceWorker();
pages[document.body.dataset.page]?.();
