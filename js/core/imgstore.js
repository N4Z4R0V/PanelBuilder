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
  got.forEach((r, i) => { const k = keys[i]; if (typeof r.result === 'string') { addImg(k, r.result); if (!fontIs(k) || imgs[k] === r.result) imgSaved.add(k); } else if (!imgs[k]) miss.push(k); });
  return miss;
}
/* Sprzątanie: usuwa zdjęcia, których projekt nie używa od 30 dni. Nie od razu, bo mogą być potrzebne w drugim oknie programu. */
const imgClean = used => imgTx('readwrite', (im, us) => {
  used.forEach(k => us.put(Date.now(), k));
  us.openCursor().onsuccess = e => { const c = e.target.result; if (!c) return; if (!used.includes(c.key) && c.value < Date.now() - IMG_KEEP) { im.delete(c.key); c.delete(); } c.continue(); };
});
const imgKeys = list => [...new Set(list.filter(e => e.type === 'image' && String(e.src).startsWith('pbimg:')).map(e => e.src.slice(6))), ...fontKeys(list)];   // także własne kroje pisma (fonts.js)
const allElements = () => tabs.flatMap(t => t.id === activeTab ? elements : t.elements);
/* Zdjęcia własnych szablonów i komponentów leżą w tej samej bazie. Zapis w localStorage trzyma pole „images” tylko dla zdjęć, których baza nie przyjęła;
   starsze zapisy z kompletem zdjęć działają dalej i są odchudzane przy starcie (libMigrate). Pobierane pliki .json zawsze zawierają zdjęcia (libFull). */
const LIB_KEYS = ['panelbuilder_templates', 'panelbuilder_components'];
const libRead = key => { try { const l = JSON.parse(localStorage.getItem(key)); return Array.isArray(l) ? l : []; } catch { return []; } };
const libEls = r => [r, ...(r && Array.isArray(r.cards) ? r.cards : [])].flatMap(c => (c && c.elements) || []);   // szablon może mieć kilka kart
const libImgKeys = recs => imgKeys(recs.flatMap(libEls));
const libReg = recs => recs.forEach(r => Object.entries(r.images || {}).forEach(([k, v]) => { addImg(k, v); }));
// null = wszystkie zdjęcia są już w pamięci programu; inaczej obietnica z liczbą wczytanych
function libLoad(recs) {
  libReg(recs); const need = libImgKeys(recs).filter(k => !imgs[k]); if (!need.length) return null;
  return imgLoad(need).catch(() => need.filter(k => !imgs[k])).then(miss => { if (miss.length) toast('Nie udało się wczytać części zdjęć z pamięci przeglądarki'); return need.length - miss.length; });
}
const libFull = r => { const all = { ...(r.images || {}), ...usedImgs(libEls(r)) }; return Object.keys(all).length ? { images:all } : {}; };
// zapisuje zdjęcia do bazy i zwraca rekordy bez tych, których zapis baza potwierdziła
async function libSlim(recs) {
  libReg(recs); const add = [...new Set(recs.flatMap(r => Object.keys(r.images || {})))].filter(k => !imgSaved.has(k));
  if (add.length) { try { await imgStore(add); } catch {} }
  return recs.map(r => { const { images, ...o } = r, rest = Object.entries(images || {}).filter(([k]) => !imgSaved.has(k)); return rest.length ? { ...o, images:Object.fromEntries(rest) } : o; });
}
async function libMigrate() {
  for (const key of LIB_KEYS) {
    const old = libRead(key).filter(r => r && r.images); if (!old.length) continue;
    const slim = new Map((await libSlim(old)).map(r => [r.id, r.images]));
    // lista czytana jeszcze raz: w czasie zapisu do bazy użytkownik mógł coś dodać lub usunąć
    try { localStorage.setItem(key, JSON.stringify(libRead(key).map(r => { if (!r || !r.images || !slim.has(r.id)) return r; const { images, ...o } = r, left = slim.get(r.id); return left ? { ...o, images:left } : o; }))); } catch {}
  }
}
/* Start programu: zanim zdjęcia się wczytają, okno jest zasłonięte – inaczej można by zapisać plik bez zdjęć */
async function imgBoot() {
  const inUse = imgKeys(allElements()), used = [...new Set([...inUse, ...fontSaved().map(n => FONT_PRE + n)])], need = used.filter(k => !imgs[k]); let miss = [];
  if (need.length) {
    imgLoading = true;
    const ov = document.createElement('div'), stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
    ov.className = 'fixed inset-0 z-[300] flex items-center justify-center bg-black/50 text-sm font-semibold text-white'; ov.setAttribute('role', 'status'); ov.textContent = 'Wczytywanie zdjęć…';
    document.body.appendChild(ov); window.addEventListener('keydown', stop, true);
    try { miss = await Promise.race([imgLoad(need), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 15000))]); } catch { miss = need.filter(k => !imgs[k]); }
    ov.remove(); window.removeEventListener('keydown', stop, true); imgLoading = false; refresh();
    const lost = miss.filter(k => inUse.includes(k)), face = lost.find(fontIs);
    if (lost.some(k => !fontIs(k))) toast('Nie udało się wczytać części zdjęć z pamięci przeglądarki'); else if (face) toast('Brakuje pliku kroju: ' + face.slice(FONT_PRE.length));
  }
  await libMigrate();
  const bak = await bakImgs();
  if (!miss.length && bak) imgClean([...new Set([...used, ...bak, ...LIB_KEYS.flatMap(k => libImgKeys(libRead(k)))])]).catch(() => {});   // po błędzie odczytu niczego nie usuwamy
}
const imgReset = () => new Promise(ok => { try { const r = indexedDB.deleteDatabase(IMG_DB); r.onsuccess = r.onerror = r.onblocked = ok; } catch { ok(); } setTimeout(ok, 3000); });
