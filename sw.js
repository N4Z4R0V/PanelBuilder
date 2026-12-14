/* PanelBuilder – service worker: pozwala używać edytora bez internetu po pierwszym otwarciu.
   Strategia: najpierw pamięć podręczna, w tle odświeżenie (nowa wersja pojawia się przy kolejnym otwarciu). */
const CACHE = 'panelbuilder-v1';
const CORE = ['./', 'index.html', 'tailwind.js', 'manifest.webmanifest', 'icon-light.svg', 'icon-dark.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('Offline', { status: 503 });
  }));
});
