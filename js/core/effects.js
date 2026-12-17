'use strict';
/* =====================================================================
   EFEKTY WYGLĄDU (CSS / SVG – działają także w eksportowanym HTML i w PNG/SVG):
   tryb mieszania, rozmycie warstwy, rozmycie tła (szkło), dwa cienie rzucane,
   cień wewnętrzny / poświata wewnętrzna oraz gradient obrysu (liniowy / radialny).
   ===================================================================== */
const FX_BLEND = [['normal','Normalny'],['multiply','Mnożenie (Multiply)'],['screen','Rozjaśnianie (Screen)'],['overlay','Nakładka (Overlay)'],['soft-light','Łagodne światło (Soft Light)'],['hard-light','Ostre światło (Hard Light)'],['color-dodge','Rozjaśnienie koloru (Color Dodge)'],['darken','Ściemnianie (Darken)'],['lighten','Rozjaśnianie jasnych (Lighten)'],['difference','Różnica (Difference)']];
const FX_NO = ['blur', 'dim', 'dimang', 'dimrad'];   // typy bez panelu efektów
const fxNum = (v, a, b, d = 0) => { v = parseFloat(v); return isNaN(v) ? d : Math.min(b, Math.max(a, v)); };
// kolor + krycie (%) → rgba(), bezpieczne dla CSS
function fxRgba(hex, alpha) {
  const c = safeColor(hex, '#000000'), m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c), a = fxNum(alpha, 0, 100, 40) / 100;
  if (!m) return c;
  let h = m[1]; if (h.length === 3) h = h.split('').map(x => x + x).join('');
  return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
}
const fxShadow = (el, n) => el['sh' + n] ? { x: fxNum(el['sh' + n + 'X'], -400, 400, n === 1 ? 2 : 0), y: fxNum(el['sh' + n + 'Y'], -400, 400, n === 1 ? 4 : 8), b: fxNum(el['sh' + n + 'B'], 0, 250, n === 1 ? 8 : 24), s: fxNum(el['sh' + n + 'S'], -200, 200, 0), c: fxRgba(el['sh' + n + 'C'] || '#000000', el['sh' + n + 'A'] ?? (n === 1 ? 35 : 20)) } : null;
const fxInset = el => el.ish ? { x: fxNum(el.ishX, -400, 400, 0), y: fxNum(el.ishY, -400, 400, 2), b: fxNum(el.ishB, 0, 250, 8), c: fxRgba(el.ishC || '#000000', el.ishA ?? 45) } : null;
const fxBlendCss = el => el.blend && el.blend !== 'normal' && FX_BLEND.some(b => b[0] === el.blend) ? `mix-blend-mode:${el.blend};` : '';
const fxId = el => 'fx' + (PB._fxn = (PB._fxn || 0) + 1) + String(el.id || 'x').replace(/\W/g, '');   // unikalne w całej stronie (kilka paneli / kart w jednym HTML)
/* Zwraca { css, defs }: css – style dopisywane do głównego elementu, defs – znaczniki SVG (filtr cienia wewnętrznego) do wstawienia w element.
   svgType = true dla adnotacji rysowanych w SVG (cień przez drop-shadow, bez „rozmiaru” cienia), false dla elementów HTML (box-shadow). */
PB.fx = function (el, svgType) {
  const s1 = fxShadow(el, 1), s2 = fxShadow(el, 2), ins = fxInset(el), blur = fxNum(el.fxBlur, 0, 100, 0), glass = fxNum(el.bgBlur, 0, 100, 0);
  const filters = [], boxes = []; let defs = '';
  if (svgType) {
    if (el.boxShadow && el.type !== 'blur') filters.push('drop-shadow(2px 3px 3px rgba(0,0,0,.45))');
    if (ins) {
      const id = fxId(el) + 'i';
      defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feFlood flood-color="${ins.c}" result="c"/><feComposite in="c" in2="SourceAlpha" operator="out" result="o"/><feOffset in="o" dx="${ins.x}" dy="${ins.y}" result="of"/><feGaussianBlur in="of" stdDeviation="${(ins.b / 2).toFixed(1)}" result="bl"/><feComposite in="bl" in2="SourceAlpha" operator="in" result="ins"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="ins"/></feMerge></filter></defs></svg>`;
      filters.push(`url(#${id})`);
    }
    [s1, s2].forEach(s => { if (s) filters.push(`drop-shadow(${s.x}px ${s.y}px ${s.b}px ${s.c})`); });
  } else {
    if (el.boxShadow) boxes.push('0 4px 14px rgba(0,0,0,.18)');
    [s1, s2].forEach(s => { if (s) boxes.push(`${s.x}px ${s.y}px ${s.b}px ${s.s}px ${s.c}`); });
    if (ins) boxes.push(`inset ${ins.x}px ${ins.y}px ${ins.b}px ${ins.c}`);
  }
  if (blur) filters.push(`blur(${blur}px)`);
  return {
    defs,
    css: (boxes.length ? `box-shadow:${boxes.join(',')};` : '') + (filters.length ? `filter:${filters.join(' ')};` : '') +
      (glass ? `backdrop-filter:blur(${glass}px);-webkit-backdrop-filter:blur(${glass}px);` : '') + fxBlendCss(el)
  };
};
/* Obrys z gradientem: { defs, paint } – paint to wartość atrybutu stroke. bbox = true dla kształtów (jednostki obwiedni), false dla linii i pióra (współrzędne elementu). */
function strokePaint(el, w, h, bbox) {
  const col = safeColor(el.stroke, '#ef4444');
  if (!el.sgOn) return { defs: '', paint: col };
  const id = fxId(el) + 'g', c1 = safeColor(el.sgC1, col), c2 = safeColor(el.sgC2, '#3b82f6');
  const stops = `<stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>`;
  if (el.sgType === 'radial') {
    const g = bbox ? 'cx="0.5" cy="0.5" r="0.707"' : `gradientUnits="userSpaceOnUse" cx="${w / 2}" cy="${h / 2}" r="${Math.hypot(w, h) / 2 || 1}"`;
    return { defs: `<defs><radialGradient id="${id}" ${g}>${stops}</radialGradient></defs>`, paint: `url(#${id})` };
  }
  const a = fxNum(el.sgAngle, -360, 360, 0) * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
  let g;
  if (bbox) g = `x1="${(.5 - dx / 2).toFixed(3)}" y1="${(.5 - dy / 2).toFixed(3)}" x2="${(.5 + dx / 2).toFixed(3)}" y2="${(.5 + dy / 2).toFixed(3)}"`;
  else { const r = (Math.abs(w * dx) + Math.abs(h * dy)) / 2 || 1; g = `gradientUnits="userSpaceOnUse" x1="${(w / 2 - dx * r).toFixed(1)}" y1="${(h / 2 - dy * r).toFixed(1)}" x2="${(w / 2 + dx * r).toFixed(1)}" y2="${(h / 2 + dy * r).toFixed(1)}"`; }
  return { defs: `<defs><linearGradient id="${id}" ${g}>${stops}</linearGradient></defs>`, paint: `url(#${id})` };
}
