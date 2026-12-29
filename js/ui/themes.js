'use strict';
/* =====================================================================
   MOTYWY KOLORYSTYCZNE: jednym kliknięciem przemalowuje cały panel na gotową paletę.
   Każdy kolor (#hex) elementu dostaje rolę wg swojej jasności i nasycenia:
   akcent (nasycony) · powierzchnia (jasny) · tekst (ciemny) · obrys (pośredni) – i jest zamieniany na kolor z motywu.
   ===================================================================== */
const THEMES = [
  { id:'light',  name:'Jasny',       bg:'#ffffff', surface:'#f1f5f9', text:'#0f172a', border:'#cbd5e1', accent:'#2563eb' },
  { id:'dark',   name:'Ciemny',      bg:'#0f172a', surface:'#1e293b', text:'#e2e8f0', border:'#475569', accent:'#38bdf8' },
  { id:'ocean',  name:'Ocean',       bg:'#f0f9ff', surface:'#e0f2fe', text:'#0c4a6e', border:'#7dd3fc', accent:'#0369a1' },
  { id:'forest', name:'Las',         bg:'#f0fdf4', surface:'#dcfce7', text:'#14532d', border:'#86efac', accent:'#15803d' },
  { id:'sunset', name:'Zachód słońca', bg:'#fff7ed', surface:'#ffedd5', text:'#7c2d12', border:'#fdba74', accent:'#c2410c' },
  { id:'grape',  name:'Fiolet',      bg:'#faf5ff', surface:'#f3e8ff', text:'#581c87', border:'#d8b4fe', accent:'#9333ea' },
  { id:'mono',   name:'Mono',        bg:'#ffffff', surface:'#f5f5f5', text:'#171717', border:'#a3a3a3', accent:'#404040' },
  { id:'night',  name:'Noc + złoto', bg:'#18181b', surface:'#27272a', text:'#fafafa', border:'#52525b', accent:'#facc15' },
  { id:'rose',   name:'Róż',         bg:'#fff1f2', surface:'#ffe4e6', text:'#881337', border:'#fda4af', accent:'#be123c' },
  { id:'teal',   name:'Turkus',      bg:'#f0fdfa', surface:'#ccfbf1', text:'#134e4a', border:'#5eead4', accent:'#0f766e' },
  { id:'indigo', name:'Indygo',      bg:'#eef2ff', surface:'#e0e7ff', text:'#312e81', border:'#a5b4fc', accent:'#4f46e5' },
  { id:'lime',   name:'Limonka',     bg:'#f7fee7', surface:'#ecfccb', text:'#365314', border:'#bef264', accent:'#4d7c0f' },
  { id:'honey',  name:'Miód',        bg:'#fffbeb', surface:'#fef3c7', text:'#78350f', border:'#fcd34d', accent:'#b45309' },
  { id:'coffee', name:'Kawa',        bg:'#faf7f2', surface:'#efe6da', text:'#3f2a1d', border:'#c8b09a', accent:'#8b5e34' },
  { id:'wine',   name:'Wino',        bg:'#fbf6f6', surface:'#f3e3e5', text:'#4a0e1c', border:'#cfa3ab', accent:'#7f1d3a' },
  { id:'steel',  name:'Stal',        bg:'#f8fafc', surface:'#e2e8f0', text:'#1e293b', border:'#94a3b8', accent:'#475569' },
  { id:'navy',   name:'Granat',      bg:'#0b1437', surface:'#16224d', text:'#e0e7ff', border:'#46568f', accent:'#a5b4fc' },
  { id:'emerald', name:'Szmaragd',   bg:'#022c22', surface:'#064e3b', text:'#ecfdf5', border:'#2f7d64', accent:'#34d399' },
  { id:'ember',  name:'Żar',         bg:'#1c1210', surface:'#2e1d19', text:'#fef2ee', border:'#6b443a', accent:'#fb7a45' },
  { id:'neon',   name:'Neon',        bg:'#0a0a12', surface:'#1a1a2e', text:'#f5f3ff', border:'#4a4a6a', accent:'#ff4fd8' }
];
/* własne motywy: ten sam zapis co wyżej, id „own_…”, lista w localStorage przeglądarki */
const THEME_KEY = 'panelbuilder_themes', THEME_MAX = 24, THEME_COLS = [['bg', 'Tło'], ['surface', 'Karty i pola'], ['text', 'Tekst'], ['border', 'Obrys'], ['accent', 'Akcent']];
const themesOwn = () => { try { const a = JSON.parse(localStorage.getItem(THEME_KEY) || '[]'); return Array.isArray(a) ? a.filter(t => t && /^own_\w+$/.test(t.id) && THEME_COLS.every(([k]) => clrHex(t[k]))) : []; } catch { return []; } };
const themesStore = a => { try { localStorage.setItem(THEME_KEY, JSON.stringify(a)); return true; } catch { toast('Nie udało się zapisać motywu (brak miejsca w pamięci przeglądarki)'); return false; } };
const themeById = id => id ? THEMES.find(t => t.id === id) || themesOwn().find(t => t.id === id) || null : null;
const THEME_PROPS = ['textColor', 'accent', 'borderColor', 'bgColor', 'stroke', 'color', 'flowColor', 'headBg', 'headColor', 'colBg', 'stripeColor', 'trackColor', 'glowC'];
const THEME_TEXT = /^(textColor|headColor|c)$/;   // „c” = tekst komórki tabeli

function themeRgb(c) {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || '').trim()); if (!m) return null;
  let h = m[1]; if (h.length === 3) h = h.replace(/./g, x => x + x);
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function themeRole(c) {
  const rgb = themeRgb(c); if (!rgb) return null;
  const mx = Math.max(...rgb), mn = Math.min(...rgb), L = (mx + mn) / 510, chroma = (mx - mn) / 255;
  if (chroma > 0.28 && L > 0.15 && L < 0.9) return 'accent';
  if (L > 0.88) return 'surface';
  if (L < 0.32) return 'text';
  return 'border';
}
/* kolor → nowy kolor motywu. Kolory z poprzednio zastosowanego motywu są rozpoznawane dokładnie (zmiana motywu nie psuje ról) */
// drugi akcent motywu (akcent przesunięty w stronę tekstu): gradient po przemalowaniu nie robi się płaski, a kontrast z tłem tylko rośnie
const themeAlt = th => { const a = themeRgb(th.accent), t = themeRgb(th.text); return '#' + a.map((x, i) => Math.round(x * .65 + t[i] * .35).toString(16).padStart(2, '0')).join(''); };
function themeColor(v, th, prev, text) {
  if (typeof v !== 'string' || !v) return v;
  const lc = v.trim().toLowerCase();
  if (prev) for (const k of ['bg', 'surface', 'text', 'border', 'accent']) if (prev[k] === lc) return th[k];
  if (prev && themeAlt(prev) === lc) return themeAlt(th);
  let r = themeRole(v); if (!r) return v;
  if (r === 'border' && text) r = 'text';   // szary napis ma zostać czytelny, a nie zniknąć w kolorze obrysu
  if (r !== 'surface') return th[r];
  return themeRgb(v).every(x => x > 250) ? th.bg : th.surface;
}
// cała cecha: kolor albo gradient, punkt po punkcie
function themeValue(v, th, prev, text) {
  const g = v.includes('gradient(') ? parseGradient(v) : null; if (!g) return themeColor(v, th, prev, text);
  let acc = false;
  g.stops.forEach(s => { const c = themeColor(s.c, th, prev, text); s.c = c === th.accent && acc ? themeAlt(th) : c; if (c === th.accent) acc = true; });
  return gradStr(g);
}
function themeElement(e, th, prev, skip) {
  let n = 0;
  const put = (o, p) => { if (typeof o[p] === 'string' && o[p]) { const c = themeValue(o[p], th, prev, THEME_TEXT.test(p)); if (c !== o[p]) { o[p] = c; n++; } } };
  THEME_PROPS.forEach(p => { if (!(skip && p in skip)) put(e, p); });
  if (e.type === 'table' && !(skip && 'cells' in skip)) Object.values(e.cells || {}).forEach(s => { if (s && typeof s === 'object') { put(s, 'c'); put(s, 'bg'); } });
  if (e.type === 'chart' && !prev && (e.palette || 'mix') === 'mix' && !(skip && 'palette' in skip)) { e.palette = 'theme'; n++; }   // tylko przy pierwszym motywie – późniejszy wybór palety należy do użytkownika
  return n;
}
/* Kolory sprzed motywu: th0 = { cecha: [pierwotna, z motywu] } przy panelu, elemencie i stylu komórki.
   Cecha zmieniona potem ręcznie różni się od „z motywu”, więc „Bez motywu” jej nie rusza, a następny motyw bierze ją za nową pierwotną. */
const themeKeys = o => Object.keys(o).filter(p => CLR_PROPS.test(p) || p === 'palette' || (!o.type && (p === 'c' || p === 'bg')));
function themeTrack(owners, fn) {
  const was = owners.map(o => Object.fromEntries(themeKeys(o).map(p => [p, o[p]])));
  const n = fn();
  owners.forEach((o, i) => {
    const rec = { ...o.th0 };
    themeKeys(o).forEach(p => { const a = was[i][p] === undefined ? null : was[i][p]; if (o[p] !== was[i][p]) rec[p] = [rec[p] && rec[p][1] === a ? rec[p][0] : a, o[p]]; });
    if (Object.keys(rec).length) o.th0 = rec;
  });
  return n;
}
/* Zmiana w bieżącej karcie albo (ui.themeAll) we wszystkich. Dla pozostałych kart podstawiamy na chwilę ich stan pod zmienne globalne, żeby działał ten sam kod co w bieżącej. */
let themeSets = null;   // na czas zmiany we wszystkich kartach: identyfikator wspólnej listy → jej nowa zawartość
let themeSteps = [];   // zmiany obejmujące kilka kart: { idKarty: [krok przed, krok po] } – Ctrl+Z cofa je razem
function themeRun(fn) {
  clearTimeout(themePeekT); themePeekOn = false;   // i tak zaraz rysujemy prawdziwy stan
  if (!ui.themeAll || tabs.length < 2) { const n = fn(); commit(); refresh(); return { n, cards:1 }; }
  const step = {}, was = hist[hi]; let cards = 0;
  stashTab(); themeSets = new Map();
  const cur = { panel, elements, nextId, activeTab };
  try {
    tabs.filter(t => t.id !== cur.activeTab).forEach(t => {
      panel = t.panel; elements = t.elements; nextId = t.nextId; activeTab = t.id;
      if (!t.hist.length) { t.hist = [snapshot()]; t.hi = 0; }
      if (fn() !== null) cards++;
      clrSync(); t.panel = panel; t.elements = elements;
      const s = snapshot(), before = t.hist[t.hi]; if (s === before) return;
      t.hist = t.hist.slice(0, t.hi + 1).concat(s).slice(-100); t.hi = t.hist.length - 1; step[t.id] = [before, s];   // zawsze nowy krok, także gdy wynik jest równy wcześniejszemu
    });
  } finally { panel = cur.panel; elements = cur.elements; nextId = cur.nextId; activeTab = cur.activeTab; }
  // bieżąca karta na końcu: jej zapis wyrównuje wspólną listę w pozostałych, a one mają ją już wtedy taką samą
  const n = fn(); themeSets = null; if (n !== null) cards++;
  commit(); if (hist[hi] !== was) step[activeTab] = [was, hist[hi]];
  if (Object.keys(step).length > 1) themeSteps = themeSteps.concat(step).slice(-20);
  autosave(); refresh(); return { n, cards };
}
// cofnięcie lub ponowienie w bieżącej karcie: pozostałe karty idą razem z nią, o ile nic się w nich potem nie zmieniło
function themeRestored(from, to) {
  themeSteps.forEach(s => {
    const me = s[activeTab]; if (!me) return;
    const d = me[1] === from && me[0] === to ? 0 : me[0] === from && me[1] === to ? 1 : -1; if (d < 0) return;
    tabs.forEach(t => {
      const o = s[t.id], i = t.hi + (d ? 1 : -1); if (!o || t.id === activeTab || t.hist[t.hi] !== o[1 - d] || t.hist[i] !== o[d]) return;
      const x = JSON.parse(t.hist[i]); Object.assign(t, { panel:x.panel, elements:x.elements, nextId:x.nextId, hi:i });
    });
  });
}
function themeReset() {
  if (!panel.theme && !ui.themeAll) return;
  const r = themeRun(themeResetCard);
  toast(r.cards > 1 ? 'Przywrócono kolory sprzed motywu w kartach: ' + r.cards : r.n || r.n === null ? 'Przywrócono kolory sprzed motywu' : 'Motyw wyłączony – ten panel nie ma zapamiętanych wcześniejszych kolorów');
}
// wspólna lista sprzed motywu: kolory pierwotne pamięta każda karta, która była otwarta przy jego włączeniu
function themeSetBack() {
  const key = panel.colorSet; if (themeSets && themeSets.has(key)) return themeSets.get(key);
  const rec = Object.assign({}, ...clrMates().map(t => t.panel.clr0 || {}), panel.clr0);
  const l = clrList().map(c => { const r = rec[c.id]; return Array.isArray(r) && r[1] === c.c ? { ...c, c:r[0] } : { ...c }; });
  if (themeSets) themeSets.set(key, l); return l;
}
function themeResetCard() {
  const mates = clrMates().length > 0, back = mates && ui.themeAll ? themeSetBack() : null;
  if (!panel.theme) { if (back) clrApplyList(panel, elements, back); return null; }   // karta bez motywu (np. nowa) też wraca do pierwotnej wspólnej listy
  let n = 0;
  const own = clrOwners();
  own.forEach(o => {
    Object.entries(o.th0 || {}).forEach(([p, r]) => { if (Array.isArray(r) && o[p] === r[1]) { if (r[0] === null) delete o[p]; else o[p] = r[0]; n++; } });
    delete o.th0;
  });
  if (back) clrPutList(panel, back);
  else if (panel.clr0 && !mates) panel.colors = clrList().map(c => { const r = panel.clr0[c.id]; return Array.isArray(r) && r[1] === c.c ? { ...c, c:r[0] } : c; });
  // powrót tylko w tej karcie, gdy wspólna lista ma kolory motywu: elementy odzyskują swoje kolory, a powiązania z listą znikają
  if (back || !mates || !panel.clr0) own.forEach(o => Object.entries(o.clr || {}).forEach(([k, id]) => { const c = clrById(id); if (c) clrPut(o, k, c.c); }));   // o kolorze powiązanych miejsc decyduje lista
  own.forEach(o => {
    Object.entries(o.ln0 || {}).forEach(([k, id]) => { const c = clrById(id); if (c && !(o.clr || {})[k] && clrGet(o, k) === c.c) o.clr = { ...o.clr, [k]:id }; });
    delete o.ln0;
  });
  delete panel.clr0; delete panel.theme;
  return n;
}
function applyPanelTheme(id, was) {   // was: poprzednia wersja właśnie zmienionego motywu
  const th = themeById(id); if (!th) return;
  const ann = !!panel.themeAnn, r = themeRun(() => { if (!!panel.themeAnn !== ann) panel.themeAnn = ann; return themeCard(th, was); });
  toast(r.cards > 1 ? 'Zastosowano motyw „' + (/^own_/.test(th.id) ? th.name : PB.i18n.t(th.name)) + '” w kartach: ' + r.cards : 'Zastosowano motyw: ' + th.name + ' (przemalowano ' + r.n + ' kolorów)');
}
function themeCard(th, was) {
  const prev = was && was.id === panel.theme ? was : themeById(panel.theme);
  panel.theme = th.id;   // motyw zostaje zapamiętany: nowo dodawane elementy dostają jego kolory
  const list = clrList(), rec = { ...panel.clr0 };
  const n = themeTrack(clrOwners(), () => {
    let k = 0; panel.bgColor = th.bg; elements.forEach(e => { if (!themeSkip(e)) k += themeElement(e, th, prev); }); clrTheme(th, prev); return k;
  });
  // powiązania, które motyw właśnie zrywa (kod QR albo rysunek zostaje przy swoim kolorze, a lista się zmienia) – „Bez motywu” je odtworzy
  clrOwners().forEach(o => Object.entries(o.clr || {}).forEach(([k, id]) => { const c = clrById(id); if (c && clrGet(o, k) !== c.c) o.ln0 = { ...o.ln0, [k]:id }; }));
  list.forEach(c => { const now = clrById(c.id); if (now && now.c !== c.c) rec[c.id] = [rec[c.id] && rec[c.id][1] === c.c ? rec[c.id][0] : c.c, now.c]; });
  if (Object.keys(rec).length) panel.clr0 = rec;
  return n;
}
/* elementy rysowania (strzałki, kształty, pióro, dymki, kroki…) zostają bez zmian, chyba że włączono „Zmieniaj też rysunki” */
const themeSkip = e => e.type === 'qrcode' || e.type === 'barcode' /* skaner wymaga ciemnego kodu na jasnym tle */ || !panel.themeAnn && !!((PB.widgets[e.type] || {}).caps || {}).ann;
function toggleThemeAnn() {
  const on = !panel.themeAnn; let sum = 0;
  themeRun(() => {
    panel.themeAnn = on; const th = themeById(panel.theme);
    if (on && th) themeTrack(clrOwners(), () => elements.forEach(e => { if (((PB.widgets[e.type] || {}).caps || {}).ann) sum += themeElement(e, th, th); }));
  });
  if (on && themeById(panel.theme)) toast('Przemalowano rysunki: ' + sum + ' kolorów');
}

/* ---------- Własne motywy ---------- */
const themeBtn = (t, own) => `<button class="btn !justify-start !gap-1.5 !px-2${own ? ' min-w-0 flex-1' : ''}${panel.theme === t.id ? ' btn-on' : ''}" aria-pressed="${panel.theme === t.id}" data-act="theme:${t.id}" title="Przemalowuje cały panel na paletę „${esc(t.name)}” (Ctrl+Z cofa)"><span class="inline-flex shrink-0 overflow-hidden rounded border border-ink-600">${[t.bg, t.surface, t.accent, t.text].map(c => `<i style="display:block;width:7px;height:16px;background:${c}"></i>`).join('')}</span><span class="truncate"${own ? ' data-no-i18n' : ''}>${own ? esc(t.name) : t.name}</span></button>`;
// ostrzeżenie zamiast blokady: wybór kolorów należy do użytkownika
const themeNote = t => Math.min(a11yRatio(t.text, t.bg), a11yRatio(t.text, t.surface)) < 4.5 ? 'Tekst będzie słabo widoczny – zwiększ różnicę jasności między tekstem a tłem lub kartami.'
  : a11yRatio(t.accent, t.bg) < 3 ? 'Napisy na przyciskach będą słabo widoczne – akcent i tło mają zbliżoną jasność.' : '';
function themeOwnHtml() {
  const own = themesOwn(), t = ui.thEdit;
  const list = own.length ? `<div class="flex flex-col gap-1.5"><span class="lbl">Własne motywy</span>${own.map(x => `<div class="flex items-center gap-1">${themeBtn(x, true)}<button type="button" class="ib ib-sm" data-act="themeedit:${x.id}" title="Zmień motyw">${ic('pencil', 'w-3.5 h-3.5')}</button><button type="button" class="ib ib-sm" data-act="themedel:${x.id}" title="Usuń motyw">${ic('x', 'w-3.5 h-3.5')}</button></div>`).join('')}</div>` : '';
  if (!t) return list + `<button type="button" class="btn" data-act="themeedit:new">${ic('plus')} Własny motyw</button><div class="flex gap-2"><button type="button" class="btn flex-1" data-act="themeexp" ${own.length ? '' : 'disabled'} title="Zapisuje wszystkie własne motywy do pliku JSON">Eksportuj motywy</button><button type="button" class="btn flex-1" data-act="themeimp" title="Wczytuje motywy z pliku JSON (motywy o tej samej nazwie zostaną nadpisane)">Importuj motywy</button></div>`;
  themeDraftSoon();   // formularz jest widoczny, więc panel pokazuje ustawiane kolory (także po odświeżeniu, które narysowało prawdziwy stan)
  return list + `<div class="flex flex-col gap-2 rounded-md border border-ink-700 p-2"><label class="fld"><span class="lbl">Nazwa motywu</span><input class="field" type="text" maxlength="30" data-th="name" value="${esc(t.name)}"></label>` +
    THEME_COLS.map(([k, n]) => `<div class="fld fld-row"><span class="lbl">${n}</span><input class="clr" type="color" data-th="${k}" value="${t[k]}" aria-label="${n}"></div>`).join('') +
    `<p id="th-note" class="text-[11px] leading-snug text-amber-400">${themeNote(t)}</p><div class="flex gap-2"><button type="button" class="btn flex-1" data-act="themesave">Zapisz i zastosuj</button><button type="button" class="btn" data-act="themecancel">Anuluj</button></div></div>`;
}
// plik z motywami: na inny komputer albo jako kopia, bo lista żyje tylko w tej przeglądarce
function themeExport() {
  const a = themesOwn(); if (!a.length) return toast('Nie masz jeszcze własnych motywów');
  const blob = new Blob([JSON.stringify({ panelbuilder:'themes', version:1, themes:a }, null, 2)], { type:'application/json' });
  saveBlob(blob, 'panelbuilder-motywy.json').then(ok => { if (ok) toast('Wyeksportowano motywy: ' + a.length); });
}
// przyjmuje tylko nazwę i pięć kolorów. Id z pliku zostaje, żeby panel zrobiony na innym komputerze rozpoznał swój motyw
function themeImportText(txt) {
  let d; try { d = JSON.parse(txt); } catch { return toast('To nie jest poprawny plik motywów'); }
  if (!d || d.panelbuilder !== 'themes' || !Array.isArray(d.themes)) return toast('To nie jest plik motywów PanelBuildera');
  const a = themesOwn(); let n = 0, full = false;
  d.themes.slice(0, 200).forEach((t, i) => {
    const name = t && typeof t.name === 'string' ? t.name.trim().slice(0, 30) : ''; if (!name || !THEME_COLS.every(([k]) => clrHex(t[k]))) return;
    const id = /^own_\w{1,30}$/.test(t.id) ? t.id : '', at = a.findIndex(x => id && x.id === id), k = at >= 0 ? at : a.findIndex(x => x.name === name);
    if (k < 0 && a.length >= THEME_MAX) { full = true; return; }
    const o = { id:k >= 0 ? a[k].id : id || 'own_' + Date.now().toString(36) + i, name }; THEME_COLS.forEach(([c]) => { o[c] = clrHex(t[c]); });
    if (k >= 0) a[k] = o; else a.push(o); n++;
  });
  if (!n) return toast(full ? 'Lista własnych motywów jest pełna' : 'W pliku nie ma żadnych motywów do wczytania');
  if (!themesStore(a)) return;
  renderInspector(); toast(full ? 'Zaimportowano motywy: ' + n + ' – reszta się nie zmieściła' : 'Zaimportowano motywy: ' + n);
}
// nowy motyw zaczyna od obecnych kolorów panelu: aktywnego motywu albo najczęstszego koloru każdej roli
function themeGuess() {
  const base = themeById(panel.theme) || THEMES[0], out = {}; THEME_COLS.forEach(([k]) => { out[k] = base[k]; });
  if (themeById(panel.theme)) return out;
  const n = { accent:{}, text:{}, surface:{}, border:{} };
  clrUses().forEach(u => { const r = themeRole(u.c); if (r && !(r === 'surface' && u.c === '#ffffff') && !(r === 'border' && THEME_TEXT.test(u.p))) n[r][u.c] = (n[r][u.c] || 0) + 1; });   // szary napis to nie obrys
  Object.keys(n).forEach(r => { const top = Object.entries(n[r]).sort((a, b) => b[1] - a[1])[0]; if (top) out[r] = top[0]; });
  const bg = clrHex(panel.bgColor); if (bg && a11yRatio(bg, out.text) >= 4.5) out.bg = bg;
  return out;
}
function themeEdit(id) {
  const own = themesOwn(), t = own.find(x => x.id === id);
  if (!t && own.length >= THEME_MAX) return toast('Lista własnych motywów jest pełna');
  ui.thEdit = t ? { ...t } : { id:'', name:PB.i18n.t('Mój motyw') + (own.length ? ' ' + (own.length + 1) : ''), ...themeGuess() };
  renderInspector(); const f = inspector.querySelector('[data-th=name]'); if (f) { f.focus(); f.select(); }
}
function themeSave() {
  const t = ui.thEdit; if (!t) return;
  const own = themesOwn(), old = own.find(x => x.id === t.id), n = { id:old ? old.id : 'own_' + Date.now().toString(36), name:t.name.trim() || PB.i18n.t('Mój motyw') };
  THEME_COLS.forEach(([k]) => { n[k] = clrHex(t[k]); });
  if (!themesStore(old ? own.map(x => x === old ? n : x) : [...own, n])) return;
  ui.thEdit = null; applyPanelTheme(n.id, old);
}
function themeDel(id) {
  askDel('Usunąć ten motyw?', (themesOwn().find(t => t.id === id) || {}).name).then(v => {
    if (v && themesStore(themesOwn().filter(t => t.id !== id))) { if (ui.thEdit && ui.thEdit.id === id) ui.thEdit = null; renderInspector(); themePeekEnd(); }
  });
}
function themeCancel() { ui.thEdit = null; renderInspector(); themePeekEnd(); }
['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
  const k = e.target.dataset && e.target.dataset.th; if (!k || !ui.thEdit) return;
  ui.thEdit[k] = e.target.value; const n = document.getElementById('th-note'); if (n) n.textContent = PB.i18n.t(themeNote(ui.thEdit));
  if (k !== 'name') themeDraftSoon();
}));

/* ---------- Podgląd motywu po najechaniu ----------
   Motyw dostaje kopia panelu i tylko ona jest rysowana, więc autozapis, eksport i historia cofania nigdy nie widzą podglądu. */
let themePeekT = 0, themePeekOn = false, themeDraftR = 0;
function themeDraw(fn) {
  if (ui.live || ui.crop || board.contains(document.activeElement)) return;   // trwa edycja na panelu – przerysowanie by ją przerwało
  const cur = { panel, elements, clrDirty };
  try {
    panel = JSON.parse(JSON.stringify(panel)); elements = JSON.parse(JSON.stringify(elements));
    fn(); themePeekOn = true; renderBoard();
  } finally { panel = cur.panel; elements = cur.elements; clrDirty = cur.clrDirty; }
}
// tworzony motyw: panel pokazuje go od razu, dopóki formularz jest na ekranie; najwyżej raz na 16 ms, bo przeciąganie koloru wysyła zdarzenia bez przerwy
const themeDraft = () => !!ui.thEdit && !!inspector.querySelector('[data-th=name]');
function themeDraftSoon() {
  if (!themeDraftR) themeDraftR = setTimeout(() => { themeDraftR = 0; if (themeDraft()) themeDraw(() => themeCard(ui.thEdit)); }, 16);
}
function themePeek(act) {   // act: „theme:<id>” albo „themeoff”
  const off = act === 'themeoff', th = off ? null : themeById(act.slice(6));
  if (off ? !panel.theme : !th || th.id === panel.theme) return themePeekEnd();
  themeDraw(() => { if (off) themeResetCard(); else themeCard(th); });
}
function themePeekEnd() {
  clearTimeout(themePeekT); themePeekT = 0;
  if (themePeekOn && themeDraft()) return themeDraftSoon();   // po najechaniu na inny motyw wracamy do tworzonego
  if (themePeekOn) { themePeekOn = false; renderBoard(); }
}
const themePeekBtn = t => t && t.closest ? t.closest('#inspector [data-act^="theme:"], #inspector [data-act="themeoff"]') : null;
let themePeekAt = null;
function themePeekTo(b, wait) {
  if (b === themePeekAt) return;
  themePeekAt = b; clearTimeout(themePeekT);
  // krótka zwłoka: przejazd myszą przez listę nie przerysowuje panelu przy każdym przycisku
  themePeekT = setTimeout(() => { if (b && b.isConnected) themePeek(b.dataset.act); else themePeekEnd(); }, b ? wait : 60);
}
document.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') themePeekTo(themePeekBtn(e.target), 120); });
document.documentElement.addEventListener('pointerleave', () => themePeekTo(null));
// klawiatura: to samo po przejściu Tabem
document.addEventListener('focusin', e => { const b = themePeekBtn(e.target); if (b && b.matches(':focus-visible')) themePeekTo(b, 120); });
document.addEventListener('focusout', e => { if (themePeekAt && e.target === themePeekAt) themePeekTo(null); });
