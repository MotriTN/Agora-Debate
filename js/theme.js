/*
 * How it works: the default theme follows the system (prefers-color-scheme). When
 * the user clicks the button, data-theme="dark" or "light" is written on <html> and
 * tokens.css remaps the semantic tokens. The choice is saved in localStorage; a
 * tiny script in each page's <head> applies it before paint to avoid a flash.
 */
import { load, save } from './storage.js';

const media = matchMedia('(prefers-color-scheme: dark)');

function currentTheme() {
  return document.documentElement.dataset.theme || (media.matches ? 'dark' : 'light');
}

function sync(button) {
  const dark = currentTheme() === 'dark';
  button.setAttribute('aria-pressed', String(dark));
  button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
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
