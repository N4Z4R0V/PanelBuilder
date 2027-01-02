'use strict';
/* PanelBuilder – wektorowy eksport SVG.
   Zwykły panelSvg() wkłada cały panel w <foreignObject>, którego nie czytają Inkscape, Illustrator ani Figma.
   Tu każdy element jest zamieniany na natywne <rect>, <text>, <image> i <svg>; zmierzony układ (pozycje, łamanie wierszy)
   bierzemy z prawdziwego DOM-u. Element, którego nie umiemy wiernie zamienić (filtry, rozmycie tła, cienie wewnętrzne itp.), zostaje
   w <foreignObject> – dzięki temu eksport nigdy nic nie gubi. */

const SVGX_TAGS = new Set(['DIV', 'SPAN', 'B', 'I', 'U', 'STRONG', 'EM', 'P', 'BR', 'SMALL', 'SUB', 'SUP', 'A', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BUTTON', 'LABEL', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TD', 'TH', 'CAPTION', 'UL', 'OL', 'LI']);
let svgxDefs = [], svgxUid = 0, svgxApprox = false, svgxEl = null, svgxForm = null;   // definicje (filtry cieni) zbierane osobno i wstawiane na początku pliku
const svgxNum = n => Math.round(n * 100) / 100;
const svgxEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// kolor „rgba(r,g,b,a)” → [kolor, krycie]; null = przezroczysty
function svgxColor(c) {
  const m = /^rgba?\(([^)]+)\)$/.exec((c || '').trim()); if (!m) return c && c !== 'transparent' ? [c, 1] : null;
  const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat), a = p.length > 3 ? p[3] : 1;
  return a <= 0 ? null : ['rgb(' + Math.round(p[0]) + ',' + Math.round(p[1]) + ',' + Math.round(p[2]) + ')', a];
}
const svgxFill = (c, attr) => { const k = svgxColor(c); return k ? ` ${attr}="${k[0]}"` + (k[1] < 1 ? ` ${attr}-opacity="${svgxNum(k[1])}"` : '') : ''; };

// jeden wiersz tekstu: (x, y) to lewy brzeg i środek wiersza; kolor i krój z computed style rodzica (color = nadpisanie koloru)
function svgxText(s, x, y, cs, anchor, color, grad) {
  if (!s || !s.trim()) return '';
  const c = color || cs.color, col = svgxColor(c), ls = parseFloat(cs.letterSpacing);
  return `<text x="${svgxNum(x)}" y="${svgxNum(y)}" dominant-baseline="central" xml:space="preserve" font-family="${svgxEsc(cs.fontFamily)}" font-size="${cs.fontSize}" font-weight="${cs.fontWeight}"` +
    (cs.fontStyle !== 'normal' ? ` font-style="${cs.fontStyle}"` : '') + (ls ? ` letter-spacing="${svgxNum(ls)}"` : '') + (anchor ? ` text-anchor="${anchor}"` : '') +
    (cs.textDecorationLine !== 'none' ? ` text-decoration="${cs.textDecorationLine}"` : '') + (grad ? ` fill="${grad}"` : svgxFill(c, 'fill') + (col ? '' : ' fill="none"')) + `>${svgxEsc(s)}</text>`;
}

// cień wewnętrzny bez rozmycia i przesunięcia to zwykła obwódka (np. dzisiejszy dzień w kalendarzu)
const SVGX_RING = /(?:^|\s)0px 0px 0px ([\d.]+)px inset/;
const svgxRings = (cs, x, y, w, h, rad) => cs.boxShadow === 'none' ? '' : cs.boxShadow.split(/,\s*(?=rgba?\()/).filter(p => SVGX_RING.test(p)).reverse().map(p => {
  const s = parseFloat(SVGX_RING.exec(p)[1]), hf = s / 2, r = Math.max(0, rad - hf);
  return `<rect x="${svgxNum(x + hf)}" y="${svgxNum(y + hf)}" width="${svgxNum(Math.max(0, w - s))}" height="${svgxNum(Math.max(0, h - s))}"${r ? ` rx="${svgxNum(r)}"` : ''} fill="none"${svgxFill(/rgba?\([^)]*\)/.exec(p)[0], 'stroke')} stroke-width="${s}"/>`;
}).join('');
/* różne boki przy zaokrąglonych rogach (np. kolorowy pasek z lewej): każdy bok to jego wycinek wspólnego pierścienia, rozdzielony po przekątnej rogu */
function svgxSides(sides, x, y, w, h, rad) {
  const W = ['Top', 'Right', 'Bottom', 'Left'].map(s => (sides.find(b => b && b.s === s) || { wd:0 }).wd), [t, r, b, l] = W, rr = Math.min(rad, w / 2, h / 2), n = svgxNum;
  const box = (x, y, w, h, c) => `M${n(x + c[0][0])} ${n(y)}H${n(x + w - c[1][0])}A${n(c[1][0])} ${n(c[1][1])} 0 0 1 ${n(x + w)} ${n(y + c[1][1])}V${n(y + h - c[2][1])}A${n(c[2][0])} ${n(c[2][1])} 0 0 1 ${n(x + w - c[2][0])} ${n(y + h)}H${n(x + c[3][0])}A${n(c[3][0])} ${n(c[3][1])} 0 0 1 ${n(x)} ${n(y + h - c[3][1])}V${n(y + c[0][1])}A${n(c[0][0])} ${n(c[0][1])} 0 0 1 ${n(x + c[0][0])} ${n(y)}Z`;
  const inn = (a, b) => rr > a && rr > b ? [rr - a, rr - b] : [0, 0], ring = box(x, y, w, h, [[rr, rr], [rr, rr], [rr, rr], [rr, rr]]) + box(x + l, y + t, Math.max(0, w - l - r), Math.max(0, h - t - b), [inn(l, t), inn(r, t), inn(r, b), inn(l, b)]);
  const k = Math.min(w / ((l + r) || 1e-6), h / ((t + b) || 1e-6)), P = [[x + l * k, y + t * k], [x + w - r * k, y + t * k], [x + w - r * k, y + h - b * k], [x + l * k, y + h - b * k]], C = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  return sides.map((s, i) => {
    if (!s) return ''; const j = (i + 1) % 4, id = 'bs' + (++svgxUid); svgxDefs.push(`<clipPath id="${id}"><path d="M${[C[i], C[j], P[j], P[i]].map(p => p.map(n).join(' ')).join('L')}Z"/></clipPath>`);
    return `<path clip-path="url(#${id})" fill-rule="evenodd" d="${ring}"${svgxFill(s.col, 'fill')}/>`;
  }).join('');
}

// cienie zewnętrzne (box-shadow) jako rozmyte prostokąty z filtrem; null = cień wewnętrzny lub nierozpoznany (wtedy zostaje foreignObject)
function svgxShadows(cs, x, y, w, h, rad) {
  if (cs.boxShadow === 'none') return '';
  let out = '';
  const parts = cs.boxShadow.split(/,\s*(?=rgba?\()/);
  for (let i = parts.length - 1; i >= 0; i--) {   // pierwszy cień leży na wierzchu, więc rysujemy od końca
    const p = parts[i], cm = /rgba?\([^)]*\)/.exec(p); if (!cm) return null; if (/inset/.test(p)) { if (SVGX_RING.test(p)) continue; return null; }   // obwódkę wewnątrz dorysowuje svgxRings
    const n = p.replace(cm[0], '').trim().split(/\s+/).map(parseFloat); if (n.length < 2 || n.some(isNaN)) return null;
    const [dx, dy, blur = 0, spread = 0] = n, k = svgxColor(cm[0]); if (!k) continue;
    let f = '';
    if (blur > 0) { const id = 'sh' + (++svgxUid); svgxDefs.push(`<filter id="${id}" filterUnits="userSpaceOnUse" x="${svgxNum(x + dx - spread - blur * 2)}" y="${svgxNum(y + dy - spread - blur * 2)}" width="${svgxNum(Math.max(0, w + 2 * spread) + blur * 4)}" height="${svgxNum(Math.max(0, h + 2 * spread) + blur * 4)}"><feGaussianBlur stdDeviation="${svgxNum(blur / 2)}"/></filter>`); f = ` filter="url(#${id})"`; }
    out += `<rect x="${svgxNum(x + dx - spread)}" y="${svgxNum(y + dy - spread)}" width="${svgxNum(Math.max(0, w + 2 * spread))}" height="${svgxNum(Math.max(0, h + 2 * spread))}"` +
      (rad || spread > 0 ? ` rx="${svgxNum(Math.max(0, rad + spread))}"` : '') + svgxFill(cm[0], 'fill') + f + '/>';
  }
  return out;
}

/* Komórki stykają się w ułamku piksela i po wygładzeniu krawędzi prześwitywałoby między nimi tło. Dlatego każda zachodzi odrobinę pod następną,
   rysowaną później: tło (x, y) tylko pod kryjącą sąsiadkę, linie (lx, ly) tam, gdzie biegną dalej – poza półprzezroczystymi, które na zakładce by ściemniały.
   Przy scalonych komórkach sąsiadka może być narysowana wcześniej albo kończyć się gdzie indziej – wtedy bez zakładki. */
const SVGX_OVER0 = { x:0, y:0, lx:0, ly:0 }, SVGX_OVER = 2;
const svgxGrids = new WeakMap();
// położenie komórki w siatce i jej sąsiadki po prawej i pod spodem
function svgxCell(node) {
  const tb = node.closest('table'); if (!svgxGrids.has(tb)) svgxGrids.set(tb, PBFX.grid(tb));
  const g = svgxGrids.get(tb), o = g[node.parentNode.rowIndex].find(k => k && k.td === node), r2 = o.r + o.rs, c2 = o.c + o.cs, uniq = l => [...new Set(l.filter(Boolean))];
  const right = uniq(g.slice(o.r, r2).map(row => row[c2])), down = uniq((g[r2] || []).slice(o.c, c2));
  return { o, right, down, onX:right.length > 0 && right[right.length - 1].r + right[right.length - 1].rs === r2, onY:down.length > 0 && down[down.length - 1].c + down[down.length - 1].cs === c2 };
}
function svgxOver(node) {
  const { o, right, down, onX, onY } = svgxCell(node);
  const solid = n => { if (!n) return 0; const s = getComputedStyle(n), c = svgxColor(s.backgroundColor), g = svgxLayers(s.backgroundImage) || [], own = g.length && parseGradient(g[g.length - 1]);
    return (c && c[1] === 1) || (own && !/, none$/.test(s.backgroundImage) && !own.stops.some(p => (svgxColor(p.c) || [0, 0])[1] < 1) && !/no-repeat$/.test(s.backgroundRepeat)) ? SVGX_OVER : 0; };
  const all = l => l.length && l.every(k => k.r >= o.r && solid(k.td)) ? SVGX_OVER : 0;
  return { x:all(right), y:all(down), lx:onX ? SVGX_OVER : 0, ly:onY ? SVGX_OVER : 0 };
}
// tło, obrys (także różny na bokach) i cień prostokąta elementu; null = coś, czego SVG nie odda wiernie
// promień rogu; przy procentach (kółko rozciągnięte w elipsę) ex, ey to nadwyżka w poziomie i w pionie
function svgxRad(cs, w, h) {
  const v = cs.borderTopLeftRadius, n = parseFloat(v) || 0; if (!/%/.test(v)) return [Math.min(n, w / 2, h / 2), 0, 0];   // „999px” to pełne zaokrąglenie, a nie elipsa
  const p = Math.min(50, n) / 100, m = Math.min(w, h); return [m * p, (w - m) * p, (h - m) * p];
}
function svgxBox(r, cs, base, grad, over = SVGX_OVER0) {
  const x = r.left - base.x, y = r.top - base.y, w = r.width, h = r.height, [rad, ex, ey] = svgxRad(cs, w, h);
  const sides = ['Top', 'Right', 'Bottom', 'Left'].map(s => {
    const wd = parseFloat(cs['border' + s + 'Width']) || 0, st = cs['border' + s + 'Style'];
    return wd && st !== 'none' && st !== 'hidden' ? { s, wd, st, col: cs['border' + s + 'Color'] } : null;
  });
  if (sides.some(b => b && !['solid', 'dashed', 'dotted'].includes(b.st))) return null;
  const same = sides.every(b => b && b.wd === sides[0].wd && b.st === sides[0].st && b.col === sides[0].col), any = sides.some(Boolean);
  const sh = svgxShadows(cs, x, y, w, h, rad); if (sh === null) return null;
  const bg = grad ? [grad.fill, grad.a] : svgxColor(cs.backgroundColor), fill = grad ? ` fill="${grad.fill}"` : svgxFill(cs.backgroundColor, 'fill');
  // CSS nie rysuje cienia pod elementem; w SVG prześwitywałby przez przezroczyste tło, więc taki przypadek zostaje w foreignObject
  if (sh && (!bg || bg[1] < 1)) return null;
  const dash = (b, wd) => b.st === 'dashed' ? ` stroke-dasharray="${wd * 3} ${wd * 2}"` : b.st === 'dotted' ? ` stroke-dasharray="0 ${wd * 2}" stroke-linecap="round"` : '';
  let out = sh;
  if (same) {
    const b = sides[0], hf = b.wd / 2;
    out += `<rect x="${svgxNum(x + hf)}" y="${svgxNum(y + hf)}" width="${svgxNum(Math.max(0, w - b.wd))}" height="${svgxNum(Math.max(0, h - b.wd))}"` + (rad ? ` rx="${svgxNum(Math.max(0, rad - hf))}"` : '') +
      (bg ? fill : ' fill="none"') + svgxFill(b.col, 'stroke') + ` stroke-width="${b.wd}"` + dash(b, b.wd) + '/>';
  } else {
    if (bg) out += `<rect x="${svgxNum(x)}" y="${svgxNum(y)}" width="${svgxNum(w + over.x)}" height="${svgxNum(h + over.y)}"` + (rad ? ` rx="${svgxNum(rad)}"` : '') + fill + '/>';
    // każdy bok osobną linią (np. dolna kreska komórki tabeli, lewy pasek ostrzeżenia)
    if (rad && any && sides.every(b => !b || b.st === 'solid')) out += svgxSides(sides, x, y, w, h, rad);
    else sides.forEach(b => {
      if (!b) return; const hf = b.wd / 2, full = (svgxColor(b.col) || [0, 0])[1] === 1 ? 1 : 0;
      const [x1, y1, x2, y2] = b.s === 'Top' ? [x, y + hf, x + w, y + hf] : b.s === 'Bottom' ? [x, y + h - hf, x + w + over.lx * full, y + h - hf] : b.s === 'Left' ? [x + hf, y, x + hf, y + h] : [x + w - hf, y, x + w - hf, y + h + over.ly * full];
      out += `<line x1="${svgxNum(x1)}" y1="${svgxNum(y1)}" x2="${svgxNum(x2)}" y2="${svgxNum(y2)}"` + svgxFill(b.col, 'stroke') + ` stroke-width="${b.wd}"` + dash(b, b.wd) + '/>';
    });
  }
  if (!any || same) { const bw = any ? sides[0].wd : 0; out += svgxRings(cs, x + bw, y + bw, w - bw * 2, h - bw * 2, Math.max(0, rad - bw)); }
  if (ex || ey) out = out.replace(/ rx="([\d.]+)"/g, (_, v) => ` rx="${svgxNum(+v + ex)}" ry="${svgxNum(+v + ey)}"`);
  // gradient ramki i poświaty (border-image) – te same kształty co w przeglądarce, wstawione jako zwykłe ścieżki
  const fr = cs.borderImageSource && cs.borderImageSource !== 'none' ? svgxEl && fxFrame(svgxEl) : null;
  if (fr) { svgxDefs.push(fr.defs); return `${out}<g transform="translate(${svgxNum(x)} ${svgxNum(y)})">${fr.body}</g>`; }
  return out;
}
// znacznik pozycji listy: przeglądarka rysuje go poza DOM-em, w odstępach liczonych od wysokości pisma; null = nieznany rodzaj
function svgxMarker(li, cs, base) {
  const type = cs.listStyleType; if (type === 'none' || cs.display !== 'list-item') return '';
  const rg = document.createRange(); rg.selectNodeContents(li); const t = rg.getClientRects()[0]; if (!t) return '';
  const cv = document.createElement('canvas').getContext('2d'); cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const asc = cv.measureText('x').fontBoundingBoxAscent, off = Math.floor(asc * 2 / 3), s = Math.floor((off + 1) / 2), x = li.getBoundingClientRect().left - base.x + parseFloat(cs.paddingLeft) - off - 8, y = t.top - base.y + Math.floor(3 * (asc - off) / 2);
  if (type === 'disc') return `<circle cx="${svgxNum(x + s / 2)}" cy="${svgxNum(y + s / 2)}" r="${svgxNum(s / 2)}"${svgxFill(cs.color, 'fill')}/>`;
  if (type === 'circle') return `<circle cx="${svgxNum(x + s / 2)}" cy="${svgxNum(y + s / 2)}" r="${svgxNum(s / 2 - .5)}" fill="none"${svgxFill(cs.color, 'stroke')}/>`;
  if (type === 'square') return `<rect x="${svgxNum(x)}" y="${svgxNum(y)}" width="${s}" height="${s}"${svgxFill(cs.color, 'fill')}/>`;
  if (type === 'decimal') return svgxText(([...li.parentNode.children].indexOf(li) + (li.parentNode.start || 1)) + '.', li.getBoundingClientRect().left - base.x + parseFloat(cs.paddingLeft) - cv.measureText(' ').width, t.top + t.height / 2 - base.y, cs, 'end');
  if (/^".*"$/.test(type)) return svgxText(type.slice(1, -1).replace(/\s+$/, ''), li.getBoundingClientRect().left - base.x + parseFloat(cs.paddingLeft) - cv.measureText(type.slice(1, -1)).width, t.top + t.height / 2 - base.y, cs);
  return null;
}

// warstwy tła złożone z samych gradientów → lista napisów CSS; null = jest tam coś jeszcze (np. zdjęcie)
function svgxLayers(css) {
  const l = css.match(/(?:repeating-)?(?:linear|radial)-gradient\((?:[^()]|\([^()]*\))*\)/g) || [];
  return l.length && l.join(', ') === css.replace(/, none$/, '') ? l : null;   // „none” na końcu = pod liniami leży zwykły kolor
}
/* gradient w tle elementu lub komórki → { fill, a }. null = układ, którego jeden gradient SVG nie odda tak samo jak przeglądarka:
   CSS rozpina tło wewnątrz ramki i powtarza je pod nią, więc ramka musi je całkiem zakryć, a przejście w krycie liczy inaczej niż SVG */
function svgxBgGrad(css, cs, r, base) {
  const g = parseGradient(css), last = p => cs[p].split(', ').pop(); if (!g) return null;
  if (!/^auto/.test(last('backgroundSize')) || last('backgroundPosition') !== '0% 0%' || last('backgroundRepeat') !== 'repeat' || last('backgroundOrigin') !== 'padding-box' || last('backgroundClip') !== 'border-box') return null;
  const al = g.stops.map(s => (svgxColor(s.c) || [0, 0])[1]), a = al[0];
  if (al.some(v => v !== a) || (a < 1 && svgxColor(cs.backgroundColor))) return null;
  // ramka z gradientem ma w CSS kolor przezroczysty, a zakrywa tło osobny rysunek (fxFrame)
  const ring = cs.borderImageSource !== 'none' && svgxEl && !['dashed', 'dotted'].includes(svgxEl.borderStyle) && parseGradient(svgxEl.borderColor), ringOn = !!ring && !ring.stops.some(s => /^(transparent|(rgb|hsl)a|#.{4}$|#.{8}$)/i.test(s.c));
  const bw = ['Top', 'Right', 'Bottom', 'Left'].map(s => {
    const w = parseFloat(cs['border' + s + 'Width']) || 0, c = svgxColor(cs['border' + s + 'Color']);
    return w && !ringOn && (cs['border' + s + 'Style'] !== 'solid' || !c || c[1] < 1) ? NaN : w;
  });
  if (bw.some(isNaN)) return null;
  return { a, fill:svgxTextGrad(css, { left:r.left + bw[3], top:r.top + bw[0], width:r.width - bw[1] - bw[3], height:r.height - bw[0] - bw[2] }, base) };
}
/* linie tabeli w gradiencie: w przeglądarce to tło komórek, tutaj prostokąty z jednym wspólnym gradientem.
   count – ile warstw gradientu ma komórka: po odjęciu linii może zostać najwyżej jedna, jej własne tło */
let svgxLines = '';
function svgxCellLines(node, cs, r, base, count) {
  const g = svgxEl && svgxEl.type === 'table' && /^T[HD]$/.test(node.tagName) && cs.backgroundImage !== 'none' ? tblLineGrad(svgxEl) : null; if (!g) return null;
  const { right, down, onX, onY } = svgxCell(node), tb = node.closest('table'), bw = +svgxEl.borderWidth, x = r.left - base.x, y = r.top - base.y, out = [], more = /rgba|hsla|transparent/.test(cs.backgroundImage) ? 0 : SVGX_OVER;
  if (down.length) out.push([x, y + r.height - bw, r.width + (onX ? more : 0), bw]);
  if ((svgxEl.gridMode || 'all') === 'all' && right.length) out.push([x + r.width - bw, y, bw, r.height + (onY ? more : 0)]);
  if (count !== out.length && count !== out.length + 1) return null;
  if (!svgxLines) {
    const b = tb.parentNode.getBoundingClientRect(); svgxLines = 'tl' + (++svgxUid);
    svgxDefs.push(gradSvg(g, svgxLines, { box:{ x:b.left - base.x, y:b.top - base.y, w:b.width, h:b.height }, css:true }));
  }
  return { n:out.length, s:out.map(([a, b, w, h]) => `<rect x="${svgxNum(a)}" y="${svgxNum(b)}" width="${svgxNum(w)}" height="${svgxNum(h)}" fill="url(#${svgxLines})"/>`).join('') };
}
// treść większa niż element z „overflow:hidden” (np. za niska tabela) jest na ekranie ucięta na wewnętrznej krawędzi ramki – tu robi to clipPath, dodawany tylko wtedy, gdy coś naprawdę wystaje
function svgxClip(node, cs, r, base, s) {
  // to samo dotyczy tła wchodzącego w zaokrąglony róg (np. kolorowy pasek kafelka z liczbą) i zdjęcia (okładka filmu)
  const [br] = svgxRad(cs, r.width, r.height), k = br * .29, corner = () => k > 1 && [...node.children].some(c => {
    const q = c.getBoundingClientRect(), v = getComputedStyle(c); if (!q.width || !q.height || (c.tagName !== 'IMG' && v.backgroundImage === 'none' && !svgxColor(v.backgroundColor))) return false;
    return (q.left < r.left + k || q.right > r.right - k) && (q.top < r.top + k || q.bottom > r.bottom - k);
  });
  if (!s || (node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1 && !corner())) return s;
  const px = p => parseFloat(cs[p]) || 0, pad = node.tagName === 'INPUT' ? 1 : 0;   // jednowierszowe pole ucina tekst już przed marginesem wewnętrznym
  const [t, rt, b, l] = ['Top', 'Right', 'Bottom', 'Left'].map(k => px(`border${k}Width`) + pad * px('padding' + k)), rad = Math.max(0, br - Math.max(t, l)), id = 'cl' + (++svgxUid);
  svgxDefs.push(`<clipPath id="${id}"><rect x="${svgxNum(r.left - base.x + l)}" y="${svgxNum(r.top - base.y + t)}" width="${svgxNum(Math.max(0, r.width - l - rt))}" height="${svgxNum(Math.max(0, r.height - t - b))}"${rad ? ` rx="${svgxNum(rad)}"` : ''}/></clipPath>`);
  return `<g clip-path="url(#${id})">${s}</g>`;
}

/* pole zaznaczane w wybranym stanie; przezroczyste pole to przełącznik z widgets/basic.js */
function svgxTick(node, on, cs, r, base) {
  if (parseFloat(cs.opacity) !== 0) { const was = svgxForm; svgxForm = null; try { return svgxField({ type:node.type, checked:on }, 'INPUT', cs, r, base); } finally { svgxForm = was; } }
  const x = r.left - base.x, y = r.top - base.y, acc = safeColor(svgxEl.accent, '#2563eb'), h = r.height;
  return `<rect x="${svgxNum(x)}" y="${svgxNum(y)}" width="${svgxNum(r.width)}" height="${svgxNum(h)}" rx="${svgxNum(h / 2)}"${svgxFill(on ? acc : '#cbd5e1', 'fill')}/><circle cx="${svgxNum(on ? x + r.width - h / 2 : x + h / 2)}" cy="${svgxNum(y + h / 2)}" r="${svgxNum(h / 2 - 2)}" fill="#fff"/>`;
}

// pola formularzy: ramka z DOM-u + natywnie narysowana zawartość (tekst, znacznik, suwak); null = nieobsługiwany typ
function svgxField(node, tag, cs, r, base) {
  const x = r.left - base.x, y = r.top - base.y, w = r.width, h = r.height, cx = x + w / 2, cy = y + h / 2;
  const type = tag === 'INPUT' ? (node.type || 'text') : tag.toLowerCase(), form = svgxForm && svgxForm.on(svgxEl) ? svgxForm : null;
  if (form && (type === 'checkbox' || type === 'radio')) {   // formularz PDF: czytnik sam przełącza dwa gotowe rysunki, więc ze strony pole znika
    form.out.push({ el:svgxEl, kind:type === 'radio' ? 'radio' : 'check', on:node.checked, box:[x, y, w, h], label:node.parentNode.textContent.trim() || (node.closest('label') || node).textContent.trim(), svg:[false, true].map(on => svgxTick(node, on, cs, r, base)) });
    if (parseFloat(cs.opacity) === 0) node.nextElementSibling.style.display = 'none'; return '';
  }
  if (parseFloat(cs.opacity) === 0) return '';   // ukryty przełącznik (rysowany osobno przez span-y)
  const acc = cs.accentColor && cs.accentColor !== 'auto' ? cs.accentColor : 'rgb(0,117,255)', grey = '#767676';
  if (type === 'checkbox') {
    return `<rect x="${svgxNum(x + .5)}" y="${svgxNum(y + .5)}" width="${svgxNum(w - 1)}" height="${svgxNum(h - 1)}" rx="2"` + (node.checked ? svgxFill(acc, 'fill') + svgxFill(acc, 'stroke') : ' fill="#fff"' + ` stroke="${grey}"`) + '/>' +
      (node.checked ? `<path d="M${svgxNum(x + w * .22)} ${svgxNum(y + h * .52)}L${svgxNum(x + w * .42)} ${svgxNum(y + h * .72)}L${svgxNum(x + w * .78)} ${svgxNum(y + h * .3)}" fill="none" stroke="#fff" stroke-width="2"/>` : '');
  }
  if (type === 'radio') {
    return `<circle cx="${svgxNum(cx)}" cy="${svgxNum(cy)}" r="${svgxNum(w / 2 - .5)}" fill="#fff"` + (node.checked ? svgxFill(acc, 'stroke') : ` stroke="${grey}"`) + '/>' +
      (node.checked ? `<circle cx="${svgxNum(cx)}" cy="${svgxNum(cy)}" r="${svgxNum(w * .3)}"${svgxFill(acc, 'fill')}/>` : '');
  }
  if (type === 'range' && node.classList.contains('pbr-i')) {   // suwak zakresu: tor i pasek rysują osobne divy, tu tylko uchwyt
    const mn = parseFloat(node.min) || 0, mx = node.max === '' ? 100 : parseFloat(node.max), v = Math.min(1, Math.max(0, ((parseFloat(node.value) || 0) - mn) / ((mx - mn) || 1)));
    return `<circle cx="${svgxNum(x + 8 + (w - 16) * v)}" cy="${svgxNum(y + 10)}" r="7" fill="${svgxEsc(cs.getPropertyValue('--pbr').trim() || acc)}" stroke="#fff" stroke-width="2"/>`;
  }
  if (type === 'range') {
    const mn = parseFloat(node.min) || 0, mx = node.max === '' ? 100 : parseFloat(node.max), v = Math.min(1, Math.max(0, ((parseFloat(node.value) || 0) - mn) / ((mx - mn) || 1)));
    const tr = Math.min(8, h / 2), px = x + tr + Math.max(0, w - 2 * tr) * v, th = Math.min(8, h);   // tor i uchwyt jak w przeglądarce
    return `<rect x="${svgxNum(x + .5)}" y="${svgxNum(cy - th / 2 + .5)}" width="${svgxNum(Math.max(0, w - 1))}" height="${svgxNum(th - 1)}" rx="${svgxNum(th / 2 - .5)}" fill="#efefef" stroke="#b2b2b2"/>` + (v > 0 ? `<rect x="${svgxNum(x)}" y="${svgxNum(cy - th / 2)}" width="${svgxNum(px - x)}" height="${svgxNum(th)}" rx="${svgxNum(th / 2)}"${svgxFill(acc, 'fill')}/>` : '') +
      `<circle cx="${svgxNum(px)}" cy="${svgxNum(cy)}" r="${svgxNum(tr)}"${svgxFill(acc, 'fill')}/>`;
  }
  if (!['text', 'password', 'search', 'email', 'tel', 'url', 'number', 'date', 'time', 'datetime-local', 'color', 'select', 'textarea'].includes(type)) return null;
  const box = svgxBox(r, cs, base); if (box === null) return null;
  const bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0;
  const pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0, pt = parseFloat(cs.paddingTop) || 0;
  if (type === 'color') return box + `<rect x="${svgxNum(x + bl + pl)}" y="${svgxNum(y + bt + pt)}" width="${svgxNum(Math.max(0, w - bl - br - pl - pr))}" height="${svgxNum(Math.max(0, h - 2 * (bt + pt)))}" rx="2" fill="${svgxEsc(node.value)}"/>`;
  let txt, dim = false;
  if (type === 'select') txt = node.selectedOptions[0] ? node.selectedOptions[0].text : '';
  else {
    txt = node.value || '';
    if (type === 'password') txt = '•'.repeat(txt.length);
    else if (type === 'date' && node.valueAsDate) txt = node.valueAsDate.toLocaleDateString(undefined, { timeZone: 'UTC' });   // język przeglądarki, tak jak wyświetla to samo pole
    if (!txt) { txt = node.placeholder || (type === 'time' ? '--:--' : ''); dim = true; }
  }
  const al = cs.textAlign, anchor = al === 'center' ? 'middle' : al === 'right' || al === 'end' ? 'end' : '', avail = Math.max(0, w - bl - br - pl - pr);
  const tx = anchor === 'middle' ? cx : anchor === 'end' ? x + w - br - pr : x + bl + pl + (type === 'select' ? 4 : 0), col = dim ? '#757575' : cs.color;
  let out = box;
  if (type === 'textarea') {
    // łamanie słów wg zmierzonej szerokości, tak jak w polu
    const cv = document.createElement('canvas').getContext('2d'); cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2, rows = [];
    txt.split('\n').forEach(par => { let cur = ''; par.split(' ').forEach(wd => { const t = cur ? cur + ' ' + wd : wd; if (cur && cv.measureText(t).width > avail) { rows.push(cur); cur = wd; } else cur = t; }); rows.push(cur); });
    rows.forEach((s, i) => { out += svgxText(s, tx, y + bt + pt + lh * (i + .5), cs, anchor, col); });
  } else out += svgxText(txt, tx, cy, cs, anchor, col);
  if (form) {   // formularz PDF: wartość przechodzi do pola, na stronie zostaje ramka, ikona i strzałka
    const line = type !== 'textarea', L = Math.max(0, pl - PF_PAD), R = type === 'select' ? 0 : Math.max(0, pr - PF_PAD) + (/^(date|time)/.test(type) ? 18 : 0), T = line ? 0 : Math.max(0, pt - PF_PAD);
    form.out.push({ el:svgxEl, kind:type === 'textarea' ? 'area' : type === 'password' ? 'secret' : ['date', 'time', 'select'].includes(type) ? type : 'text', value:dim ? '' : txt, hint:node.placeholder || '', opts:type === 'select' ? [...node.options].map(o => o.text) : null, svg:dim ? '' : out.slice(box.length),
      box:[x + bl + L, y + bt + T, Math.max(1, w - bl - br - L - R), Math.max(1, h - 2 * bt - T)], align:{ middle:1, end:2 }[anchor] || 0, cs:{ size:parseFloat(cs.fontSize), family:cs.fontFamily, weight:+cs.fontWeight || 400, italic:cs.fontStyle !== 'normal', color:cs.color } });
    out = box;
  }
  if (type === 'date' || type === 'time' || type === 'datetime-local') {
    // ikona kalendarza / zegara, którą przeglądarka rysuje sama po prawej stronie pola (poza DOM-em)
    const ix = x + w - br - pr - 8, st = `${svgxFill(cs.color, 'stroke')} fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
    out += type === 'time'
      ? `<g transform="translate(${svgxNum(ix)} ${svgxNum(cy)}) scale(.72)" ${st}><circle r="6.5"/><path d="M0 -3.5V0H3"/></g>`
      : `<g transform="translate(${svgxNum(ix)} ${svgxNum(cy)}) scale(.72)" ${st}><rect x="-6.5" y="-5.5" width="13" height="12" rx="1.5"/><path d="M-6.5 -1.5H6.5M-3 -7.5V-4M3 -7.5V-4"/></g>`;
  }
  if (type === 'select') out += `<path d="M${svgxNum(x + w - 14)} ${svgxNum(cy - 2)}L${svgxNum(x + w - 10)} ${svgxNum(cy + 2)}L${svgxNum(x + w - 6)} ${svgxNum(cy - 2)}" fill="none"${svgxFill(cs.color, 'stroke')} stroke-width="1.5"/>`;
  return box + svgxClip(node, cs, r, base, out.slice(box.length));   // długi tekst w polu też jest ucięty
}

// gradient CSS (litery, tło) → definicja w układzie współrzędnych panelu (rozpięta na prostokącie elementu); zwraca „url(#id)” albo null
function svgxTextGrad(css, r, base) {
  const g = parseGradient(css); if (!g) return null;
  const id = 'tg' + (++svgxUid), stop = (c, p) => { const k = svgxColor(c); return k ? `<stop offset="${p}%" stop-color="${k[0]}"${k[1] < 1 ? ` stop-opacity="${svgxNum(k[1])}"` : ''}/>` : `<stop offset="${p}%" stop-color="#000" stop-opacity="0"/>`; };
  svgxDefs.push(gradSvg(g, id, { box:{ x:r.left - base.x, y:r.top - base.y, w:r.width, h:r.height }, css:true, stop }));
  return `url(#${id})`;
}

// wiersze węzła tekstowego: znaki grupowane po pionowej pozycji
function svgxLinesOf(node) {
  const txt = node.nodeValue, rg = document.createRange(), lines = [];
  for (let i = 0; i < txt.length; i++) {
    rg.setStart(node, i); rg.setEnd(node, i + 1);
    const r = rg.getClientRects()[0]; if (!r || (!r.width && txt[i] !== ' ')) continue;
    const mid = r.top + r.height / 2, L = lines.find(l => Math.abs(l.mid - mid) < r.height / 3);
    if (L) { L.s += txt[i]; L.left = Math.min(L.left, r.left); L.right = Math.max(L.right, r.right); } else lines.push({ mid, left: r.left, right: r.right, s: txt[i], h: r.height });
  }
  return lines;
}
// zamienia poddrzewo DOM (już wstawione do dokumentu) na SVG; zwraca null, gdy coś jest nieobsługiwane
function svgxWalk(node, base, grad) {
  if (node.nodeType === 3) {
    const txt = node.nodeValue; if (!txt.trim()) return '';
    const cs = getComputedStyle(node.parentNode);
    if (cs.writingMode !== 'horizontal-tb') return null;
    const tt = cs.textTransform, big = tt === 'uppercase' ? s => s.toLocaleUpperCase() : tt === 'lowercase' ? s => s.toLocaleLowerCase() : tt === 'none' ? s => s : null; if (!big) return null;
    return svgxLinesOf(node).map(L => svgxText(big(L.s).replace(/\s+$/, ''), L.left - base.x, L.mid - base.y, cs, '', '', grad)).join('');   // każdy wiersz to osobny <text>
  }
  if (node.nodeType !== 1) return '';
  const tag = node.tagName.toUpperCase(), cs = getComputedStyle(node);
  if (cs.display === 'none' || cs.visibility === 'hidden') return '';
  const r = node.getBoundingClientRect(), x = svgxNum(r.left - base.x), y = svgxNum(r.top - base.y);
  if (tag === 'svg' || node instanceof SVGSVGElement) {
    // Zagnieżdżone <svg> zamieniamy na <g transform>: Inkscape i Illustrator liczą dla niego ramkę zaznaczenia z obszaru
    // widoku, a nie z narysowanych kształtów (ramka „odsunięta” od obiektu). Grupa ma ramkę dokładnie wokół zawartości.
    const w = r.width, h = r.height, vb = (node.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number), par = node.getAttribute('preserveAspectRatio') || '';
    let sx = 1, sy = 1, tx = r.left - base.x, ty = r.top - base.y;
    if (vb.length === 4 && vb[2] > 0 && vb[3] > 0) {
      if (/none/.test(par)) { sx = w / vb[2]; sy = h / vb[3]; }
      else { sx = sy = (/slice/.test(par) ? Math.max : Math.min)(w / vb[2], h / vb[3]); tx += (w - vb[2] * sx) * (/xMin/.test(par) ? 0 : /xMax/.test(par) ? 1 : .5); ty += (h - vb[3] * sy) * (/YMin/.test(par) ? 0 : /YMax/.test(par) ? 1 : .5); }
      tx -= vb[0] * sx; ty -= vb[1] * sy;
    }
    const ser = new XMLSerializer(), col = cs.color;
    let inner = [...node.childNodes].filter(n => n.nodeType === 1).map(n => ser.serializeToString(n).replace(/ xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, '')).join('');
    inner = inner.replace(/currentColor/g, col);   // kolor „bieżący” bierzemy z komputowanego stylu, nie z dziedziczenia (edytory różnie je czytają)
    // cechy prezentacyjne ustawione na samym <svg> (np. fill, stroke) dziedziczą dzieci – przenosimy je na grupę
    const inh = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-rule'].filter(a => node.hasAttribute(a)).map(a => ` ${a}="${svgxEsc(node.getAttribute(a).replace(/currentColor/g, col))}"`).join('');
    const op = parseFloat(cs.opacity), font = /<text/.test(inner) ? ` font-family="${svgxEsc(cs.fontFamily)}" font-size="${cs.fontSize}" font-weight="${cs.fontWeight}" font-style="${cs.fontStyle}"` : '';   // napisy w rysunku dziedziczą krój elementu
    return `<g transform="translate(${svgxNum(tx)} ${svgxNum(ty)})${sx === 1 && sy === 1 ? '' : ` scale(${+sx.toFixed(4)} ${+sy.toFixed(4)})`}"${inh}${font}${op < 1 ? ` opacity="${svgxNum(op)}"` : ''}>${inner}</g>`;
  }
  if (tag === 'IMG') {
    const src = node.getAttribute('src') || ''; if (!src) return null;
    const fit = cs.objectFit, par = fit === 'cover' ? 'xMidYMid slice' : fit === 'contain' || fit === 'scale-down' ? 'xMidYMid meet' : 'none';
    const bw = parseFloat(cs.borderTopWidth) || 0, box = svgxBox(r, cs, base); if (box === null) return null;   // ramka leży wokół zdjęcia, które zajmuje jej środek
    const at = `x="${svgxNum(r.left - base.x + bw)}" y="${svgxNum(r.top - base.y + bw)}" width="${svgxNum(Math.max(0, r.width - 2 * bw))}" height="${svgxNum(Math.max(0, r.height - 2 * bw))}"`, [rd, ex, ey] = svgxRad(cs, r.width, r.height); let clip = '';
    if (rd > bw) { const id = 'im' + (++svgxUid); svgxDefs.push(`<clipPath id="${id}"><rect ${at} rx="${svgxNum(rd - bw + ex)}" ry="${svgxNum(rd - bw + ey)}"/></clipPath>`); clip = ` clip-path="url(#${id})"`; }   // zaokrąglone zdjęcie
    return `${box}<image ${at} href="${svgxEsc(src)}" preserveAspectRatio="${par}"${clip}/>`;
  }
  if (tag === 'COLGROUP' || tag === 'COL' || tag === 'STYLE') return '';
  const fieldTag = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if (!fieldTag && !SVGX_TAGS.has(tag)) return null;
  // gradient liter (tło przycięte do tekstu): rysujemy go jako wypełnienie gradientowe <text>
  let tg = null;
  if (cs.backgroundImage !== 'none' && (cs.backgroundClip === 'text' || cs.webkitBackgroundClip === 'text')) { tg = svgxTextGrad(cs.backgroundImage, r, base); if (!tg) return null; }
  const ly = cs.backgroundImage === 'none' || tg ? [] : svgxLayers(cs.backgroundImage); if (!ly || (ly.length && fieldTag)) return null;
  const lines = ly.length ? svgxCellLines(node, cs, r, base, ly.length) : null, own = ly.length - (lines ? lines.n : 0);   // linie leżą na wierzchu, własny gradient komórki jest ostatnią warstwą
  const bgg = own === 1 ? svgxBgGrad(ly[ly.length - 1], cs, r, base) : null;
  if ((own && !bgg) || cs.transform !== 'none' || cs.clipPath !== 'none' || cs.mixBlendMode !== 'normal' || cs.textShadow !== 'none' || cs.maskImage !== 'none' || cs.animationName !== 'none') return null;   // efekty, których SVG nie odda wiernie – zostaje foreignObject
  let out = '';
  if (cs.backdropFilter !== 'none') svgxApprox = true;   // rozmycie tła (szkło) nie ma odpowiednika w SVG – rysujemy samo półprzezroczyste tło
  const fl = cs.filter !== 'none' ? svgxFilter(cs.filter, x, y, r.width, r.height) : '';   // blur() i drop-shadow() mają natywny odpowiednik; inne funkcje filtra zostają w foreignObject
  if (fl === null) return null;
  const wrap = s => { const o = parseFloat(cs.opacity); if (fl) s = `<g filter="${fl}">${s}</g>`; return o >= 0 && o < 1 ? `<g opacity="${svgxNum(o)}">${s}</g>` : s; };
  if (fieldTag) { out = svgxField(node, tag, cs, r, base); if (out === null) return null; return wrap(out); }
  const box = svgxBox(r, cs, base, bgg, tag === 'TD' || tag === 'TH' ? svgxOver(node) : undefined); if (box === null) return null;
  out += box + (lines ? lines.s : '');
  let kids = tag === 'LI' ? svgxMarker(node, cs, base) : ''; if (kids === null) return null;
  for (const ch of node.childNodes) { const s = svgxWalk(ch, base, tg || grad); if (s === null) return null; kids += s; }
  out += /hidden|clip/.test(cs.overflowX + cs.overflowY) ? svgxClip(node, cs, r, base, kids) : kids;
  return wrap(out);
}
const svgxNum4 = n => Math.round(n * 10000) / 10000;
// macierz 4×5 (20 liczb) dla funkcji filtra CSS; null, gdy funkcja nie jest obsługiwana
function svgxColorMatrix(fn, arg) {
  const v = parseFloat(arg), pct = /%\s*$/.test(arg), a = isNaN(v) ? NaN : pct ? v / 100 : v;
  const cl = x => Math.min(1, Math.max(0, x));
  if (fn === 'brightness' && a >= 0) return [a, 0, 0, 0, 0, 0, a, 0, 0, 0, 0, 0, a, 0, 0, 0, 0, 0, 1, 0];
  if (fn === 'contrast' && a >= 0) { const o = .5 - .5 * a; return [a, 0, 0, 0, o, 0, a, 0, 0, o, 0, 0, a, 0, o, 0, 0, 0, 1, 0]; }
  if (fn === 'saturate' && a >= 0) return [.213 + .787 * a, .715 - .715 * a, .072 - .072 * a, 0, 0, .213 - .213 * a, .715 + .285 * a, .072 - .072 * a, 0, 0, .213 - .213 * a, .715 - .715 * a, .072 + .928 * a, 0, 0, 0, 0, 0, 1, 0];
  if (fn === 'hue-rotate' && !isNaN(v)) {
    const t = (/turn/.test(arg) ? v * 360 : /rad/.test(arg) ? v * 180 / Math.PI : v) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    return [.213 + c * .787 - s * .213, .715 - c * .715 - s * .715, .072 - c * .072 + s * .928, 0, 0, .213 - c * .213 + s * .143, .715 + c * .285 + s * .140, .072 - c * .072 - s * .283, 0, 0, .213 - c * .213 - s * .787, .715 - c * .715 + s * .715, .072 + c * .928 + s * .072, 0, 0, 0, 0, 0, 1, 0];
  }
  if (fn === 'grayscale' && a >= 0) { const g = 1 - cl(a); return [.2126 + .7874 * g, .7152 - .7152 * g, .0722 - .0722 * g, 0, 0, .2126 - .2126 * g, .7152 + .2848 * g, .0722 - .0722 * g, 0, 0, .2126 - .2126 * g, .7152 - .7152 * g, .0722 + .9278 * g, 0, 0, 0, 0, 0, 1, 0]; }
  if (fn === 'sepia' && a >= 0) { const g = 1 - cl(a); return [.393 + .607 * g, .769 - .769 * g, .189 - .189 * g, 0, 0, .349 - .349 * g, .686 + .314 * g, .168 - .168 * g, 0, 0, .272 - .272 * g, .534 - .534 * g, .131 + .869 * g, 0, 0, 0, 0, 0, 1, 0]; }
  if (fn === 'invert' && a >= 0) { const k = cl(a), d = 1 - 2 * k; return [d, 0, 0, 0, k, 0, d, 0, 0, k, 0, 0, d, 0, k, 0, 0, 0, 1, 0]; }
  return null;
}
// filtr CSS złożony z blur() i drop-shadow() (kolejno, jak w CSS) → jeden <filter> w defs; zwraca url(#id) albo null, gdy jest inna funkcja
function svgxFilter(css, x = 0, y = 0, w = 0, h = 0) {
  const fns = [...String(css).matchAll(/([a-z-]+)\(((?:[^()]|\([^)]*\))*)\)/g)];
  if (!fns.length || fns.map(m => m[0]).join(' ') !== String(css).trim()) return null;
  const id = 'f' + (++svgxUid); let prev = 'SourceGraphic', p = '', n = 0, pad = w + h;   // zapas na to, co wystaje z elementu (ogonek dymka, wygięta linia) i na rozmycie
  for (const m of fns) {
    const r = 'r' + (++n);
    if (m[1] === 'blur') {
      const b = parseFloat(m[2]); if (!(b >= 0)) return null;
      pad += 3 * b; p += `<feGaussianBlur in="${prev}" stdDeviation="${svgxNum(b)}" result="${r}"/>`;
    } else if (m[1] === 'drop-shadow') {
      const c = m[2].match(/rgba?\([^)]*\)/), px = m[2].replace(/rgba?\([^)]*\)/, '').match(/-?[\d.]+(?=px)/g), col = c && svgxColor(c[0]);
      if (!col || !px || px.length < 2) return null;
      pad += 3 * (parseFloat(px[2]) || 0) + Math.max(Math.abs(parseFloat(px[0])), Math.abs(parseFloat(px[1])));   // liczba w drop-shadow() to od razu odchylenie rozmycia (w box-shadow – jego dwukrotność)
      p += `<feColorMatrix in="${prev}" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="${r}a"/><feGaussianBlur in="${r}a" stdDeviation="${svgxNum(parseFloat(px[2]) || 0)}"/><feOffset dx="${svgxNum(parseFloat(px[0]))}" dy="${svgxNum(parseFloat(px[1]))}" result="${r}o"/><feFlood flood-color="${col[0]}" flood-opacity="${svgxNum(col[1])}"/><feComposite in2="${r}o" operator="in"/><feMerge result="${r}"><feMergeNode/><feMergeNode in="${prev}"/></feMerge>`;
    } else {   // korekcja kolorów: macierze z definicji filtrów CSS (Filter Effects Level 1)
      const M = svgxColorMatrix(m[1], m[2]); if (!M) return null;
      p += `<feColorMatrix in="${prev}" type="matrix" values="${M.map(svgxNum4).join(' ')}" result="${r}"/>`;
    }
    prev = r;
  }
  svgxDefs.push(`<filter id="${id}" filterUnits="userSpaceOnUse" x="${svgxNum(x - pad)}" y="${svgxNum(y - pad)}" width="${svgxNum(w + 2 * pad)}" height="${svgxNum(h + 2 * pad)}" color-interpolation-filters="sRGB">${p}</filter>`);
  return `url(#${id})`;
}

/* Druk do PDF: zapis, który tak samo pokazują różne czytniki. Tekst z tłem przyciętym do liter bywa rysowany jako pełny pasek (czytnik wbudowany w Windows),
   a rozmyty box-shadow traci przezroczystość i robi się czarny (PDF.js). Dlatego litery zamieniamy na <text>, a cień na rozmyty kształt SVG pod elementem. */
function pdfSafe(html, e) {
  if (!/background-clip:text|box-shadow:/.test(html)) return html;
  const host = document.createElement('div'), sr = host.attachShadow({ mode:'open' }), box = document.createElement('div');   // shadow root: style programu nie zmieniają pomiaru
  host.style.cssText = 'all:initial;position:fixed;left:-99999px;top:0;pointer-events:none';
  box.style.cssText = `position:relative;width:${panel.width}px;height:${panel.height}px;font-family:'Segoe UI',Arial,sans-serif`;
  sr.append(box); document.body.appendChild(host);
  const keep = svgxDefs; let under = '';
  const wrap = (body, w, h, css) => `<svg aria-hidden="true" width="${w}" height="${h}" style="position:absolute;${css}overflow:visible;pointer-events:none"><defs>${svgxDefs.join('')}</defs>${body}</svg>`;
  try {
    box.innerHTML = html; const root = box.firstElementChild, tf = root.style.transform; root.style.transform = 'none';   // pomiar bez obrotu
    const r0 = root.getBoundingClientRect(), base = { x:r0.left + root.clientLeft, y:r0.top + root.clientTop }, cs = getComputedStyle(root);
    svgxDefs = []; let text = '';
    box.querySelectorAll('span').forEach(sp => {
      const sc = getComputedStyle(sp); if (sc.backgroundClip !== 'text' && sc.webkitBackgroundClip !== 'text') return;
      // tło zawiniętego tekstu biegnie przez kolejne wiersze jak po jednej linii, więc każdy wiersz ma swój wycinek gradientu
      const rs = [...sp.getClientRects()], total = rs.reduce((s, r) => s + r.width, 0); let done = 0;
      const fills = rs.map(r => { const f = svgxTextGrad(sc.backgroundImage, { left:r.left - done, top:r.top, width:total, height:r.height }, base); done += r.width; return f; });
      if (!rs.length || fills.some(f => !f)) return;
      const tw = document.createTreeWalker(sp, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) svgxLinesOf(n).forEach(L => {
        const i = rs.findIndex(r => L.mid >= r.top && L.mid <= r.bottom);
        text += svgxText(L.s.replace(/\s+$/, ''), L.left - base.x, L.mid - base.y, getComputedStyle(n.parentNode), '', '', fills[Math.max(0, i)]);
      });
      sp.style.backgroundImage = 'none';
    });
    if (text) root.insertAdjacentHTML('beforeend', wrap(text, 1, 1, 'left:0;top:0;'));
    // cień wewnętrzny: rozmyta ramka wokół elementu przycięta do jego środka, nad tłem, a pod treścią (pole i obraz nie mają wnętrza, więc zostają przy CSS)
    const parts = cs.boxShadow.split(/,\s*(?=rgba?\()/), ins = parts.filter(p => /inset/.test(p)), outer = parts.filter(p => !/inset/.test(p)).join(', ') || 'none';
    if (ins.some(p => /px [1-9][\d.]*px -?[\d.]+px inset/.test(p)) && !/^(INPUT|TEXTAREA|SELECT|IMG|TABLE)$/.test(root.tagName)) {
      svgxDefs = []; const w = root.clientWidth, h = root.clientHeight, bw = parseFloat(cs.borderLeftWidth) || 0, rad = Math.max(0, Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r0.width / 2, r0.height / 2) - bw), id = 'si' + (++svgxUid);
      svgxDefs.push(`<clipPath id="${id}"><rect width="${w}" height="${h}" rx="${svgxNum(rad)}"/></clipPath>`);
      const body = ins.reverse().map((p, i) => {
        const col = /rgba?\([^)]*\)/.exec(p)[0], [dx, dy, b] = p.replace(col, '').trim().split(/\s+/).map(parseFloat), m = 2 * b + Math.abs(dx) + Math.abs(dy) + 10, area = `x="${-m}" y="${-m}" width="${w + 2 * m}" height="${h + 2 * m}"`;
        if (b) svgxDefs.push(`<filter id="${id}b${i}" filterUnits="userSpaceOnUse" ${area}><feGaussianBlur stdDeviation="${svgxNum(b / 2)}"/></filter>`);
        return `<path fill-rule="evenodd" transform="translate(${dx} ${dy})" d="M${-2 * m} ${-2 * m}H${w + 2 * m}V${h + 2 * m}H${-2 * m}Z${outlinePath({ type:'box', radius:rad }, w, h, 0)}"${svgxFill(col, 'fill')}${b ? ` filter="url(#${id}b${i})"` : ''}/>`;
      }).join('');
      root.insertAdjacentHTML('afterbegin', wrap(`<g clip-path="url(#${id})">${body}</g>`, w, h, 'left:0;top:0;z-index:-1;'));
      root.style.isolation = 'isolate'; root.style.boxShadow = outer;
    }
    // cień elementu z filtrem, maską, mieszaniem lub przechyleniem zostaje w CSS, bo te efekty obejmują go razem z elementem
    if (/px [1-9][\d.]*px -?[\d.]+px/.test(outer) && cs.filter === 'none' && cs.mixBlendMode === 'normal' && cs.maskImage === 'none' && !e.tiltX && !e.tiltY) {
      svgxDefs = []; const w = r0.width, h = r0.height, rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2), s = svgxShadows(cs, 0, 0, w, h, rad);
      if (s) {
        const id = 'sc' + (++svgxUid), m = 2000;
        svgxDefs.push(`<clipPath id="${id}"><path clip-rule="evenodd" d="M${-m} ${-m}H${w + m}V${h + m}H${-m}Z${outlinePath({ type:'box', radius:rad }, w, h, 0)}"/></clipPath>`);
        under = wrap(`<g clip-path="url(#${id})">${s}</g>`, w, h, `left:${e.x}px;top:${e.y}px;opacity:${cs.opacity};${tf ? `transform:${tf};` : ''}`);
        root.style.boxShadow = 'none';
      }
    }
    root.style.transform = tf;
    return under + box.innerHTML;
  } catch (err) { pbWarn('pdfSafe', err); return html; } finally { svgxDefs = keep; host.remove(); }
}

// buduje wektorowy SVG panelu; zwraca { svg, vec, total } (vec = ile elementów zamieniono na natywny SVG)
function panelSvgVector(list, bgOn, form = null) {   // form – zbiera pola formularza do PDF (pdf-form.js)
  const W = panel.width, H = panel.height, host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:-99999px;top:0;width:${W}px;height:${H}px;overflow:hidden;font-family:'Segoe UI',Arial,sans-serif;pointer-events:none;`;
  const out = document.createElement('div'); out.style.cssText = 'all:initial'; out.attachShadow({ mode:'open' }).append(host); document.body.appendChild(out);   // shadow root: style programu nie zmieniają pomiaru (element może nazywać się np. „area”)
  let body = '', vec = 0, cover = false;
  svgxDefs = []; svgxUid = 0; svgxApprox = false; svgxForm = form;
  try {
    list.forEach(e => {
      svgxEl = e; svgxLines = '';
      const nd = svgxDefs.length, nf = svgxForm ? svgxForm.out.length : 0;
      const html = () => controlHtml(e, { exp: true, snap: true, animT: null, pos: `position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;${e.rot ? `transform:rotate(${e.rot}deg);` : ''}` });
      let g = null, bm = '';
      // mieszanie z tłem działa tylko na grupie leżącej wprost w rysunku, więc przechodzi z elementu na nią
      const put = () => { host.innerHTML = html(); const r = host.firstElementChild; if (r && r.style.mixBlendMode) { bm = r.style.mixBlendMode; r.style.mixBlendMode = ''; } if (r && r.dataset.pbcover === '') { r.style.background = COVER_BG; r.style.backdropFilter = 'none'; cover = true; } return r; };   // rozmycie zależy od programu, który pokaże SVG, więc zasłona jest kryjąca
      const root = put();
      if (root && !e.tiltX && !e.tiltY) {   // perspektywy SVG nie ma
        // pomiar bez obrotu: obrót nakładamy później transformacją grupy
        root.style.transform = '';
        const rr = root.getBoundingClientRect(), s = svgxWalk(root, { x: rr.left - e.x, y: rr.top - e.y });
        if (s !== null) g = `<g id="${svgxEsc(e.id)}"` + (e.rot ? ` transform="rotate(${e.rot} ${svgxNum(e.x + e.w / 2)} ${svgxNum(e.y + e.h / 2)})"` : '') + `>${s}</g>`;
      }
      const add = s => { body += bm ? `<g style="mix-blend-mode:${bm}">${s}</g>` : s; };
      if (g) { add(g); vec++; return; }
      // zapas: ten element jako HTML w foreignObject (z obrotem, jak w zwykłym eksporcie); filtry zebrane po drodze są już zbędne
      svgxDefs.length = nd; if (svgxForm) svgxForm.out.length = nf;   // takie pole zostaje rysunkiem razem z wartością
      add(`<foreignObject x="0" y="0" width="${W}" height="${H}">${new XMLSerializer().serializeToString(put())}</foreignObject>`);
    });
  } finally { out.remove(); svgxForm = null; }
  const pg = bgOn && isGradient(panel.bgColor) ? svgxTextGrad(panel.bgColor, { left:0, top:0, width:W, height:H }, { x:0, y:0 }) : '';
  const bg = bgOn && (pg || svgxFill(safeColor(panel.bgColor, '#fff'), 'fill')) ? `<rect width="${W}" height="${H}"${pg ? ` fill="${pg}"` : svgxFill(safeColor(panel.bgColor, '#fff'), 'fill')}/>` : '';
  return { vec, cover, approx: svgxApprox, total: list.length, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="'Segoe UI',Arial,sans-serif">${fontSvg(list)}${svgxDefs.length ? `<defs>${svgxDefs.join('')}</defs>` : ''}${bg}${xmlSafe(body)}</svg>` };
}
