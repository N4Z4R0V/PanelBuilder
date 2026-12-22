'use strict';
/* =====================================================================
   STAN
   ===================================================================== */
const DEFAULT_PANEL = () => ({ title:'Mój panel', width:580, height:340, bgColor:'#ffffff', aiDescription:'', guides:[], locale:'pl-PL' });
const inPanel = e => e.x < panel.width && e.y < panel.height && e.x + e.w > 0 && e.y + e.h > 0;
/* nowy (pusty) panel dostaje język i format zgodny z językiem interfejsu; wczytane projekty bez pola locale zostają polskie */
const NEW_PANEL = () => ({ ...DEFAULT_PANEL(), locale: PB.i18n.panelLocale() });
let panel = NEW_PANEL(), elements = [], nextId = 1, selIds = [];
const ui = { shapeKind:'rect', grid:true, guides:true, live:false, zoom:1, ltab:'add', tool:'select', sticky:false, draw:{ color:'#ef4444', width:4, grad:null }, open:new Set(['pos','content','font','style','act','t-qs','t-props','dim']) };
const imgs = {}, blobs = {};   // obrazy osadzone w projekcie: klucz → data URL / blob URL
function regImg(key, dataUrl) {
  imgs[key] = dataUrl;
  try {
    const [h, b] = dataUrl.split(','), mime = /data:([^;,]+)/.exec(h)[1];
    if (!/base64/.test(h)) return;
    const bin = atob(b), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    blobs[key] = URL.createObjectURL(new Blob([u], { type:mime }));
  } catch {}
}
function imgSrc(el, exp) {
  const s = String(el.src || '');
  if (s.startsWith('pbimg:')) { const k = s.slice(6); return exp ? (imgs[k] || '') : (blobs[k] || imgs[k] || ''); }
  return safeUrl(s);
}
const usedImgs = (list = elements) => { const o = {}; list.forEach(e => { if (e.type === 'image' && String(e.src).startsWith('pbimg:')) { const k = e.src.slice(6); if (imgs[k]) o[k] = imgs[k]; } }); return o; };
let hist = [], hi = -1, clipboard = [], pasteN = 0, drag = null;

const byId = id => elements.find(e => e.id === id);
const selected = () => elements.filter(e => selIds.includes(e.id));

const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/* ---------- Warstwy (jak w Photoshopie): panel.layers = lista od GÓRNEJ do dolnej, element ma pole layer ---------- */
const layerById = id => (panel.layers || []).find(l => l.id === id);
const isOut = e => !!e.hidden || (layerById(e.layer) || {}).visible === false;   // schowany w edytorze: nie trafia na stronę
const isHid = e => isOut(e) || (!ui.live && (tabHid(e) || (!!ui.offSet && ui.offSet.has(e.id))));   // niewidoczny na płótnie: także treść nieaktywnej zakładki (js/widgets/visibility.js)
const isLock = e => !!e.locked || !!(layerById(e.layer) || {}).locked;
function ensureLayers() {
  if (!Array.isArray(panel.layers) || !panel.layers.length) panel.layers = [{ id:'ly0', name:'Warstwa 1', visible:true, locked:false }];
  const ids = new Set(panel.layers.map(l => l.id)), base = panel.layers[panel.layers.length - 1].id;
  elements.forEach(e => { if (!ids.has(e.layer)) e.layer = base; });
  if (!ids.has(ui.activeLayer)) ui.activeLayer = panel.layers[0].id;
}
// tablica elementów jest uporządkowana warstwami (dolna warstwa pierwsza); sortowanie jest stabilne, więc kolejność wewnątrz warstwy zostaje
function sortLayers() {
  const order = {}; panel.layers.slice().reverse().forEach((l, i) => { order[l.id] = i; });
  elements.sort((a, b) => order[a.layer] - order[b.layer]);
}
function mk(type, props = {}) {
  const n = nextId++;
  const e = { id:'el_' + n, type, aiId:`${type}_${n}`, ...BASE, ...DEFAULTS[type], layer:layerById(ui.activeLayer) ? ui.activeLayer : undefined, ...props };
  if ((type === 'date' || type === 'calendar') && !e.value) e.value = todayIso();
  if (type === 'table') { e.rows = tblRows(e); e.colAlign = [...(e.colAlign || [])]; }
  if (typeof panel === 'object' && panel && panel.theme && typeof themeElement === 'function' && !themeSkip(e)) {   // aktywny motyw kolorystyczny: nowy element od razu w jego barwach
    const th = themeById(panel.theme); if (th) themeTrack(clrParts(e), () => themeElement(e, th, null, props));   // kolory podane wprost (np. wybrany kolor rysowania) zostają
  }
  return e;
}
function normalize(raw) {
  const type = TYPES[raw.type] ? raw.type : 'text';
  const e = { ...BASE, ...DEFAULTS[type], ...raw, type };
  ['x','y','w','h'].forEach(k => e[k] = Number(e[k]) || 0);
  if (type === 'image' && raw.src === undefined && raw.label) { e.src = raw.label; e.label = ''; }
  if (type === 'slider' && raw.value === undefined) e.value = parseInt(raw.label) || 50;
  if (type === 'table') { e.rows = tblRows(e); e.colAlign = [...(e.colAlign || [])]; }
  if (!e.id) e.id = 'el_' + (nextId++);
  if (!e.aiId) e.aiId = `${type}_${e.id.replace(/\D/g, '')}`;
  return e;
}
function loadProject(d) {
  if (d.images) Object.entries(d.images).forEach(([k, v]) => { if (!imgs[k]) regImg(k, v); });
  panel = { ...DEFAULT_PANEL(), ...d.panel };
  let list = (d.elements || []).map((e, i) => ({ e, i }));
  if (list.some(o => o.e.zIndex !== undefined)) list.sort((a, b) => (a.e.zIndex || 0) - (b.e.zIndex || 0) || a.i - b.i);
  elements = list.map(o => normalize(o.e));
  nextId = Math.max(d.nextId || 1, ...elements.map(e => parseInt(String(e.id).replace(/\D/g, '')) + 1 || 1));
  selIds = [];
}

/* =====================================================================
   HISTORIA I AUTOZAPIS
   ===================================================================== */
const snapshot = () => JSON.stringify({ panel, elements, nextId });
let saveT = 0, saveFail = false, saveLow = false, saveExported = false, probedAt = -1;
/* Zajęte miejsce liczymy w znakach (tak liczą je przeglądarki). Limit bywa różny, więc nie zakładamy go z góry – o tym, że miejsce się kończy, mówi próbny zapis. */
const LS_PROBE = 512 * 1024, LS_CHECK_FROM = 2 * 1024 * 1024;
function storageUse() {
  const g = { tabs:0, templates:0, components:0, icons:0, other:0 }; let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i), n = k.length + localStorage.getItem(k).length;
      total += n; g[k === KEY || k === OLD_KEY ? 'tabs' : ({ panelbuilder_templates:'templates', panelbuilder_components:'components', panelbuilder_icons:'icons' })[k] || 'other'] += n;
    }
  } catch {}
  return { total, ...g };
}
function storageLow() {
  const n = storageUse().total;
  if (n < LS_CHECK_FROM) { probedAt = -1; return false; }
  if (probedAt >= 0 && Math.abs(n - probedAt) < 50000) return saveLow;   // próbny zapis jest kosztowny – powtarzamy go dopiero po większej zmianie
  probedAt = n;
  try { localStorage.setItem('panelbuilder_probe', 'x'.repeat(LS_PROBE)); return false; } catch { return true; } finally { try { localStorage.removeItem('panelbuilder_probe'); } catch {} }
}
function saveStatus(fail, low) {
  if (fail && !saveFail) toast('Zmiany nie zapisują się w przeglądarce – zapisz projekt do pliku');
  else if (!fail && saveFail) toast('Autozapis znów działa');
  else if (low && !saveLow) toast('Kończy się miejsce w pamięci przeglądarki');
  saveFail = fail; saveLow = low;
  const b = $('#save-warn'); if (!b) return;
  b.classList.toggle('hidden', !fail && !low); b.classList.toggle('text-red-400', fail); b.classList.toggle('text-amber-400', !fail);
  b.textContent = fail ? '⚠ Nie zapisano – zapisz do pliku' : '⚠ Kończy się miejsce – zapisz do pliku';
}
let saveWait = false;   // localStorage nie przyjął zapisu, ale zdjęcia są w drodze do IndexedDB – po ich zapisaniu próbujemy jeszcze raz
function saveNow() {
  clearTimeout(saveT); saveT = 0; let fail = false, rest = {};
  try {
    stashTab();
    rest = usedImgs(tabs.flatMap(t => t.elements)); Object.keys(rest).forEach(k => { if (imgSaved.has(k)) delete rest[k]; });   // zostają zdjęcia, których baza jeszcze nie potwierdziła
    localStorage.setItem(KEY, JSON.stringify({ v:3, active:activeTab, tabs:tabs.map(t => ({ id:t.id, panel:t.panel, elements:t.elements, nextId:t.nextId })), images:rest }));
  } catch { fail = true; }
  const keys = Object.keys(rest), add = keys.filter(k => !imgBusy.has(k));
  saveWait = fail && keys.length > 0;
  if (add.length) imgStore(add).then(saveNow, () => { if (saveWait) { saveWait = false; saveStatus(true, false); } });
  if (!saveWait) saveStatus(fail, !fail && storageLow());
}
function autosave() { clearTimeout(saveT); saveT = setTimeout(saveNow, 400); }
// zamknięcie lub ukrycie karty tuż po zmianie: nie czekamy na opóźniony zapis
const saveFlush = () => { if (saveT) saveNow(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) saveFlush(); });
window.addEventListener('pagehide', saveFlush);
window.addEventListener('beforeunload', e => { saveFlush(); if ((saveFail || saveWait) && !saveExported) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('click', () => { if (saveFail) autosave(); });   // miejsce mogło się zwolnić (np. usunięty szablon), choć projekt się nie zmienił
function commit() {
  clrSync();
  const s = snapshot();
  if (hist[hi] === s) return;
  hist = hist.slice(0, hi + 1); hist.push(s);
  if (hist.length > 100) hist.shift();
  hi = hist.length - 1;
  clrShare(); saveExported = false; autosave(); renderTop();
}
function restore(i) {
  const d = JSON.parse(hist[i]), set = panel.colorSet, from = hist[hi];
  panel = d.panel; elements = d.elements; nextId = d.nextId;
  selIds = selIds.filter(id => byId(id));
  hi = i; themeRestored(from, hist[i]); clrRestored(set); saveExported = false; autosave(); refresh();
}
/* =====================================================================
   KARTY (wiele paneli naraz) – każda ma własny stan i historię cofania
   ===================================================================== */
let tabs = [], activeTab = null, tabSeq = 1;
const newTabRec = () => ({ id:'t' + Date.now().toString(36) + (tabSeq++), panel:NEW_PANEL(), elements:[], nextId:1, hist:[], hi:-1, zoom:null, sx:0, sy:0 });
function stashTab() {
  const t = tabs.find(x => x.id === activeTab); if (!t) return;
  Object.assign(t, { panel, elements, nextId, hist, hi, zoom:ui.zoom, sx:area.scrollLeft, sy:area.scrollTop });
}
function applyTab(t) { panel = t.panel; elements = t.elements; nextId = t.nextId; hist = t.hist; hi = t.hi; selIds = []; drag = null; ui.region = null; }
function activate(t) {
  if (ui.crop) endCrop(false);
  activeTab = t.id; applyTab(t);
  if (!hist.length) commit();
  refresh();
  if (t.zoom) { setZoom(t.zoom); area.scrollLeft = t.sx; area.scrollTop = t.sy; drawRulers(); } else fitZoom();
  autosave();
}
function switchTab(id) { const t = tabs.find(x => x.id === id); if (!t || id === activeTab) return; stashTab(); activate(t); }
function newTab() {
  stashTab(); const t = newTabRec(); t.panel.title = 'Panel ' + (tabs.length + 1); clrJoin(t.panel); ['pdfFoot', 'pdfNum'].forEach(k => { if (panel[k]) t.panel[k] = panel[k]; });
  tabs.push(t); activate(t); return t;
}
function closeTab(id, force) {
  const i = tabs.findIndex(x => x.id === id); if (i < 0) return;
  const t = tabs[i], cur = id === activeTab;
  if (!force && (cur ? elements : t.elements).length && !confirm(`Zamknąć kartę „${cur ? panel.title : t.panel.title}”? Jej zawartość zostanie utracona.`)) return;
  if (tabs.length === 1) { Object.assign(t, { panel:NEW_PANEL(), elements:[], nextId:1, hist:[], hi:-1, zoom:null }); activate(t); return; }
  tabs.splice(i, 1);
  if (cur) activate(tabs[i] || tabs[i - 1]); else { renderTabs(); autosave(); }
}
function renderTabs() {
  const bar = $('#tabbar'); if (!bar) return;
  bar.innerHTML = tabs.map(t => {
    const on = t.id === activeTab, title = on ? panel.title : t.panel.title;
    return `<div class="group flex h-7 max-w-[200px] shrink-0 cursor-pointer items-center gap-1.5 rounded-t-md border border-b-0 pl-2.5 pr-1 text-[11px] ${on ? 'border-ink-600 bg-ink-850 font-medium text-ink-50' : 'border-transparent text-ink-400 hover:bg-ink-900 hover:text-ink-200'}" data-tab="${t.id}" title="${esc(title)} – dwuklik: zmień nazwę, środkowy przycisk: zamknij">` +
      `${ic('file', 'w-3.5 h-3.5')}<span class="truncate">${esc(title || 'Bez nazwy')}</span>` +
      `<button class="ib !h-5 !w-5 ${on ? '' : 'opacity-0 group-hover:opacity-100'}" data-tabclose="${t.id}" title="Zamknij kartę">${ic('x', 'w-3 h-3')}</button></div>`;
  }).join('') + `<button class="ib mb-0.5 ml-1 shrink-0" data-tabnew title="Nowa karta (pusty panel)">${ic('plus', 'w-4 h-4')}</button>`;
  const cur = bar.querySelector('[data-tab="' + activeTab + '"]'); if (cur) { const r = cur.getBoundingClientRect(), b = bar.getBoundingClientRect(); if (r.left < b.left + 4) bar.scrollLeft -= b.left + 4 - r.left; else if (r.right > b.right - 36) bar.scrollLeft += r.right - b.right + 36; }   // aktywna karta zawsze widoczna
}
$('#tabbar').addEventListener('click', e => {
  const c = e.target.closest('[data-tabclose]'); if (c) { closeTab(c.dataset.tabclose); return; }
  if (e.target.closest('[data-tabnew]')) { newTab(); return; }
  const t = e.target.closest('[data-tab]'); if (t) switchTab(t.dataset.tab);
});
$('#tabbar').addEventListener('auxclick', e => { const t = e.target.closest('[data-tab]'); if (e.button === 1 && t) { e.preventDefault(); closeTab(t.dataset.tab); } });
$('#tabbar').addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
$('#tabbar').addEventListener('dblclick', e => {
  const t = e.target.closest('[data-tab]'); if (!t || e.target.closest('button')) return;
  if (t.dataset.tab !== activeTab) switchTab(t.dataset.tab);
  const n = prompt('Nazwa panelu:', panel.title); if (n && n.trim()) { panel.title = n.trim(); commit(); renderBoard(); renderInspector(); }
});
// import / otwarcie pliku w osobnej karcie (gdy bieżąca jest pusta, używa jej)
function importInto(raw, newT) {
  if (!newT || !elements.length) return importText(raw);
  const prev = activeTab, t = newTab();
  try { importText(raw); } catch (err) { closeTab(t.id, true); switchTab(prev); throw err; }
}

const undo = () => { if (hi > 0) restore(hi - 1); };
const redo = () => { if (hi < hist.length - 1) restore(hi + 1); };

let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg;
  t.classList.remove('opacity-0', 'translate-y-2'); clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.add('opacity-0', 'translate-y-2'), 2000);
}

/* wiele kart: kółko myszy przewija pasek kart w poziomie (pasek przewijania jest ukryty, żeby nie podnosił kart) */
$('#tabbar').addEventListener('wheel', e => { const bar = e.currentTarget; if (bar.scrollWidth > bar.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); bar.scrollLeft += e.deltaY; } }, { passive: false });
['#toolbar', '#topbar-main'].forEach(s => $(s).addEventListener('wheel', e => { const bar = e.currentTarget; if (bar.scrollWidth > bar.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); bar.scrollLeft += e.deltaY; } }, { passive: false }));
$('#save-warn').addEventListener('click', () => saveAllJson());
