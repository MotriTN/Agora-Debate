/*
 * How it works: one hidden "announcer" (aria-live="polite") lives in every page;
 * announce() writes a message there and screen readers read it without moving
 * focus. toast() shows a short visible message (success or error) that disappears
 * after a few seconds; the toast container is also a live region.
 */
let region;

export function initA11y() {
  region = document.querySelector('[data-announcer]');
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

export function toast(message, tone = 'info') {
  const box = document.querySelector('[data-toasts]');
  if (!box) return;
  const item = document.createElement('p');
  item.className = 'c-toast';
  item.dataset.tone = tone;
  item.textContent = message;
  box.append(item);
  setTimeout(() => item.remove(), tone === 'error' ? 6000 : 3500);
}
