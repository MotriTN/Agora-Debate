/*
 * Comment ça marche : chaque argument reçoit deux petits boutons « EN » et « AR ».
 * Au clic, LanguageDetector devine la langue source (ici le français), puis un
 * Translator source → cible est créé (modèle téléchargé si besoin) et traduit le
 * texte. La traduction arabe est affichée avec lang="ar" et dir="rtl" pour que
 * l'ordre de lecture et la police soient corrects. Les boutons n'apparaissent que
 * si les deux API existent.
 */
import { availability, isUsable, create, label } from './ai-core.js';

const TARGETS = { en: 'EN', ar: 'AR' };

async function detect(text) {
  const detector = await self.LanguageDetector.create();
  try {
    const [best] = await detector.detect(text);
    return best && best.confidence > 0.5 ? best.detectedLanguage : 'fr';
  } finally {
    detector.destroy();
  }
}

export async function initTranslate() {
  if (!isUsable(await availability('LanguageDetector')) || !('Translator' in self)) return;
  const usable = {};
  for (const lang of Object.keys(TARGETS)) {
    usable[lang] = isUsable(await availability('Translator', { sourceLanguage: 'fr', targetLanguage: lang }));
  }
  if (!Object.values(usable).some(Boolean)) return;
  document.querySelector('[data-ai-unsupported]')?.setAttribute('hidden', '');
  document.querySelector('[data-ai-actions]')?.removeAttribute('hidden');

  for (const item of document.querySelectorAll('[data-argument-id]')) {
    const footer = item.querySelector('.c-argument__footer');
    const group = document.createElement('span');
    group.className = 'l-cluster';
    group.style.setProperty('--cluster-gap', 'var(--space-1)');
    for (const [lang, short] of Object.entries(TARGETS)) {
      if (!usable[lang]) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'c-button c-button--ai c-button--small';
      btn.innerHTML = `<svg class="u-icon" aria-hidden="true" focusable="false"><use href="#i-translate"></use></svg> ${short}`;
      btn.setAttribute('aria-label', `Traduire cet argument en ${lang === 'en' ? 'anglais' : 'arabe'}`);
      btn.addEventListener('click', () => translateItem(item, lang, btn));
      group.append(btn);
    }
    footer.append(group);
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
  box.textContent = 'Traduction en cours…';
  item.append(box);
  let translator;
  try {
    const source = await detect(text);
    translator = await create('Translator', { sourceLanguage: source, targetLanguage: lang });
    const result = await translator.translate(text);
    box.replaceChildren();
    const p = document.createElement('p');
    p.lang = lang;
    if (lang === 'ar') p.dir = 'rtl';
    p.textContent = result;
    box.append(p);
    label(box);
  } catch {
    box.textContent = 'Traduction impossible sur cet appareil.';
  } finally {
    box.setAttribute('aria-busy', 'false');
    translator?.destroy();
    button.disabled = false;
  }
}
