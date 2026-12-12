/*
 * How it works: the service worker sits between the site and the network. On
 * install it caches the shell (pages, CSS, JS, fonts, icons). Then: static files =
 * cache first (fast, works offline); JSON data = network first, cache as backup;
 * an unknown page while offline = offline.html. Cross-origin calls (the Supabase
 * API) are never cached. All paths are relative to the site folder.
 */
const VERSION = 'hiwar-v1';
const SHELL = [
  './', 'index.html', 'debats.html', 'debat.html', 'arene.html', 'proposer.html', 'profil.html', 'observatoire.html', 'moderation.html', 'a-propos.html', 'offline.html',
  'manifest.webmanifest', 'assets/icons/favicon.svg', 'assets/icons/icon-192.png', 'data/motions.json', 'data/arena-demo.json',
  'assets/fonts/fraunces-var.woff2', 'assets/fonts/inter-var.woff2',
  'assets/img/hero-800.avif', 'assets/img/hero-800.webp', 'assets/img/hero-800.jpg',
  'css/base.css',
  'css/components/accordion.css',
  'css/components/ai-panel.css',
  'css/components/arena.css',
  'css/components/argument.css',
  'css/components/badge.css',
  'css/components/button.css',
  'css/components/dialog.css',
  'css/components/extras.css',
  'css/components/field.css',
  'css/components/footer.css',
  'css/components/header.css',
  'css/components/meter.css',
  'css/components/motion-card.css',
  'css/components/sections.css',
  'css/components/social.css',
  'css/layout.css',
  'css/main.css',
  'css/reset.css',
  'css/tokens.css',
  'css/utilities.css',
  'js/a11y.js',
  'js/ai/ai-core.js',
  'js/ai/arena.js',
  'js/ai/coach.js',
  'js/ai/judge.js',
  'js/ai/prompts.js',
  'js/ai/steelman.js',
  'js/ai/summarize.js',
  'js/ai/translate.js',
  'js/api.js',
  'js/config.js',
  'js/filters.js',
  'js/form.js',
  'js/home.js',
  'js/identity.js',
  'js/main.js',
  'js/menu.js',
  'js/moderation.js',
  'js/observatory.js',
  'js/profile.js',
  'js/pwa.js',
  'js/render.js',
  'js/storage.js',
  'js/theme.js',
  'js/thread.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request) {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: request.mode === 'navigate' });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) (await caches.open(VERSION)).put(request, response.clone());
    return response;
  } catch {
    if (request.mode === 'navigate') return caches.match('offline.html');
    return Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith(request.url.endsWith('.json') ? networkFirst(request) : cacheFirst(request));
});
