/*
 * How it works: on small screens the navigation is a tab bar at the bottom of the
 * screen. Without JS every link is visible. With JS, the secondary links (Practice,
 * Profile, Moderation, About) fold behind a "More" button that updates
 * aria-expanded; Escape closes the panel and returns focus to the button, and a
 * click outside closes it too.
 */
export function initMenu() {
  const nav = document.querySelector('[data-nav]');
  const toggle = nav?.querySelector('[data-nav-toggle]');
  if (!nav || !toggle) return;
  const label = toggle.querySelector('[data-nav-label]');

  const setOpen = (open, { focusToggle = false } = {}) => {
    nav.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Close' : 'More';
    toggle.querySelector('use')?.setAttribute('href', open ? '#i-close' : '#i-menu');
    if (!open && focusToggle) toggle.focus();
  };

  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    setOpen(open);
    if (open) nav.querySelector('.c-nav__more a')?.focus();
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
