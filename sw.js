/* PanelBuilder – service worker: pozwala używać edytora bez internetu po pierwszym otwarciu.
   Strategia: najpierw sieć (zawsze najnowsza wersja), a gdy sieci nie ma – pamięć podręczna.
   Przy wydaniu zmień VERSION (i PB_VERSION w js/ui/welcome.js – numer widać w przewodniku): stara pamięć zostanie usunięta, a otwarta karta dostanie komunikat „Dostępna nowa wersja”. */
const VERSION = '1.112.0';
const CACHE = 'panelbuilder-' + VERSION;
const CORE = ['./', 'index.html', 'tailwind.js', 'manifest.webmanifest', 'icon-light.svg', 'icon-dark.svg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    try {
      const res = await fetch(r, { cache: 'no-cache' });                  // sieć: zawsze świeże pliki (rewalidacja)
      if (res && res.ok) { c.put(r, res.clone()); return res; }
      return (await c.match(r, { ignoreSearch: true })) || res;          // błąd serwera: lepszy plik z pamięci niż program bez części elementów
    } catch (_) {
      return (await c.match(r, { ignoreSearch: true })) || new Response('Offline', { status: 503 });
    }
  }));
});
