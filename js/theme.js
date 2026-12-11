/*
 * Comment ça marche : le thème par défaut suit le système (prefers-color-scheme).
 * Quand l'utilisateur clique sur le bouton, on écrit data-theme="dark" ou "light"
 * sur <html> ; tokens.css remappe alors les jetons sémantiques. Le choix est
 * mémorisé dans localStorage. Un petit script dans le <head> de chaque page
 * applique ce choix avant l'affichage pour éviter un flash de mauvais thème.
 */
import { load, save } from './storage.js';

const media = matchMedia('(prefers-color-scheme: dark)');

function currentTheme() {
  return document.documentElement.dataset.theme || (media.matches ? 'dark' : 'light');
}

function sync(button) {
  const dark = currentTheme() === 'dark';
  button.setAttribute('aria-pressed', String(dark));
  button.setAttribute('aria-label', dark ? 'Activer le thème clair' : 'Activer le thème sombre');
}

export function initTheme() {
  const button = document.querySelector('[data-theme-toggle]');
  if (!button) return;
  const stored = load('theme');
  if (stored) document.documentElement.dataset.theme = stored;
  sync(button);

  button.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      sync(button);
    };
    // Smooth cross-fade where same-document View Transitions exist.
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(apply);
    } else {
      apply();
    }
    save('theme', next);
  });

  // Follow the OS while the user has not chosen.
  media.addEventListener('change', () => {
    if (!load('theme')) sync(button);
  });
}
