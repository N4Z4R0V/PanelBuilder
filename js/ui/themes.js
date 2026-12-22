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
  return n;
}
function applyPanelTheme(id) {
  const th = THEMES.find(t => t.id === id); if (!th) return;
  const prev = THEMES.find(t => t.id === panel.theme) || null;
  panel.bgColor = th.bg; panel.theme = th.id;   // motyw zostaje zapamiętany: nowo dodawane elementy dostają jego kolory
  let n = 0; elements.forEach(e => { if (themeSkip(e)) return; n += themeElement(e, th, prev); }); clrTheme(th, prev);
  commit(); refresh(); toast('Zastosowano motyw: ' + th.name + ' (przemalowano ' + n + ' kolorów)');
}
/* elementy rysowania (strzałki, kształty, pióro, dymki, kroki…) zostają bez zmian, chyba że włączono „Zmieniaj też rysunki” */
const themeSkip = e => e.type === 'qrcode' || e.type === 'barcode' /* skaner wymaga ciemnego kodu na jasnym tle */ || !panel.themeAnn && !!((PB.widgets[e.type] || {}).caps || {}).ann;
function toggleThemeAnn() {
  panel.themeAnn = !panel.themeAnn;
  const th = THEMES.find(t => t.id === panel.theme);
  if (panel.themeAnn && th) { let n = 0; elements.forEach(e => { if (((PB.widgets[e.type] || {}).caps || {}).ann) n += themeElement(e, th, th); }); toast('Przemalowano rysunki: ' + n + ' kolorów'); }
  commit(); refresh();
}
