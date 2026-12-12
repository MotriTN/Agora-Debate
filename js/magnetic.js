/*
 * How it works: the "magnetic" effect. Elements marked [data-magnetic] (buttons,
 * cards, avatars) lean slightly toward the mouse pointer when it comes close, then
 * spring back when it leaves. We only move them with a CSS transform written into
 * two custom properties (--mx, --my), so layout never shifts. Disabled on touch
 * screens (no hover) and when the user prefers reduced motion.
 */
const STRENGTH = { button: 0.35, card: 0.08, avatar: 0.5 };

export function initMagnetic(root = document) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.addEventListener('pointermove', (event) => {
    const el = event.target.closest?.('[data-magnetic], .c-button, .c-motion-card, .c-theme-tile, .c-avatar--lg');
    if (!el) return;
    const kind = el.classList.contains('c-button') ? 'button' : el.classList.contains('c-avatar--lg') ? 'avatar' : 'card';
    const r = el.getBoundingClientRect();
    const dx = event.clientX - (r.left + r.width / 2);
    const dy = event.clientY - (r.top + r.height / 2);
    el.style.setProperty('--mx', `${(dx * STRENGTH[kind]).toFixed(1)}px`);
    el.style.setProperty('--my', `${(dy * STRENGTH[kind]).toFixed(1)}px`);
    el.classList.add('is-magnetic');
    if (!el.dataset.magnetBound) {
      el.dataset.magnetBound = '';
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--mx', '0px');
        el.style.setProperty('--my', '0px');
      });
    }
  });
}
