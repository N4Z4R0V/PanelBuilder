'use strict';
/* =====================================================================
   NARZĘDZIA
   ===================================================================== */
const KEY = 'panelbuilder_tw_v2', OLD_KEY = 'panelbuilder_pro_autosave_v1';
let GRID = 8;
try { const g = +localStorage.getItem('panelbuilder_grid'); if (g >= 1 && g <= 100) GRID = g; } catch {}
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/* Gradienty CSS: parsujemy ściśle (tylko liczby, kolory #hex / nazwa / rgb() / hsl() i %), a na zewnątrz oddajemy
   WYŁĄCZNIE ponownie zbudowany z tych tokenów napis – nic z wejścia nie trafia do CSS / SVG bez walidacji. */
const GRAD_STOP = /^(#[0-9a-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d\s.,%/]+\))(?:\s+(-?\d+(?:\.\d+)?)%)?$/i;
function parseGradient(s) {
  const m = /^(linear|radial)-gradient\(([\s\S]*)\)$/i.exec(String(s || '').trim()); if (!m) return null;
  const parts = []; let d = 0, cur = '';
  for (const ch of m[2]) { if (ch === '(') d++; if (ch === ')') d--; if (d < 0) return null; if (ch === ',' && d === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; }
  if (d !== 0) return null; parts.push(cur.trim());
  const type = m[1].toLowerCase(); let angle = 180, i = 0;
  if (type === 'linear' && /^-?\d+(\.\d+)?deg$/i.test(parts[0])) { angle = parseFloat(parts[0]); i = 1; }
  else if (type === 'radial' && /^(circle|ellipse)$/i.test(parts[0])) i = 1;
  const stops = [];
  for (; i < parts.length; i++) { const sm = GRAD_STOP.exec(parts[i]); if (!sm) return null; stops.push({ c: sm[1], p: sm[2] == null ? null : clampN(parseFloat(sm[2]), 0, 100) }); }
  if (stops.length < 2 || stops.length > 8) return null;
  stops.forEach((s, k) => { if (s.p == null) s.p = Math.round(k / (stops.length - 1) * 100); });
  return { type, angle: ((angle % 360) + 360) % 360, stops };
}
function clampN(v, a, b) { return Math.min(b, Math.max(a, v)); }
const gradStr = g => { const st = g.stops.map(s => `${s.c} ${s.p}%`).join(', '); return g.type === 'linear' ? `linear-gradient(${g.angle}deg, ${st})` : `radial-gradient(circle, ${st})`; };
const isGradient = c => !!parseGradient(c);
const safeColor = (c, fb = 'transparent') => {
  c = String(c || '').trim();
  if (/^(#[0-9a-f]{3,8}|[a-z]+|(rgb|hsl)a?\([\d\s.,%/]+\))$/i.test(c)) return c;
  const g = /gradient\(/i.test(c) ? parseGradient(c) : null;
  return g ? gradStr(g) : fb;
};
/* gradient → SVG (<defs>) z unikalnym id, żeby działał także w SVG / PNG; zwraca { fill, defs } */
function svgGradient(c, id) {
  const g = parseGradient(c); if (!g) return null;
  const sid = String(id).replace(/[^\w-]/g, '_'), stops = g.stops.map(s => `<stop offset="${s.p}%" stop-color="${s.c}"/>`).join('');
  if (g.type === 'radial') return { fill: `url(#${sid})`, defs: `<defs><radialGradient id="${sid}" cx="50%" cy="50%" r="70%">${stops}</radialGradient></defs>` };
  const a = g.angle * Math.PI / 180, dx = Math.sin(a) / 2, dy = -Math.cos(a) / 2, f = v => +(v * 100).toFixed(2) + '%';
  return { fill: `url(#${sid})`, defs: `<defs><linearGradient id="${sid}" x1="${f(.5 - dx)}" y1="${f(.5 - dy)}" x2="${f(.5 + dx)}" y2="${f(.5 + dy)}">${stops}</linearGradient></defs>` };
}
const safeUrl = u => /^\s*(javascript|vbscript):/i.test(u || '') ? '' : String(u || '').trim();
const toHex = c => {
  c = String(c || '').trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + [...c.slice(1)].map(x => x + x).join('');
  return '#ffffff';
};
