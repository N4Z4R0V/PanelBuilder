'use strict';
/* =====================================================================
   ZDJĘCIA W INDEXEDDB
   localStorage mieści zwykle ok. 5 MB, dlatego zdjęcia kart leżą osobno w IndexedDB (setki MB), a autozapis trzyma tylko odnośniki „pbimg:klucz”.
   Zasada bezpieczeństwa: zdjęcie jest pomijane w autozapisie dopiero wtedy, gdy baza potwierdziła zapis (imgSaved). Bez IndexedDB
   (tryb prywatny, blokada) wszystko działa jak dawniej – zdjęcia zostają w autozapisie. Pliki .json i .html zawsze zawierają zdjęcia.
   ===================================================================== */
const IMG_DB = 'panelbuilder' + (window.name === 'pbtest' ? '-test' : ''), IMG_KEEP = 30 * 864e5;   // testy mają osobną bazę
const imgSaved = new Set(), imgBusy = new Set();
let imgDbP = null, imgLoading = false;
function imgDb() {
  if (!imgDbP) {
    imgDbP = new Promise((ok, no) => {
      const r = indexedDB.open(IMG_DB, 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('images'); r.result.createObjectStore('used'); };
      r.onerror = () => no(r.error);
      r.onsuccess = () => {
        // baza usunięta z zewnątrz (reset w drugim oknie, wyczyszczenie danych): zdjęcia trzeba zapisać od nowa
        const db = r.result, gone = () => { imgDbP = null; imgSaved.clear(); };
        db.onversionchange = () => { db.close(); gone(); }; db.onclose = gone; ok(db);
      };
    });
    imgDbP.catch(() => { imgDbP = null; });
  }
  return imgDbP;
}
async function imgTx(mode, fn) {
  const db = await imgDb();
  return new Promise((ok, no) => {
    const tx = db.transaction(['images', 'used'], mode, { durability:'strict' }), res = fn(tx.objectStore('images'), tx.objectStore('used'));
    tx.oncomplete = () => ok(res); tx.onabort = tx.onerror = () => no(tx.error);
  });
}
// zapisuje zdjęcia o podanych kluczach; spełniona obietnica = są trwale w bazie
async function imgStore(keys) {
  keys.forEach(k => imgBusy.add(k));
  try { await imgTx('readwrite', (im, us) => keys.forEach(k => { im.put(imgs[k], k); us.put(Date.now(), k); })); keys.forEach(k => imgSaved.add(k)); }
  finally { keys.forEach(k => imgBusy.delete(k)); }
}
// wczytuje zdjęcia do pamięci programu; zwraca klucze, których w bazie nie ma
async function imgLoad(keys) {
  const got = await imgTx('readonly', im => keys.map(k => im.get(k))), miss = [];
  got.forEach((r, i) => { const k = keys[i]; if (typeof r.result === 'string') { if (!imgs[k]) regImg(k, r.result); imgSaved.add(k); } else if (!imgs[k]) miss.push(k); });
  return miss;
}
/* Sprzątanie: usuwa zdjęcia, których projekt nie używa od 30 dni. Nie od razu, bo mogą być potrzebne w drugim oknie programu. */
const imgClean = used => imgTx('readwrite', (im, us) => {
  used.forEach(k => us.put(Date.now(), k));
  us.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (!used.includes(c.key) && c.value < Date.now() - IMG_KEEP) { im.delete(c.key); c.delete(); } c.continue(); };
});
const imgKeys = list => [...new Set(list.filter(e => e.type === 'image' && String(e.src).startsWith('pbimg:')).map(e => e.src.slice(6)))];
const allElements = () => tabs.flatMap(t => t.id === activeTab ? elements : t.elements);
/* Start programu: zanim zdjęcia się wczytają, okno jest zasłonięte – inaczej można by zapisać plik bez zdjęć */
async function imgBoot() {
  const used = imgKeys(allElements()), need = used.filter(k => !imgs[k]); let miss = [];
  if (need.length) {
    imgLoading = true;
    const ov = document.createElement('div'), stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
    ov.className = 'fixed inset-0 z-[300] flex items-center justify-center bg-black/50 text-sm font-semibold text-white'; ov.setAttribute('role', 'status'); ov.textContent = 'Wczytywanie zdjęć…';
    document.body.appendChild(ov); window.addEventListener('keydown', stop, true);
    try { miss = await Promise.race([imgLoad(need), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 15000))]); } catch { miss = need.filter(k => !imgs[k]); }
    ov.remove(); window.removeEventListener('keydown', stop, true); imgLoading = false; refresh();
    if (miss.length) toast('Nie udało się wczytać części zdjęć z pamięci przeglądarki');
  }
  if (!miss.length) imgClean(used).catch(() => {});   // po błędzie odczytu niczego nie usuwamy
}
const imgReset = () => new Promise(ok => { try { const r = indexedDB.deleteDatabase(IMG_DB); r.onsuccess = r.onerror = r.onblocked = ok; } catch { ok(); } setTimeout(ok, 3000); });
