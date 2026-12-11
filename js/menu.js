/*
 * Comment ça marche : sans JS, la navigation est une simple liste de liens visible.
 * Avec JS, sur petit écran, la liste est repliée derrière un bouton « Menu ».
 * Le bouton met à jour aria-expanded, la touche Échap referme le menu et rend le
 * focus au bouton, et un clic en dehors le referme aussi.
 */
export function initMenu() {
  const nav = document.querySelector('[data-nav]');
  const toggle = nav?.querySelector('[data-nav-toggle]');
  if (!nav || !toggle) return;
  const label = toggle.querySelector('[data-nav-label]');

  const setOpen = (open, { focusToggle = false } = {}) => {
    nav.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Fermer' : 'Menu';
    toggle.querySelector('use')?.setAttribute('href', open ? '#i-close' : '#i-menu');
    if (!open && focusToggle) toggle.focus();
  };

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) nav.querySelector('a')?.focus();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.hasAttribute('data-open')) setOpen(false, { focusToggle: true });
  });

  document.addEventListener('click', (event) => {
    if (nav.hasAttribute('data-open') && !nav.contains(event.target)) setOpen(false);
  });

  // Reset when growing to desktop, where the list is always visible.
  matchMedia('(width >= 64rem)').addEventListener('change', (event) => {
    if (event.matches) setOpen(false);
  });
}
