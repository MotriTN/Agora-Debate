/*
 * How it works: registers the service worker (sw.js) that caches the site so it
 * works offline. The path is relative, so the site also works in a sub-folder such
 * as https://user.github.io/hiwar/.
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {
      /* Offline support is an enhancement: ignore failures. */
    });
  });
}
