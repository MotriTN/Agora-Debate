/*
 * Comment ça marche : enregistre le service worker (sw.js) qui met le site en cache
 * pour qu'il fonctionne hors ligne. Le chemin est relatif, donc le site marche aussi
 * dans un sous-dossier comme https://motritn.github.io/Agora-Debate/.
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {
      /* Offline support is an enhancement: ignore failures. */
    });
  });
}
