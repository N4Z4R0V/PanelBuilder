'use strict';
/* =====================================================================
   STAN
   ===================================================================== */
const DEFAULT_PANEL = () => ({ title:'Mój panel', width:580, height:340, bgColor:'#ffffff', aiDescription:'', guides:[], locale:'pl-PL' });
const inPanel = e => e.x < panel.width && e.y < panel.height && e.x + e.w > 0 && e.y + e.h > 0;
/* nowy (pusty) panel dostaje język i format zgodny z językiem interfejsu; wczytane projekty bez pola locale zostają polskie */
const NEW_PANEL = () => ({ ...DEFAULT_PANEL(), locale: PB.i18n.panelLocale() });
let panel = NEW_PANEL(), elements = [], nextId = 1, selIds = [];
const ui = { shapeKind:'rect', grid:true, guides:true, live:false, zoom:1, ltab:'add', tool:'select', sticky:false, draw:{ color:'#ef4444', width:4, grad:null }, open:new Set(['pos','font','style','act','t-qs','t-props','dim']) };
const imgs = {}, blobs = {};   // obrazy osadzone w projekcie: klucz → data URL / blob URL
function regImg(key, dataUrl) {
  if (fontIs(key)) return fontReg(key, dataUrl);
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
// klucze plików osadzonych w elemencie: zdjęcie, zdjęcia galerii i pytań quizu, wideo lub dźwięk i jego okładka
const imgRefs = e => (e.type === 'image' ? [e.src] : e.type === 'media' ? [e.src, e.poster] : e.type === 'gallery' ? galList(e).map(p => p.src) : e.type === 'quiz' ? quizPics(e) : e.type === 'music' ? musList(e).map(t => t.src) : []).filter(s => String(s).startsWith('pbimg:')).map(s => s.slice(6));
const usedImgs = (list = elements, picsOnly) => { const o = {}; if (!picsOnly) fontKeys(list).forEach(k => { if (imgs[k]) o[k] = imgs[k]; }); list.forEach(e => imgRefs(e).forEach(k => { if (imgs[k]) o[k] = imgs[k]; })); return o; };
let hist = [], hi = -1, clipboard = [], clipTab = null, pasteN = 0, drag = null;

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
  if (d.images) Object.entries(d.images).forEach(([k, v]) => { addImg(k, v); });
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
  clearTimeout(saveT); saveT = 0; if (!winCanSave()) return; let fail = false, rest = {};
  try {
    stashTab();
    rest = usedImgs(tabs.flatMap(t => t.elements)); Object.keys(rest).forEach(k => { if (imgSaved.has(k)) delete rest[k]; });   // zostają zdjęcia, których baza jeszcze nie potwierdziła
    const s = JSON.stringify({ v:3, active:activeTab, tabs:tabs.map(t => ({ id:t.id, panel:t.panel, elements:t.elements, nextId:t.nextId })), images:rest });
    localStorage.setItem(KEY, s); winSaved(s);
  } catch { fail = true; }
  const keys = Object.keys(rest), add = keys.filter(k => !imgBusy.has(k));
  saveWait = fail && keys.length > 0;
  if (add.length) imgStore(add).then(saveNow, () => { if (saveWait) { saveWait = false; saveStatus(true, false); } });
  if (!saveWait) saveStatus(fail, !fail && storageLow());
  if (!fail) bakTick();
}
function autosave() { clearTimeout(saveT); saveT = setTimeout(saveNow, 400); fileMarkSoon(); }
// zamknięcie lub ukrycie karty tuż po zmianie: nie czekamy na opóźniony zapis
const saveFlush = () => { if (saveT) saveNow(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) saveFlush(); });
window.addEventListener('pagehide', saveFlush);
window.addEventListener('beforeunload', e => { saveFlush(); if ((saveFail || saveWait) && !saveExported) { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('click', () => { if (saveFail) autosave(); });   // miejsce mogło się zwolnić (np. usunięty szablon), choć projekt się nie zmienił
function commit() {
  ensureLayers(); sortLayers(); syncLinks();   // to samo robi rysowanie – inaczej w historii byłby inny stan niż na płótnie i w pliku
  clrSync(); shClean(); const moved = shPins(hist[hi]);
  const s = snapshot(), from = hist[hi], all = [...panEdit]; panEdit.clear();
  if (from === s) return;
  hist = hist.slice(0, hi + 1); hist.push(s); if (from && all.length) panSteps = panSteps.concat({ t:activeTab, a:from, b:s, k:all }).slice(-30);
  if (hist.length > 100) hist.shift();
  hi = hist.length - 1;
  clrShare(); shShare(from); saveExported = false; autosave(); renderTop(); if (moved) renderBoard();
}
function restore(i, more) {   // more: krok pośredni skoku w historii, bez rysowania
  const d = JSON.parse(hist[i]), set = panel.colorSet, from = hist[hi], to = hist[i], dir = i < hi ? -1 : 1, live = panel;
  panel = d.panel; elements = d.elements; nextId = d.nextId;
  selIds = selIds.filter(id => byId(id));
  hi = i; panRestored(live, from, to); themeRestored(from, to); clrRestored(set); shRestored(from, dir); shShare(from); if (more) return;
  saveExported = false; autosave(); refresh();
}
// skok o kilka kroków idzie po kolei, bo zmiany na pozostałych kartach cofają się krok po kroku
function restoreTo(i) { while (hi !== i) { const n = hi + (i < hi ? -1 : 1); restore(n, n !== i); } }
/* Ustawienia wspólne dla wszystkich kart (stopka PDF, pokaz na stronie): cofa je tylko karta, na której je zmieniono.
   Cofanie czegoś innego na pozostałych kartach nie może ich po cichu usunąć. */
const PAN_ALL = ['pdfFoot', 'pdfNum', 'siteAuto', 'siteFit']; let panEdit = new Set(), panSteps = [];
function panRestored(live, from, to) {
  if (tabs.length < 2) return;
  const st = panSteps.find(s => s.t === activeTab && ((s.a === from && s.b === to) || (s.b === from && s.a === to))), was = st && JSON.parse(from).panel; let kept = false;
  PAN_ALL.forEach(k => {
    const mine = !!st && st.k.includes(k) && was[k] === live[k], v = (mine ? panel : live)[k]; if (!mine && panel[k] !== v) kept = true;
    (mine ? tabs.map(t => t.panel) : []).concat(panel).forEach(p => { if (v === undefined) delete p[k]; else p[k] = v; });
  });
  if (kept) hist[hi] = snapshot();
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
  ui.poly = null; activeTab = t.id; applyTab(t);
  if (!hist.length) commit();
  refresh();
  if (t.zoom) { setZoom(t.zoom); area.scrollLeft = t.sx; area.scrollTop = t.sy; drawRulers(); } else fitZoom();
  autosave();
}
function switchTab(id) { const t = tabs.find(x => x.id === id); if (!t || id === activeTab) return; if (ui.poly) polyFinish(); stashTab(); activate(t); }
function newTab(withShared) {   // karta otwierana przez użytkownika dostaje wspólne elementy; karta pod wczytywany plik zostaje pusta
  if (ui.poly) polyFinish(); stashTab(); const t = newTabRec(); t.panel.title = 'Panel ' + (tabs.length + 1); clrJoin(t.panel); PAN_ALL.forEach(k => { if (panel[k]) t.panel[k] = panel[k]; });
  if (withShared && (panel.frame || +panel.screenH)) Object.assign(t.panel, { width:panel.width, height:phH(), bgColor:panel.bgColor, frame:panel.frame, mobileMode:panel.mobileMode, ...(+panel.screenH && elements.some(e => e.shared) ? { screenH:panel.screenH } : {}) });   // następny ekran tej samej aplikacji
  if (withShared) shJoin(t);
  tabs.push(t); activate(t); return t;
}
function closeTab(id, force) {
  const i = tabs.findIndex(x => x.id === id); if (i < 0) return;
  const t = tabs[i], cur = id === activeTab;
  if (!force && (cur ? elements : t.elements).length) { askCloseTab(id); return; }
  if (tabs.length === 1) { closeAllTabs(); return; }
  tabs.splice(i, 1);
  if (cur) activate(tabs[i] || tabs[i - 1]); else { renderTabs(); autosave(); }
}
function closeAllTabs() { const t = newTabRec(); tabs = [t]; activate(t); fileUse(null); }   // pusty panel nie może trafić do pliku zamkniętego projektu
/* Zamknięte karty zostają w pamięci razem ze swoją historią cofania, najwyżej 10 ostatnich zamknięć. Odświeżenie strony je usuwa:
   zapisywanie ich razem z projektem zajmowałoby miejsce w przeglądarce i zostawiało dane, które użytkownik uznał za usunięte. */
let closedTabs = [];
function rememberTabs(list) {
  bakTick(true); stashTab();
  closedTabs = [...closedTabs, { active:activeTab, file:projFile, list:list.map(t => ({ t:{ ...t }, at:tabs.indexOf(t) })) }].slice(-10);
}
function restoreTabs() {
  const c = closedTabs.pop(); if (!c) return toast('Nie ma zamkniętych kart do przywrócenia');
  stashTab(); const open = tabs.slice(), ids = {};
  if (open.length === 1 && !elements.length && hist.length < 2) { tabs = []; if (!projFile) fileUse(c.file); }   // pusta karta, która zastąpiła ostatnią zamkniętą
  c.list.forEach(({ t, at }) => {
    if (tabs.some(x => x.id === t.id)) t.id = ids[t.id] = newTabRec().id;   // ten sam projekt mógł zostać w tym czasie wczytany z pliku
    tabs.splice(Math.min(at, tabs.length), 0, t);
  });
  c.list.forEach(({ t }) => {
    t.elements.forEach(e => { if (ids[e.goTo]) e.goTo = ids[e.goTo]; });
    // wspólne kolory i elementy mogły się zmienić, gdy karta była zamknięta
    open.filter(o => tabs.includes(o)).forEach(o => redUse(o)(() => clrTabStep(t, () => {
      if (panel.colorSet && panel.colorSet === t.panel.colorSet && !clrSame(t.panel)) clrApplyList(t.panel, t.elements, panel.colors);
      elements.forEach(e => { const k = e.shared && shIn(t.elements, e.shared); if (k) shApply(k, e, [...new Set([...Object.keys(k), ...Object.keys(e)])], t); });
    })));
  });
  saveExported = false; const on = ids[c.active] || c.active; activate((c.list.find(x => x.t.id === on) || c.list[0]).t);
  toast(c.list.length > 1 ? `Przywrócono karty: ${c.list.length}` : 'Przywrócono kartę');
}
/* Zamykanie kilku kart z menu: which = 'others' | 'right' | 'all'; id = karta, której dotyczy menu – ona zostaje i staje się bieżąca, gdy bieżąca znika */
const tabsFor = (id, which) => { const i = tabs.findIndex(t => t.id === id); return i < 0 ? [] : tabs.filter((t, k) => which === 'all' || (which === 'right' ? k > i : k !== i)); };
function closeTabs(id, which) {
  stashTab(); const list = tabsFor(id, which), n = list.length; if (!n) return;
  const go = () => {
    rememberTabs(list); const lost = list.some(t => t.id === activeTab);
    if (n === tabs.length) closeAllTabs();
    else { tabs = tabs.filter(t => !list.includes(t)); if (lost) activate(tabs.find(t => t.id === id)); else { saveExported = false; renderTabs(); renderInspector(); autosave(); } }
    toast(n > 1 ? `Zamknięto karty: ${n}` : 'Zamknięto kartę', 'Cofnij', restoreTabs);
  };
  if (!list.some(t => t.elements.length)) return go();   // puste karty zamykają się bez pytania, tak jak pojedyncza
  pbAsk({ title:{ others:'Zamknąć pozostałe karty?', right:'Zamknąć karty po prawej?', all:'Zamknąć wszystkie karty?' }[which], focus:'ok',
    text:`Kart do zamknięcia: ${n}. Zamknięte karty da się przywrócić, dopóki nie odświeżysz ani nie zamkniesz programu.`, buttons:[['ok', 'Zamknij', 'primary']] }).then(v => { if (v) go(); });
}
/* „Wszystkie” tylko przy kilku kartach; domyślnie zaznaczona jest odpowiedź, która zamyka mniej */
function askCloseTab(id) {
  const t = tabs.find(x => x.id === id), n = tabs.length;
  pbAsk({ title:'Zamknąć kartę?', name:(id === activeTab ? panel.title : t.panel.title) || '–', focus:'one',
    text:n > 1 ? `Możesz zamknąć tylko tę kartę albo wszystkie otwarte (${n}). Zamknięte karty da się przywrócić, dopóki nie odświeżysz ani nie zamkniesz programu.` : 'Zamkniętą kartę da się przywrócić, dopóki nie odświeżysz ani nie zamkniesz programu.',
    buttons:n > 1 ? [['all', `Wszystkie (${n})`, 'danger'], ['one', 'Tylko ta', 'primary']] : [['one', 'Zamknij', 'primary']] })
    .then(v => {
      if (!v) return;
      rememberTabs(v === 'all' ? tabs : [t]); if (v === 'all') closeAllTabs(); else closeTab(id, true);
      toast(v === 'all' && n > 1 ? `Zamknięto karty: ${n}` : 'Zamknięto kartę', 'Cofnij', restoreTabs);
    });
}
/* Kolejność kart to kolejność w menu strony i w PDF, dlatego można ją zmieniać; „następna” i „poprzednia karta” idą za nią same */
function moveTab(id, to) {
  const i = tabs.findIndex(x => x.id === id); to = clamp(to, 0, tabs.length - 1); if (i < 0 || to === i) return false;
  tabs.splice(to, 0, tabs.splice(i, 1)[0]); saveExported = false; renderTabs(); renderInspector(); autosave(); return true;
}
const moveTabBy = (id, d) => moveTab(id, tabs.findIndex(x => x.id === id) + d);
function dupTab(id) {
  stashTab(); const i = tabs.findIndex(x => x.id === id); if (i < 0) return;
  const src = tabs[i], t = newTabRec(), c = JSON.parse(JSON.stringify({ panel:src.panel, elements:src.elements, nextId:src.nextId }));
  Object.assign(t, c, { zoom:src.zoom, sx:src.sx, sy:src.sy }); t.panel.title = (src.panel.title || PB.i18n.t('Bez nazwy')) + ' (' + PB.i18n.t('kopia') + ')';
  tabs.splice(i + 1, 0, t); activate(t); return t;
}
function renameTab(id) {
  if (id !== activeTab) switchTab(id);
  askText('Zmień nazwę karty', 'Nazwa panelu', panel.title).then(n => { if (n && n.trim()) { panel.title = n.trim(); commit(); renderBoard(); renderInspector(); } });
}
function renderTabs() {
  musDrop();
  const bar = $('#tabbar'); if (!bar) return;
  const had = bar.contains(document.activeElement);
  bar.innerHTML = tabs.map(t => {
    const on = t.id === activeTab, title = on ? panel.title : t.panel.title;
    return `<div role="tab" aria-selected="${on}" tabindex="${on ? 0 : -1}" class="group flex h-7 select-none max-w-[200px] shrink-0 cursor-pointer items-center gap-1.5 rounded-t-md border border-b-0 pl-2.5 pr-1 text-[11px] ${on ? 'border-ink-600 bg-ink-850 font-medium text-ink-50' : 'border-transparent text-ink-400 hover:bg-ink-900 hover:text-ink-200'}" data-tab="${t.id}" title="${esc(title)} – dwuklik: zmień nazwę, przeciągnij: zmień kolejność, środkowy przycisk: zamknij">` +
      `${ic('file', 'w-3.5 h-3.5')}<span class="truncate">${esc(title || 'Bez nazwy')}</span>` +
      `<button class="ib !h-5 !w-5 ${on ? '' : 'opacity-0 group-hover:opacity-100'}" tabindex="-1" data-tabclose="${t.id}" title="Zamknij kartę">${ic('x', 'w-3 h-3')}</button></div>`;
  }).join('') + `<button class="ib mb-0.5 ml-1 shrink-0" data-tabnew title="Nowa karta (pusty panel)">${ic('plus', 'w-4 h-4')}</button>` +
    (tabs.length > 1 ? `<button class="mb-0.5 ml-1 flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[11px] text-ink-300 hover:bg-ink-800 hover:text-ink-50" data-act="siteopen" title="Otwiera gotową stronę ze wszystkich kart w nowej karcie przeglądarki, bez zapisywania pliku (Ctrl+Shift+Enter)">${ic('newwin', 'w-3.5 h-3.5')}<span>Otwórz stronę</span></button><button class="mb-0.5 flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[11px] text-ink-300 hover:bg-ink-800 hover:text-ink-50" data-act="present" title="Pokazuje karty jedna po drugiej na pełnym ekranie, jak slajdy (Alt+Enter)">${ic('screen', 'w-3.5 h-3.5')}<span>Prezentacja</span></button>` : '');
  const cur = bar.querySelector('[data-tab="' + activeTab + '"]'); if (cur) { const r = cur.getBoundingClientRect(), b = bar.getBoundingClientRect(); if (r.left < b.left + 4) bar.scrollLeft -= b.left + 4 - r.left; else if (r.right > b.right - 36) bar.scrollLeft += r.right - b.right + 36; }   // aktywna karta zawsze widoczna
  if (had && cur) cur.focus({ preventScroll:true });   // pasek jest budowany od nowa, a klawiatura ma zostać na karcie
}
/* Przeciąganie kart myszą. Palec przewija pasek, więc na dotyku kolejność zmienia menu po przytrzymaniu karty. */
let tabDrag = null, tabDragged = false;
function tabDropAt(x) {   // miejsce wstawienia: przed pierwszą kartą, której środek jest na prawo od kursora
  const l = [...$('#tabbar').querySelectorAll('[data-tab]')], i = l.findIndex(n => { const r = n.getBoundingClientRect(); return x < r.left + r.width / 2; });
  return { l, i:i < 0 ? l.length : i };
}
function tabDragEnd(drop) {
  const d = tabDrag; tabDrag = null; if (!d || !d.on) return;
  $('#tabbar').querySelectorAll('[data-tab]').forEach(n => { n.style.boxShadow = n.style.opacity = ''; });
  if (drop && d.at !== undefined) { const i = tabs.findIndex(t => t.id === d.id); moveTab(d.id, d.at > i ? d.at - 1 : d.at); }
}
$('#tabbar').addEventListener('pointerdown', e => {
  tabDragged = false; const t = e.target.closest('[data-tab]');
  if (t && e.button === 0 && e.pointerType !== 'touch' && !e.target.closest('button')) tabDrag = { id:t.dataset.tab, x:e.clientX, on:false };
});
$('#tabbar').addEventListener('pointermove', e => {
  const d = tabDrag, bar = e.currentTarget; if (!d) return;
  if (!(e.buttons & 1)) { tabDragEnd(false); return; }
  if (!d.on) { if (Math.abs(e.clientX - d.x) < 6 || tabs.length < 2) return; d.on = tabDragged = true; try { bar.setPointerCapture(e.pointerId); } catch {} }
  const b = bar.getBoundingClientRect(); if (e.clientX < b.left + 24) bar.scrollLeft -= 12; else if (e.clientX > b.right - 24) bar.scrollLeft += 12;
  const { l, i } = tabDropAt(e.clientX); d.at = i;
  l.forEach((n, k) => { n.style.opacity = n.dataset.tab === d.id ? '.5' : ''; n.style.boxShadow = k === i ? 'inset 3px 0 0 #3b82f6' : i === l.length && k === i - 1 ? 'inset -3px 0 0 #3b82f6' : ''; });
});
$('#tabbar').addEventListener('pointerup', () => tabDragEnd(true));
$('#tabbar').addEventListener('pointercancel', () => tabDragEnd(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && tabDrag && tabDrag.on) { e.stopPropagation(); tabDragEnd(false); } }, true);
$('#tabbar').addEventListener('keydown', e => {
  const t = e.target.closest('[data-tab]'); if (!t || e.target !== t || e.ctrlKey || e.metaKey || e.altKey) return;
  const id = t.dataset.tab, i = tabs.findIndex(x => x.id === id), d = { ArrowLeft:-1, ArrowRight:1 }[e.key];
  if (d) { if (e.shiftKey) moveTab(id, i + d); else switchTab(tabs[(i + d + tabs.length) % tabs.length].id); }
  else if (e.key === 'Home') switchTab(tabs[0].id); else if (e.key === 'End') switchTab(tabs[tabs.length - 1].id);
  else if (e.key === 'F2') renameTab(id); else if (e.key === 'Delete') closeTab(id);
  else return;
  e.preventDefault(); e.stopPropagation();   // strzałki i Delete nie mogą przesunąć ani usunąć zaznaczonego elementu
});
$('#tabbar').addEventListener('click', e => {
  if (e.detail && e.currentTarget.contains(document.activeElement)) document.activeElement.blur();   // po kliknięciu myszą klawisze mają działać na płótnie
  if (tabDragged) { tabDragged = false; return; }
  const c = e.target.closest('[data-tabclose]'); if (c) { closeTab(c.dataset.tabclose); return; }
  if (e.target.closest('[data-tabnew]')) { newTab(true); return; }
  const t = e.target.closest('[data-tab]'); if (t) switchTab(t.dataset.tab);
});
$('#tabbar').addEventListener('auxclick', e => { const t = e.target.closest('[data-tab]'); if (e.button === 1 && t) { e.preventDefault(); closeTab(t.dataset.tab); } });
$('#tabbar').addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });
$('#tabbar').addEventListener('dblclick', e => {
  const t = e.target.closest('[data-tab]'); if (!t || e.target.closest('button')) return;
  renameTab(t.dataset.tab);
});
/* import / otwarcie pliku w osobnej karcie (gdy bieżąca jest pusta, używa jej); zwraca true, gdy poza wczytaną treścią nic nie jest otwarte
   (przy pytaniu o zastąpienie kart – obietnicę) */
function importInto(raw, newT) {
  if (!newT || !elements.length) { const one = tabs.length === 1, p = importText(raw); if (p !== undefined) return p; if (one) fileUse(null); return one; }
  const prev = activeTab, t = newTab(), drop = () => { closeTab(t.id, true); switchTab(prev); };
  try { return importText(raw, drop) || false; } catch (err) { drop(); throw err; }
}

const undo = () => { const P = ui.poly; if (P) { polyFinish(); if (P.pts.length < 2) return; } if (hi > 0) restore(hi - 1); };
const redo = () => { if (ui.poly) polyFinish(); if (hi < hist.length - 1) restore(hi + 1); };

let toastT;
function toast(msg, label, fn) {   // label i fn: przycisk w komunikacie, np. „Cofnij”; taki komunikat zostaje dłużej
  const t = $('#toast'), hide = () => { t.classList.add('opacity-0', 'translate-y-2', 'pointer-events-none'); const b = t.querySelector('button'); if (b) b.remove(); };
  t.textContent = msg; t.classList.toggle('pointer-events-none', !fn);
  if (fn) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ml-3 rounded border border-white/60 px-2 py-0.5 hover:bg-white/20'; b.textContent = label;
    b.addEventListener('click', () => { clearTimeout(toastT); hide(); fn(); }); t.append(b);
  }
  t.classList.remove('opacity-0', 'translate-y-2'); clearTimeout(toastT);
  toastT = setTimeout(hide, fn ? 8000 : 2000);
}

/* wiele kart: kółko myszy przewija pasek kart w poziomie (pasek przewijania jest ukryty, żeby nie podnosił kart) */
$('#tabbar').addEventListener('wheel', e => { const bar = e.currentTarget; if (bar.scrollWidth > bar.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); bar.scrollLeft += e.deltaY; } }, { passive: false });
['#toolbar', '#topbar-main'].forEach(s => $(s).addEventListener('wheel', e => { const bar = e.currentTarget; if (bar.scrollWidth > bar.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); bar.scrollLeft += e.deltaY; } }, { passive: false }));
$('#save-warn').addEventListener('click', () => saveAllJson());
