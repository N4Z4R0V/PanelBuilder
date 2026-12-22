'use strict';
/* =====================================================================
   EFEKTY WYGLĄDU (CSS / SVG – działają także w eksportowanym HTML i w PNG/SVG):
   tryb mieszania, rozmycie warstwy, rozmycie tła (szkło), dwa cienie rzucane,
   cień wewnętrzny / poświata wewnętrzna, gradient obrysu (liniowy / radialny), korekcja kolorów,
   poświata zewnętrzna, zanikanie krawędzi (maska) i przechylenie 3D.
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
/* ---------- gradient ramki i poświaty ----------
   CSS nie zna gradientu ramki z zaokrąglonymi rogami ani gradientu cienia, więc oba rysuje mały SVG. */
const fxGlowGrad = el => el.glow ? parseGradient(el.glowC) : null;
const fxGlowNum = el => ({ b:fxNum(el.glowB, 0, 250, 14), a:fxNum(el.glowA, 0, 100, 80) / 100 });
/* Element HTML: { defs, body, out, ring } w układzie, którego (0, 0) to róg elementu; out – o ile rysunek wystaje poza element. null = nic do rysowania.
   Poświata jest jak box-shadow: tylko na zewnątrz, więc nie prześwituje przez przezroczyste tło. */
function fxFrame(el, id = fxId(el)) {
  const w = Math.max(1, +el.w || 1), h = Math.max(1, +el.h || 1), m = Math.min(w, h) / 2, framed = HAS_FRAME.includes(el.type), bw = framed ? Math.min(Math.max(0, +el.borderWidth || 0), m) : 0;
  const ring = bw ? parseGradient(el.borderColor) : null, glow = fxGlowGrad(el); if (!ring && !glow) return null;
  const R = framed || el.type === 'alert' ? Math.min(Math.max(0, +el.radius || 0), m) : 0, at = i => outlinePath({ type:'box', radius:R }, w, h, i);
  let defs = '', body = '', out = 0;
  if (glow) {
    const { b, a } = fxGlowNum(el), s = Math.round(b / 4), W = w + 2 * s, H = h + 2 * s; out = Math.ceil(b * 1.5 + s) + 1;
    const area = `x="${-out}" y="${-out}" width="${w + 2 * out}" height="${h + 2 * out}"`;
    defs += gradSvg(glow, id + 'l', { box:{ x:-s, y:-s, w:W, h:H }, css:true }) + `<filter id="${id}b" filterUnits="userSpaceOnUse" ${area}><feGaussianBlur stdDeviation="${b / 2}"/></filter>` +
      `<clipPath id="${id}c"><path clip-rule="evenodd" d="M${-out} ${-out}H${w + out}V${h + out}H${-out}Z${at(0)}"/></clipPath>`;
    body += `<g clip-path="url(#${id}c)"><path d="${at(-s)}" fill="url(#${id}l)" opacity="${a}" filter="url(#${id}b)"/></g>`;
  }
  if (ring) {
    defs += gradSvg(ring, id + 'r', { box:{ x:0, y:0, w, h }, css:true });
    const dash = el.borderStyle === 'dashed' ? `${bw * 3} ${bw * 2}` : el.borderStyle === 'dotted' ? `${bw} ${bw}` : '';
    body += dash ? `<path d="${at(bw / 2)}" fill="none" stroke="url(#${id}r)" stroke-width="${bw}" stroke-dasharray="${dash}"/>`
      : `<path d="${at(0)}${bw < m ? at(bw) : ''}" fill-rule="evenodd" fill="url(#${id}r)"/>`;
  }
  return { defs, body, out, ring:!!ring, k:Math.min(m, Math.max(bw, R)) + out };
}
/* border-image działa na każdym elemencie (także polu i obrazku, do których nie da się nic włożyć) i może wystawać poza ramkę.
   Zwykle to jeden kawałek na cały element. W eksporcie na telefon („jedna kolumna”) elementy zmieniają szerokość, więc rogi i boki są osobno – inaczej ramka by się rozciągnęła. */
function fxFrameCss(el, f, slices) {
  const W = +el.w + 2 * f.out, H = +el.h + 2 * f.out;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${-f.out} ${-f.out} ${W} ${H}" preserveAspectRatio="none"><defs>${f.defs}</defs>${f.body}</svg>`;
  return `border-image:url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}') ${slices ? `${f.k} / ${f.k}px` : '0 fill / 0'} / ${f.out}px stretch;`;
}
/* Rysunek: poświata to rozmyta kopia jego zawartości (inner), pokolorowana gradientem i położona pod spodem; siła jak przy dwóch cieniach zwykłej poświaty.
   hole – ścieżka wycinana ze środka, gdy poświata musi leżeć nad tłem elementu (numer kroku). */
function fxGlowSvg(el, inner, w, h, hole = '') {
  const g = fxGlowGrad(el); if (!g || !inner || FX_NO.includes(el.type)) return '';
  const { b, a } = fxGlowNum(el), id = fxId(el), m = Math.ceil(4 * b + w + h), area = `x="${-m}" y="${-m}" width="${w + 2 * m}" height="${h + 2 * m}"`;
  // kopia dostaje własne identyfikatory, żeby w pliku nie było powtórzonych
  const copy = inner.replace(/\bid="([^"]+)"/g, `id="$1${id}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${id})`);
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;top:0;overflow:visible;display:block;pointer-events:none" aria-hidden="true"><defs>${gradSvg(g, id + 'l', { box:{ x:-b, y:-b, w:w + 2 * b, h:h + 2 * b } })}` +
    `<filter id="${id}b" filterUnits="userSpaceOnUse" ${area} color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0" result="s"/><feGaussianBlur in="s" stdDeviation="${b / 2}"/><feComponentTransfer result="n"><feFuncA type="linear" slope="${a}"/></feComponentTransfer>` +
    `<feMerge><feMergeNode in="n"/><feMergeNode in="s"/></feMerge><feGaussianBlur stdDeviation="${b}"/><feComponentTransfer result="f"><feFuncA type="linear" slope="${a}"/></feComponentTransfer><feMerge><feMergeNode in="f"/><feMergeNode in="n"/></feMerge></filter>` +
    `<mask id="${id}m" maskUnits="userSpaceOnUse" ${area}><g filter="url(#${id}b)">${copy}</g></mask>${hole ? `<clipPath id="${id}c"><path clip-rule="evenodd" d="M${-m} ${-m}H${w + m}V${h + m}H${-m}Z${hole}"/></clipPath>` : ''}</defs>` +
    `<g${hole ? ` clip-path="url(#${id}c)"` : ''}><rect ${area} fill="url(#${id}l)" mask="url(#${id}m)"/></g></svg>`;
}
PB.fx = function (el, svgType) {
  const s1 = fxShadow(el, 1), s2 = fxShadow(el, 2), ins = fxInset(el), blur = fxNum(el.fxBlur, 0, 100, 0), glass = fxNum(el.bgBlur, 0, 100, 0);
  const filters = [], boxes = []; let defs = '';
  // korekcja kolorów idzie na początek łańcucha filtrów, żeby nie przebarwiała cieni dodawanych niżej (dla elementów SVG)
  if (el.fxCol) {
    const col = [['brightness', 'fxBri', 100, 0, 300, '%'], ['contrast', 'fxCon', 100, 0, 300, '%'], ['saturate', 'fxSat', 100, 0, 300, '%'], ['hue-rotate', 'fxHue', 0, -180, 180, 'deg'],
      ['grayscale', 'fxGray', 0, 0, 100, '%'], ['sepia', 'fxSep', 0, 0, 100, '%'], ['invert', 'fxInv', 0, 0, 100, '%']];
    col.forEach(([fn, p, d, a, b, u]) => { const v = fxNum(el[p], a, b, d); if (v !== d) filters.push(`${fn}(${v}${u})`); });
  }
  // poświatę z gradientem rysują fxFrame (elementy HTML) i fxGlowSvg (rysunki)
  const glow = el.glow && !isGradient(el.glowC) ? { b: fxNum(el.glowB, 0, 250, 14), a: fxNum(el.glowA, 0, 100, 80), c: safeColor(el.glowC, '#3b82f6') } : null;
  if (svgType) {
    if (glow) { const c = fxRgba(glow.c, glow.a); filters.push(`drop-shadow(0 0 ${glow.b / 2}px ${c})`, `drop-shadow(0 0 ${glow.b}px ${c})`); }
    if (el.boxShadow && el.type !== 'blur') filters.push('drop-shadow(2px 3px 3px rgba(0,0,0,.45))');
    if (ins) {
      const id = fxId(el) + 'i';
      defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feFlood flood-color="${ins.c}" result="c"/><feComposite in="c" in2="SourceAlpha" operator="out" result="o"/><feOffset in="o" dx="${ins.x}" dy="${ins.y}" result="of"/><feGaussianBlur in="of" stdDeviation="${(ins.b / 2).toFixed(1)}" result="bl"/><feComposite in="bl" in2="SourceAlpha" operator="in" result="ins"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="ins"/></feMerge></filter></defs></svg>`;
      filters.push(`url(#${id})`);
    }
    [s1, s2].forEach(s => { if (s) filters.push(`drop-shadow(${s.x}px ${s.y}px ${s.b}px ${s.c})`); });
  } else {
    if (glow) boxes.push(`0 0 ${glow.b}px ${Math.round(glow.b / 4)}px ${fxRgba(glow.c, glow.a)}`);
    if (el.boxShadow) boxes.push('0 4px 14px rgba(0,0,0,.18)');
    [s1, s2].forEach(s => { if (s) boxes.push(`${s.x}px ${s.y}px ${s.b}px ${s.s}px ${s.c}`); });
    if (ins) boxes.push(`inset ${ins.x}px ${ins.y}px ${ins.b}px ${ins.c}`);
  }
  if (blur) filters.push(`blur(${blur}px)`);
  // zanikanie krawędzi: maska gradientowa (kąt = kierunek, w którym element znika), len = jak długi jest zanik (% wymiaru)
  let mask = '';
  if (el.fade) { const g = `linear-gradient(${fxNum(el.fadeAng, -360, 360, 180)}deg,#000 ${100 - fxNum(el.fadeLen, 5, 100, 40)}%,transparent 100%)`; mask = `-webkit-mask-image:${g};mask-image:${g};`; }
  // przechylenie 3D: perspektywa + obrót w osiach X / Y (dopisywane do transform przez PB.ctx, żeby nie zgubić obrotu elementu)
  const tx = fxNum(el.tiltX, -80, 80, 0), ty = fxNum(el.tiltY, -80, 80, 0);
  const tf = tx || ty ? `perspective(${fxNum(el.tiltP, 100, 3000, 800)}px) rotateX(${tx}deg) rotateY(${ty}deg)` : '';
  return {
    defs, tf,
    css: (boxes.length ? `box-shadow:${boxes.join(',')};` : '') + (filters.length ? `filter:${filters.join(' ')};` : '') +
      (glass ? `backdrop-filter:blur(${glass}px);-webkit-backdrop-filter:blur(${glass}px);` : '') + mask + fxBlendCss(el)
  };
};
