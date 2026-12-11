/*
 * Comment ça marche : un seul élément caché « annonceur » (aria-live="polite")
 * existe dans chaque page. announce() y écrit un message ; les lecteurs d'écran
 * le lisent sans déplacer le focus. On vide d'abord le texte pour qu'un message
 * identique soit quand même relu.
 */
let region;

export function initA11y() {
  region = document.querySelector('[data-announcer]');
  // Main landmark is the skip-link target: make it focusable so focus really moves.
  document.querySelector('.c-skip-link')?.addEventListener('click', () => {
    const main = document.getElementById('contenu');
    main?.setAttribute('tabindex', '-1');
    main?.focus();
  });
}

export function announce(message) {
  if (!region) return;
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = message;
  });
}
