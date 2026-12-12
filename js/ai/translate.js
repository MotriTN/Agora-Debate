/*
 * How it works: every argument gets small "FR" and "AR" buttons. On click,
 * LanguageDetector guesses the source language (English here), then a Translator
 * source → target is created (model downloaded if needed) and translates the text.
 * Arabic output is shown with lang="ar" and dir="rtl" so reading order and font are
 * right. Buttons only appear when both APIs exist; addTranslateButtons() is called
 * again after every re-render of the thread.
 */
import { availability, isUsable, create, label } from './ai-core.js';

const TARGETS = { fr: ['FR', 'French'], ar: ['AR', 'Arabic'] };
let usable = null;

async function detect(text) {
  const detector = await self.LanguageDetector.create();
  try {
    const [best] = await detector.detect(text);
    return best && best.confidence > 0.5 ? best.detectedLanguage : 'en';
  } finally {
    detector.destroy();
  }
}

export async function initTranslate() {
  if (!isUsable(await availability('LanguageDetector')) || !('Translator' in self)) return;
  const map = {};
  for (const lang of Object.keys(TARGETS)) map[lang] = isUsable(await availability('Translator', { sourceLanguage: 'en', targetLanguage: lang }));
  if (!Object.values(map).some(Boolean)) return;
  usable = map;
  document.querySelector('[data-ai-unsupported]')?.setAttribute('hidden', '');
  document.querySelector('[data-ai-actions]')?.removeAttribute('hidden');
  addTranslateButtons();
}

export function addTranslateButtons() {
  if (!usable) return;
  for (const item of document.querySelectorAll('.c-argument[data-argument-id]:not([data-translate-ready])')) {
    item.dataset.translateReady = '';
    const actions = item.querySelector('.c-actions');
    for (const [lang, [short, name]] of Object.entries(TARGETS)) {
      if (!usable[lang]) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'c-action';
      btn.innerHTML = `<svg class="u-icon" aria-hidden="true" focusable="false"><use href="#i-translate"></use></svg> ${short}`;
      btn.setAttribute('aria-label', `Translate this argument into ${name}`);
      btn.addEventListener('click', () => translateItem(item, lang, btn));
      actions?.append(btn);
    }
  }
}

async function translateItem(item, lang, button) {
  const text = item.querySelector('.c-argument__text').textContent;
  let box = item.querySelector(`[data-translation="${lang}"]`);
  if (box) return box.remove();
  button.disabled = true;
  box = document.createElement('div');
  box.className = 'c-argument__translation';
  box.dataset.translation = lang;
  box.setAttribute('aria-live', 'polite');
  box.setAttribute('aria-busy', 'true');
  box.textContent = 'Translating…';
  item.querySelector('.c-argument__footer').after(box);
  let translator;
  try {
    translator = await create('Translator', { sourceLanguage: await detect(text), targetLanguage: lang });
    const p = document.createElement('p');
    p.lang = lang;
    if (lang === 'ar') p.dir = 'rtl';
    p.textContent = await translator.translate(text);
    box.replaceChildren(p);
    label(box);
  } catch {
    box.textContent = 'Translation is not available on this device.';
  } finally {
    box.setAttribute('aria-busy', 'false');
    translator?.destroy();
    button.disabled = false;
  }
}
