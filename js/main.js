/*
 * How it works: single entry point, loaded as a module on every page. It sets up
 * what every page shares (theme, menu, accessibility, "my profile" link, mode
 * banner), then reads <body data-page="…"> to start only that page's modules.
 * AI modules load on demand with dynamic import().
 */
import { initTheme } from './theme.js';
import { initMenu } from './menu.js';
import { initA11y, announce } from './a11y.js';
import { registerServiceWorker } from './pwa.js';
import { resetDemo } from './api.js';
import { getIdentity, avatar } from './identity.js';
import { initMagnetic } from './magnetic.js';
import { load, save } from './storage.js';

function initShell() {
  const me = getIdentity();
  const link = document.querySelector('[data-me-link]');
  if (link) link.innerHTML = `${avatar(me.pseudo, me.hue, 'sm')}<span class="c-me-link__name">${me.pseudo.replace(/[<>&]/g, '')}</span>`;
  const banner = document.querySelector('[data-mode-banner]');
  if (banner && !load('banner-closed', false)) {
    banner.hidden = false;
    banner.innerHTML = `<div class="l-container"><span>Prototype: your posts are saved in this browser only.</span>
<button class="c-mode-banner__btn" type="button" data-reset-demo>Reset data</button>
<button class="c-mode-banner__btn" type="button" aria-label="Close this message" data-close-banner>✕</button></div>`;
    banner.querySelector('[data-reset-demo]').addEventListener('click', () => {
      resetDemo();
      location.reload();
    });
    banner.querySelector('[data-close-banner]').addEventListener('click', () => {
      save('banner-closed', true);
      banner.hidden = true;
    });
  }
}

function initDataSaver() {
  const button = document.querySelector('[data-saver]');
  const apply = (on) => {
    document.documentElement.classList.toggle('is-data-saver', on);
    button?.setAttribute('aria-pressed', String(on));
  };
  apply(load('data-saver', false));
  button?.addEventListener('click', () => {
    const on = !document.documentElement.classList.contains('is-data-saver');
    save('data-saver', on);
    apply(on);
    announce(on ? 'Data saver on: decorative images hidden' : 'Data saver off');
  });
}

function initShare() {
  const copy = document.querySelector('[data-share-copy]');
  const native = document.querySelector('[data-share-native]');
  copy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      announce('Link copied');
      copy.lastChild.textContent = ' Link copied';
    } catch {
      announce('Copy failed: copy the address from the browser bar');
    }
  });
  if (native && navigator.share) {
    native.hidden = false;
    native.addEventListener('click', () => navigator.share({ title: document.title, url: location.href }).catch(() => {}));
  }
}

const pages = {
  home: async () => (await import('./home.js')).initHome(),
  debates: async () => (await import('./filters.js')).initFilters(),
  async debate() {
    initShare();
    const translate = await import('./ai/translate.js');
    const thread = await (await import('./thread.js')).initThread({ afterRender: () => translate.addTranslateButtons() });
    if (!thread) return;
    const [summarize, steelman] = await Promise.all([import('./ai/summarize.js'), import('./ai/steelman.js')]);
    summarize.initSummarize(thread.asMotion);
    steelman.initSteelman(thread.asMotion, thread.getSide);
    translate.initTranslate();
    (await import('./ai/coach.js')).initInlineCoach(thread.asMotion);
  },
  arena: async () => (await import('./ai/arena.js')).initArena(),
  async start() {
    (await import('./form.js')).initForm();
    (await import('./ai/coach.js')).initCoach();
  },
  profile: async () => (await import('./profile.js')).initProfile(),
  observatory: async () => (await import('./observatory.js')).initObservatory(),
  moderation: async () => (await import('./moderation.js')).initModeration(),
};

initTheme();
initMenu();
initA11y();
initShell();
initDataSaver();
initMagnetic();
registerServiceWorker();
pages[document.body.dataset.page]?.();
