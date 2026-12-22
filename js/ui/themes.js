'use strict';
/* =====================================================================
   MOTYWY KOLORYSTYCZNE: jednym kliknięciem przemalowuje cały panel na gotową paletę.
   Każdy kolor (#hex) elementu dostaje rolę wg swojej jasności i nasycenia:
   akcent (nasycony) · powierzchnia (jasny) · tekst (ciemny) · obrys (pośredni) – i jest zamieniany na kolor z motywu.
   ===================================================================== */
const THEMES = [
  { id:'light',  name:'Jasny',       bg:'#ffffff', surface:'#f1f5f9', text:'#0f172a', border:'#cbd5e1', accent:'#2563eb' },
  { id:'dark',   name:'Ciemny',      bg:'#0f172a', surface:'#1e293b', text:'#e2e8f0', border:'#475569', accent:'#38bdf8' },
  { id:'ocean',  name:'Ocean',       bg:'#f0f9ff', surface:'#e0f2fe', text:'#0c4a6e', border:'#7dd3fc', accent:'#0284c7' },
  { id:'forest', name:'Las',         bg:'#f0fdf4', surface:'#dcfce7', text:'#14532d', border:'#86efac', accent:'#16a34a' },
  { id:'sunset', name:'Zachód słońca', bg:'#fff7ed', surface:'#ffedd5', text:'#7c2d12', border:'#fdba74', accent:'#ea580c' },
  { id:'grape',  name:'Fiolet',      bg:'#faf5ff', surface:'#f3e8ff', text:'#581c87', border:'#d8b4fe', accent:'#9333ea' },
  { id:'mono',   name:'Mono',        bg:'#ffffff', surface:'#f5f5f5', text:'#171717', border:'#a3a3a3', accent:'#404040' },
  { id:'night',  name:'Noc + złoto', bg:'#18181b', surface:'#27272a', text:'#fafafa', border:'#52525b', accent:'#facc15' }
];
const THEME_PROPS = ['textColor', 'accent', 'borderColor', 'bgColor', 'stroke', 'color', 'flowColor', 'headBg', 'headColor', 'colBg', 'stripeColor', 'trackColor'];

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
function themeColor(v, th, prev) {
  if (typeof v !== 'string' || !v) return v;
  const lc = v.trim().toLowerCase();
  if (prev) for (const k of ['bg', 'surface', 'text', 'border', 'accent']) if (prev[k] === lc) return th[k];
  const r = themeRole(v); if (!r) return v;
  if (r !== 'surface') return th[r];
  return themeRgb(v).every(x => x > 250) ? th.bg : th.surface;
}
function themeElement(e, th, prev, skip) {
  let n = 0;
  THEME_PROPS.forEach(p => { if (skip && p in skip) return; if (typeof e[p] === "string" && e[p]) { const c = themeColor(e[p], th, prev); if (c !== e[p]) { e[p] = c; n++; } } });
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
const themeSkip = e => !panel.themeAnn && !!((PB.widgets[e.type] || {}).caps || {}).ann;
function toggleThemeAnn() {
  panel.themeAnn = !panel.themeAnn;
  const th = THEMES.find(t => t.id === panel.theme);
  if (panel.themeAnn && th) { let n = 0; elements.forEach(e => { if (((PB.widgets[e.type] || {}).caps || {}).ann) n += themeElement(e, th, th); }); toast('Przemalowano rysunki: ' + n + ' kolorów'); }
  commit(); refresh();
}
