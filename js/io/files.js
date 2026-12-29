'use strict';
/* =====================================================================
   PLIK PROJEKTU: Ctrl+S zapisuje do tego samego pliku, „Zapisz jako…” wybiera nowy, a menu „Wczytaj” pokazuje ostatnie pliki.
   Przeglądarka daje programowi uchwyt do pliku zamiast ścieżki. Uchwyty da się przechować tylko w IndexedDB, dlatego mają własną bazę.
   Bez tej obsługi (np. Firefox) zapis i wczytywanie działają jak dawniej: przez pobieranie i zwykłe okno wyboru pliku.
   ===================================================================== */
const FILE_DB = 'panelbuilder-files' + (window.name === 'pbtest' ? '-test' : ''), FILE_MAX = 6;
let projFile = null;      // { handle, name, t, sum, mark } – plik, który zawiera cały otwarty projekt; t i sum opisują jego treść po ostatnim zapisie, a mark – stan kart w programie w tej samej chwili
let fileRecent = [];      // [{ handle, name }] od najnowszego
let fileBusy = false, fileDbP = null;

function fileDb(mode, fn) {
  if (!fileDbP) {
    fileDbP = new Promise((ok, no) => {
      const r = indexedDB.open(FILE_DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onerror = () => no(r.error);
      r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); fileDbP = null; }; db.onclose = () => { fileDbP = null; }; ok(db); };
    });
    fileDbP.catch(() => { fileDbP = null; });
  }
  return fileDbP.then(db => new Promise((ok, no) => { const tx = db.transaction('files', mode), q = fn(tx.objectStore('files')); tx.oncomplete = () => ok(q && q.result); tx.onabort = tx.onerror = () => no(tx.error); }));
}
// lista i bieżący plik to tylko wygoda – gdy baza nie działa, zapis i wczytywanie mają działać dalej
const filePut = (k, v) => fileDb('readwrite', s => { if (v) s.put(v, k); else s.delete(k); }).catch(err => pbWarn('filePut', err));
const fileGet = k => fileDb('readonly', s => s.get(k)).catch(() => null);
const fileReset = () => new Promise(ok => { try { const r = indexedDB.deleteDatabase(FILE_DB); r.onsuccess = r.onerror = r.onblocked = ok; } catch { ok(); } setTimeout(ok, 1000); });
const fileSum = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h; };

/* ---------- znak niezapisanych zmian (kropka przy nazwie pliku nad płótnem) ----------
   Porównujemy treść kart, a nie liczbę zmian, dlatego cofnięcie do zapisanego stanu gasi kropkę. Bez wybranej karty i samych zdjęć:
   przejście na inną kartę niczego w projekcie nie zmienia, a nowe zdjęcie i tak ma nowy klucz. */
// done: stan z historii – podgląd motywu pod myszą zmienia panel na chwilę, a nie jest zmianą
const fileState = done => fileSum(tabs.map(t => {
  const s = t.id !== activeTab ? JSON.stringify({ panel:t.panel, elements:t.elements }) + ',' : done && hist[hi] ? hist[hi] : snapshot();
  return t.id !== activeTab ? s.slice(0, -2) : s.slice(0, s.lastIndexOf(',"nextId":'));
}).join('\n'));
const fileDirty = () => !!projFile && projFile.mark !== fileState(true);
let fileMarkT = 0;
function fileMarkSoon() { clearTimeout(fileMarkT); fileMarkT = setTimeout(fileMarkShow, 200); }
function fileMarkShow() {
  clearTimeout(fileMarkT); const b = $('#file-mark'), on = !!projFile && winState !== 'off'; if (!b) return;   // okno, które nie zapisuje, nie wie, co jest w pliku
  b.classList.toggle('hidden', !on); b.classList.toggle('flex', on); if (!on) return;
  const d = fileDirty(); b.title = d ? 'Plik nie ma ostatnich zmian – kliknij, żeby zapisać (Ctrl+S)' : 'Wszystkie zmiany są zapisane w pliku';
  b.innerHTML = `<span class="h-2 w-2 shrink-0 rounded-full bg-amber-400${d ? '' : ' invisible'}" aria-hidden="true"></span><span class="truncate">${esc(projFile.name)}</span><span class="sr-only">${d ? 'Niezapisane zmiany' : 'Zapisano'}</span>`;
}

function fileUse(rec) { projFile = rec; fileMarkSoon(); if (winState !== 'off') filePut('current', rec); }
// po starcie i po przejęciu pracy z innego okna: plik należy do zapisanych kart, a nie do okna
async function fileBoot() {
  const l = await fileGet('recent'), c = await fileGet('current');
  if (Array.isArray(l)) fileRecent = l;
  if (!projFile && c && c.handle && allElements().length) projFile = c;
  fileMarkSoon();
}
async function fileRemember(handle) {
  const same = await Promise.all(fileRecent.map(r => r.handle.isSameEntry(handle).catch(() => false)));
  fileRecent = [{ handle, name:handle.name }, ...fileRecent.filter((r, i) => !same[i])].slice(0, FILE_MAX); await filePut('recent', fileRecent);
}
function fileForget(rec) { fileRecent = rec ? fileRecent.filter(r => r !== rec) : []; filePut('recent', fileRecent); }

/* ---------- zapis ---------- */
const fileData = () => tabs.length > 1 ? projectAllJson() : projectJson();
// niepełny projekt nie może po cichu zastąpić dobrego pliku
const fileRisky = () => (window.pbMissing || []).length > 0 || winState === 'off' || imgKeys(allElements()).some(k => !imgs[k]);
async function fileWrite(p) {
  const s = fileData(), mark = fileState(); saveExported = true;
  try {
    const w = await p.handle.createWritable(); await w.write(new Blob([s], { type:'application/json' })); await w.close();
    fileUse({ handle:p.handle, name:p.handle.name, t:(await p.handle.getFile()).lastModified, sum:fileSum(s), mark });
  } catch (err) { saveExported = false; throw err; }
  toast('Zapisano: ' + p.handle.name); return true;
}
async function fileSaveAs(name) {
  name = name || (projFile ? projFile.name : fileBase() + (tabs.length > 1 ? '-karty' : '') + '.json');
  let h = null;
  if (window.showSaveFilePicker) { try { h = await savePlace(name, 'application/json'); } catch (err) { if (err && err.name === 'AbortError') return false; pbWarn('fileSaveAs', err); } }
  if (!h) { const ok = await saveBlob(new Blob([fileData()], { type:'application/json' }), name); if (ok) { saveExported = true; toast('Zapisano plik JSON'); } return ok; }
  try { await fileWrite({ handle:h }); } catch (err) { pbWarn('fileSaveAs', err); toast('Nie udało się zapisać pliku. Wybierz inne miejsce'); return false; }
  await fileRemember(h); return true;
}
async function fileSave() {
  if (fileBusy) return false;
  fileBusy = true;
  try {
    const p = projFile; if (!p || fileRisky()) return await fileSaveAs();
    const o = { mode:'readwrite' };
    if (await p.handle.queryPermission(o) !== 'granted' && await p.handle.requestPermission(o) !== 'granted') { toast('Przeglądarka nie dostała zgody na zapis w tym pliku'); return false; }
    let f; try { f = await p.handle.getFile(); } catch (err) { if (err.name !== 'NotFoundError') throw err; fileUse(null); toast('Tego pliku już nie ma – wybierz, gdzie zapisać'); return await fileSaveAs(p.name); }
    // sama data nie wystarcza: programy do synchronizacji potrafią ją zmienić, nie ruszając treści
    if (f.lastModified !== p.t && fileSum(await f.text()) !== p.sum) {
      const a = await pbAsk({ title:'Plik zmienił się poza programem', name:p.name, text:'Od ostatniego zapisu zmienił go inny program lub inne okno. Zastąpienie usunie tamte zmiany.', focus:'as', buttons:[['over', 'Zastąp', 'danger'], ['as', 'Zapisz jako…', 'primary']] });
      if (!a) return false; if (a === 'as') return await fileSaveAs();
    }
    return await fileWrite(p);
  } catch (err) { pbWarn('fileSave', err); toast('Nie udało się zapisać w tym pliku. Użyj „Zapisz jako…”'); return false; }
  finally { fileBusy = false; }
}

/* ---------- wczytywanie ---------- */
async function fileLoad(file, handle) {
  try {
    const s = await file.text(), whole = await importInto(s, true);
    if (!handle) return;
    // Ctrl+S trafi do tego pliku tylko wtedy, gdy poza nim nic nie jest otwarte – inaczej dopisałby do niego obce karty
    if (whole === true && /\.json$/i.test(file.name)) fileUse({ handle, name:file.name, t:file.lastModified, sum:fileSum(s), mark:fileState() });
    await fileRemember(handle);
  } catch (err) { toast('Nie udało się wczytać pliku: ' + err.message); }
}
async function fileOpen() {
  if (!window.showOpenFilePicker) return $('#file-loader').click();
  let h; try { [h] = await window.showOpenFilePicker({ types:[{ description:'PanelBuilder', accept:{ 'application/json':['.json'], 'text/html':['.html', '.htm'] } }] }); }
  catch (err) { if (!err || err.name !== 'AbortError') { pbWarn('fileOpen', err); $('#file-loader').click(); } return; }
  await fileLoad(await h.getFile(), h);
}
async function fileOpenRecent(i) {
  const r = fileRecent[i]; if (!r) return;
  try {
    const o = { mode:'read' }; if (await r.handle.queryPermission(o) !== 'granted' && await r.handle.requestPermission(o) !== 'granted') return;
    await fileLoad(await r.handle.getFile(), r.handle);
  } catch (err) {
    if (err.name === 'NotFoundError') { fileForget(r); toast('Tego pliku już nie ma – usunięto go z listy'); } else { pbWarn('fileOpenRecent', err); toast('Nie udało się wczytać pliku: ' + err.message); }
  }
}
