'use strict';
/* =====================================================================
   ZAPIS PDF BEZ OKNA DRUKOWANIA: wektorowy SVG panelu (svg-export.js) zamienia się na polecenia PDF, a plik od razu się pobiera.
   Kształty, gradienty, przycięcia i przezroczystość to wektory, tekst jest tekstem (pdf-fonts.js), a JPEG wchodzi bez ponownego zapisu.
   Czego PDF nie ma (rozmyte cienie, filtry, elementy zostające w foreignObject), wchodzi jako obraz tylko w swoim miejscu.
   Program rysuje w pikselach od lewego górnego rogu, a PDF w punktach od dolnego: zmienia to pierwsza macierz strony.
   ===================================================================== */
const PDF_DPI = 4, PDF_SOFT = 2, PDF_AREA = 16e6;   // gęstość obrazów: 4 = 384 DPI; rozmyte cienie wystarczą mniejsze
const pmMul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
const pmInv = m => { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; };
const pmPt = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], PM1 = [1, 0, 0, 1, 0, 0];
const pfN = v => { const s = (Math.round(v * 1000) / 1000).toString(); return /e/.test(s) ? '0' : s; }, pfM = m => m.map((v, i) => i < 4 ? (Math.round(v * 1e6) / 1e6).toFixed(6).replace(/\.?0+$/, '') : pfN(v)).join(' ');
const pfHex = s => '<FEFF' + [...Array(s.length).keys()].map(i => s.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase() + '>';

/* ścieżka SVG → odcinki bezwzględne M, L, C, Z */
function pdfPath(d) {
  const out = [], tok = String(d).match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || []; let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, last = '';
  const flags = []; if (/[aA]/.test(d)) {   // znaczniki łuku bywają sklejone z następną liczbą („a5 5 0 0110 10”)
    tok.length = 0; String(d).replace(/([a-zA-Z])([^a-zA-Z]*(?:[eE][-+]?\d+[^a-zA-Z]*)*)/g, (_, k, rest) => { tok.push(k); const re = /[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/y; let p = 0, n = 0; while (p < rest.length) { if (/[\s,]/.test(rest[p])) { p++; continue; } if (/a/i.test(k) && (n % 7 === 3 || n % 7 === 4)) { tok.push(rest[p++]); n++; continue; } re.lastIndex = p; const m = re.exec(rest); if (!m) break; tok.push(m[0]); p = re.lastIndex; n++; } });
  }
  const num = () => parseFloat(tok[i++]), cub = (a, b, e, f, g, h) => { out.push(['C', a, b, e, f, g, h]); px = e; py = f; x = g; y = h; };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) c = tok[i++]; else if (c === 'M') c = 'L'; else if (c === 'm') c = 'l'; else if (!c || /z/i.test(c)) break;
    const r = c === c.toLowerCase(), C = c.toUpperCase(), ox = r ? x : 0, oy = r ? y : 0;
    if (C === 'Z') { out.push(['Z']); x = sx; y = sy; }
    else if (C === 'M') { x = ox + num(); y = oy + num(); sx = x; sy = y; out.push(['M', x, y]); }
    else if (C === 'L') { x = ox + num(); y = oy + num(); out.push(['L', x, y]); }
    else if (C === 'H') { x = ox + num(); out.push(['L', x, y]); }
    else if (C === 'V') { y = oy + num(); out.push(['L', x, y]); }
    else if (C === 'C') cub(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num());
    else if (C === 'S') { const a = /[CS]/.test(last) ? 2 * x - px : x, b = /[CS]/.test(last) ? 2 * y - py : y; cub(a, b, ox + num(), oy + num(), ox + num(), oy + num()); }
    else if (C === 'Q' || C === 'T') {
      const a = C === 'Q' ? ox + num() : /[QT]/.test(last) ? 2 * x - px : x, b = C === 'Q' ? oy + num() : /[QT]/.test(last) ? 2 * y - py : y, e = ox + num(), f = oy + num(), X = x, Y = y;
      cub(X + (a - X) * 2 / 3, Y + (b - Y) * 2 / 3, e + (a - e) * 2 / 3, f + (b - f) * 2 / 3, e, f); px = a; py = b;
    } else if (C === 'A') {
      let rx = Math.abs(num()), ry = Math.abs(num()); const ph = num() * Math.PI / 180, big = +num(), sw = +num(), X = ox + num(), Y = oy + num(), co = Math.cos(ph), si = Math.sin(ph);
      if (!rx || !ry) out.push(['L', X, Y]);
      else if (X !== x || Y !== y) {
        const a = co * (x - X) / 2 + si * (y - Y) / 2, b = -si * (x - X) / 2 + co * (y - Y) / 2, l = a * a / rx / rx + b * b / ry / ry; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
        const q = (big === sw ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * b * b - ry * ry * a * a) / (rx * rx * b * b + ry * ry * a * a))), u = q * rx * b / ry, w = -q * ry * a / rx, cx = co * u - si * w + (x + X) / 2, cy = si * u + co * w + (y + Y) / 2;
        const t1 = Math.atan2((b - w) / ry, (a - u) / rx); let dt = Math.atan2((-b - w) / ry, (-a - u) / rx) - t1; if (sw && dt < 0) dt += 2 * Math.PI; if (!sw && dt > 0) dt -= 2 * Math.PI;
        const n = Math.ceil(Math.abs(dt) / (Math.PI / 2) - 1e-6), s = dt / n, k = 4 / 3 * Math.tan(s / 4), P = (p, z) => [cx + co * rx * p - si * ry * z, cy + si * rx * p + co * ry * z];
        for (let j = 0; j < n; j++) { const A = t1 + j * s, B = A + s; out.push(['C', ...P(Math.cos(A) - k * Math.sin(A), Math.sin(A) + k * Math.cos(A)), ...P(Math.cos(B) + k * Math.sin(B), Math.sin(B) - k * Math.cos(B)), ...P(Math.cos(B), Math.sin(B))]); }
      }
      x = X; y = Y;
    } else break;
    last = C;
  }
  return out;
}
const pdfD = (p, m) => p.map(s => { if (s[0] === 'Z') return 'h'; const a = []; for (let i = 1; i < s.length; i += 2) { const q = m ? pmPt(m, s[i], s[i + 1]) : [s[i], s[i + 1]]; a.push(pfN(q[0]), pfN(q[1])); } return a.join(' ') + (s[0] === 'M' ? ' m' : s[0] === 'L' ? ' l' : ' c'); }).join('\n');
const pdfBox = (p, m) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.forEach(s => { for (let i = 1; i < s.length; i += 2) { const [x, y] = m ? pmPt(m, s[i], s[i + 1]) : [s[i], s[i + 1]]; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } }); return a > c ? [0, 0, 0, 0] : [a, b, c, d]; };
/* kształt SVG → ścieżka; null = to nie kształt */
function pdfShape(el) {
  const L = k => el[k].baseVal.value, tag = el.localName, oval = (cx, cy, rx, ry) => pdfPath(`M${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}Z`);   // od prawej strony, bo stąd liczy się kreskowanie
  if (tag === 'path') return pdfPath(el.getAttribute('d') || '');
  if (tag === 'rect') {
    const x = L('x'), y = L('y'), w = L('width'), h = L('height'); if (!(w > 0 && h > 0)) return [];
    let rx = el.hasAttribute('rx') ? L('rx') : el.hasAttribute('ry') ? L('ry') : 0, ry = el.hasAttribute('ry') ? L('ry') : rx; rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);
    return pdfPath(rx > 0 && ry > 0 ? `M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z` : `M${x} ${y}H${x + w}V${y + h}H${x}Z`);
  }
  if (tag === 'circle') return L('r') > 0 ? oval(L('cx'), L('cy'), L('r'), L('r')) : [];
  if (tag === 'ellipse') return L('rx') > 0 && L('ry') > 0 ? oval(L('cx'), L('cy'), L('rx'), L('ry')) : [];
  if (tag === 'line') return [['M', L('x1'), L('y1')], ['L', L('x2'), L('y2')]];
  if (tag === 'polyline' || tag === 'polygon') { const n = (el.getAttribute('points') || '').match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi) || [], p = []; for (let i = 0; i + 1 < n.length; i += 2) p.push([i ? 'L' : 'M', +n[i], +n[i + 1]]); if (p.length && tag === 'polygon') p.push(['Z']); return p; }
  return null;
}
function pdfColor(c) {
  const m = /^rgba?\(([^)]+)\)$/.exec(c) || /^color\(srgb ([^)]+)\)$/.exec(c); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat), k = c[0] === 'c' ? 1 : 255;
  return { rgb:p.slice(0, 3).map(v => clamp(v / k, 0, 1)), a:p.length > 3 ? p[3] : 1 };
}
const pdfDeflate = async u8 => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
const pdfBytes = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };

/* plik PDF: obiekty z numerami, strumienie pakowane na końcu */
function pdfFile() {
  const objs = [], add = (dict, data, raw) => { objs.push({ dict, data, raw }); return objs.length; }, res = { Font:{}, XObject:{}, ExtGState:{}, Pattern:{}, Shading:{} };
  const R = add(''), memo = new Map(), name = (kind, id) => { const k = kind[0] + id; res[kind][k] = id; return '/' + k; };   // wspólne zasoby wszystkich stron: ta sama ikona czy krój jest w pliku raz
  const once = (key, make) => { if (!memo.has(key)) memo.set(key, make()); return memo.get(key); };
  return { add, objs, R, name, once, async bytes(rootId, infoId) {
    objs[R - 1].dict = '<<' + Object.entries(res).filter(([, v]) => Object.keys(v).length).map(([k, v]) => `/${k}<<${Object.entries(v).map(([n, id]) => `/${n} ${id} 0 R`).join('')}>>`).join('') + '>>';
    const parts = [], off = []; let len = 0; const put = u => { parts.push(u); len += u.length; }; put(pdfBytes('%PDF-1.7\n%\u00e2\u00e3\u00cf\u00d3\n'));
    const packed = await Promise.all(objs.map(async o => { if (o.data === undefined) return null; const u = typeof o.data === 'string' ? pdfBytes(o.data) : o.data; return o.raw ? u : pdfDeflate(u); }));
    objs.forEach((o, i) => { off.push(len); put(pdfBytes(`${i + 1} 0 obj\n`)); if (packed[i]) { put(pdfBytes(`${o.dict.slice(0, -2)}/Length ${packed[i].length}${o.raw ? '' : '/Filter/FlateDecode'}>>\nstream\n`)); put(packed[i]); put(pdfBytes('\nendstream')); } else put(pdfBytes(o.dict)); put(pdfBytes('\nendobj\n')); });
    const at = len; put(pdfBytes(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objs.length + 1}/Root ${rootId} 0 R/Info ${infoId} 0 R>>\nstartxref\n${at}\n%%EOF\n`)); return new Blob(parts, { type:'application/pdf' });
  } };
}
const PDF_SKIP = new Set(['defs', 'style', 'title', 'desc', 'metadata', 'clipPath', 'mask', 'filter', 'linearGradient', 'radialGradient', 'pattern', 'symbol', 'marker', 'script', 'animate', 'animateTransform', 'animateMotion', 'set']);
const PDF_BLEND = { multiply:'Multiply', screen:'Screen', overlay:'Overlay', darken:'Darken', lighten:'Lighten', 'color-dodge':'ColorDodge', 'color-burn':'ColorBurn', 'hard-light':'HardLight', 'soft-light':'SoftLight', difference:'Difference', exclusion:'Exclusion', hue:'Hue', saturation:'Saturation', color:'Color', luminosity:'Luminosity' };
const PDF_INHERIT = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray', 'stroke-dashoffset', 'color', 'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor'];
const PDF_SCRIPTS = /[\u0590-\u08ff\u0900-\u109f\u1780-\u17ff\ufb1d-\ufdff\ufe70-\ufeff]/;   // pisma, w których litery łączą się lub zmieniają kształt

function pdfWriter(file, book) {
  const stat = { raster:[], text:0 }, faceIds = new Map(), measure = document.createElement('canvas').getContext('2d');
  const stream = (ctm = PM1) => ({ out:[], ctm, stack:[] });
  const push = (g, s) => { g.out.push(s); }, save = g => { g.stack.push(g.ctm); push(g, 'q'); }, restore = g => { g.ctm = g.stack.pop(); push(g, 'Q'); };
  const cm = (g, m) => { if (m.every((v, i) => Math.abs(v - PM1[i]) < 1e-9)) return; g.ctm = pmMul(g.ctm, m); push(g, pfM(m) + ' cm'); };
  const gs = (g, dict) => push(g, file.name('ExtGState', file.once('gs' + dict, () => file.add(`<<${dict}>>`))) + ' gs');
  const alpha = (g, a, stroke) => { if (a < 1) gs(g, stroke ? `/CA ${pfN(a)}/ca ${pfN(a)}` : `/ca ${pfN(a)}`); };   // oba, bo PDF.js obrysowi liter daje krycie wypełnienia
  const form = (g, box, group) => file.add(`<</Type/XObject/Subtype/Form/BBox[${box.map(pfN).join(' ')}]/Resources ${file.R} 0 R${group || ''}>>`, g.out.join('\n'));
  const GROUP = '/Group<</S/Transparency/CS/DeviceRGB/I true>>';

  /* obraz z płótna: RGB i osobno przezroczystość; każdy wiersz zapisany jako różnica, co mocno zmniejsza plik */
  const rows = (w, h, n, at) => {
    const out = new Uint8Array((w * n + 1) * h); let prev = new Uint8Array(w * n), cur = new Uint8Array(w * n);
    for (let y = 0; y < h; y++) {
      let a = 0, b = 0; for (let i = 0; i < w * n; i++) { cur[i] = at(y, i); const s = (cur[i] - (i >= n ? cur[i - n] : 0)) & 255, u = (cur[i] - prev[i]) & 255; a += s < 128 ? s : 256 - s; b += u < 128 ? u : 256 - u; }
      const o = y * (w * n + 1); out[o] = a <= b ? 1 : 2; for (let i = 0; i < w * n; i++) out[o + 1 + i] = cur[i] - (a <= b ? (i >= n ? cur[i - n] : 0) : prev[i]); [prev, cur] = [cur, prev];
    }
    return out;
  };
  const canvasImage = c => {
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let clear = false; for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) { clear = true; break; }
    const dict = (n, cs) => `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/BitsPerComponent 8/ColorSpace/${cs}/DecodeParms<</Predictor 15/Colors ${n}/Columns ${w}>>`;
    const sm = clear ? file.add(dict(1, 'DeviceGray') + '>>', rows(w, h, 1, (y, i) => d[(y * w + i) * 4 + 3])) : 0;
    return file.add(`${dict(3, 'DeviceRGB')}${sm ? `/SMask ${sm} 0 R` : ''}>>`, rows(w, h, 3, (y, i) => d[(y * w + (i / 3 | 0)) * 4 + i % 3]));
  };
  /* wskazane zdjęcie: { id, w, h } albo { form, w, h } dla SVG; null = nie da się wczytać */
  const picture = href => file.once('img' + href, async () => {
    try {
      const m = /^data:([^;,]*)([^,]*),/.exec(href), bin = m && (/base64/.test(m[2]) ? atob(href.slice(m[0].length)) : unescape(href.slice(m[0].length)));
      if (m && /svg/.test(m[1])) return svgPicture(new TextDecoder().decode(pdfBytes(bin)));
      if (m && /jpe?g/.test(m[1])) { const j = jpeg(pdfBytes(bin)); if (j) return j; }
      const im = await loadImg(href), c = document.createElement('canvas'), k = Math.min(1, Math.sqrt(PDF_AREA * 2 / (im.naturalWidth * im.naturalHeight || 1))); c.width = Math.max(1, Math.round((im.naturalWidth || 300) * k)); c.height = Math.max(1, Math.round((im.naturalHeight || 150) * k));
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return { id:canvasImage(c), w:im.naturalWidth || 300, h:im.naturalHeight || 150 };
    } catch (err) { pbWarn('pdf: obraz', err); stat.lost = (stat.lost || 0) + 1; return null; }
  });
  /* JPEG wchodzi do PDF bez zmian, o ile ma zwykłe kolory i nie jest obrócony znacznikiem aparatu */
  const jpeg = u => {
    const v = new DataView(u.buffer); if (v.getUint16(0) !== 0xffd8) return null; let p = 2, turn = 1;
    while (p < u.length - 9) {
      if (u[p] !== 255) return null; const k = u[p + 1], n = v.getUint16(p + 2);
      if (k === 0xe1 && v.getUint32(p + 4) === 0x45786966) { const t = p + 10, le = v.getUint16(t) === 0x4949, d = t + v.getUint32(t + 4, le); for (let i = 0; i < v.getUint16(d, le); i++) if (v.getUint16(d + 2 + i * 12, le) === 0x112) turn = v.getUint16(d + 10 + i * 12, le); }
      if (k >= 0xc0 && k <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(k)) {
        const h = v.getUint16(p + 5), w = v.getUint16(p + 7), c = u[p + 9]; if (turn !== 1 || (c !== 3 && c !== 1) || u[p + 4] !== 8) return null;
        return { id:file.add(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/BitsPerComponent 8/ColorSpace/${c === 3 ? 'DeviceRGB' : 'DeviceGray'}/Filter/DCTDecode>>`, u, true), w, h };
      }
      p += 2 + n;
    }
    return null;
  };
  const place = (g, id, x, y, w, h) => { push(g, `q ${pfM([w, 0, 0, -h, x, y + h])} cm ${file.name('XObject', id)} Do Q`); };

  /* dokument SVG wstawiony do strony: przeglądarka liczy style i położenie liter, a shadow root chroni go przed stylami programu */
  const open = async text => {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), root = document.importNode(doc.documentElement, true); if (root.localName !== 'svg') throw new Error('SVG');
    const host = document.createElement('div'), sr = host.attachShadow({ mode:'open' }); host.style.cssText = 'all:initial;position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;visibility:visible;pointer-events:none;z-index:-1'; host.setAttribute('aria-hidden', 'true');
    root.style.cssText += ';position:absolute;left:0;top:0;display:block'; sr.append(root); document.body.appendChild(host);
    const faces = []; for (const st of root.querySelectorAll('style:not([data-pbfont])')) for (const m of st.textContent.matchAll(/@font-face\s*{[^}]*font-family:\s*"?([^";]+)"?[^}]*src:\s*([^;}]+)[^}]*}/g)) { if (book) book.alias(m[1], m[2]); const f = new FontFace(m[1], m[2]); document.fonts.add(f); faces.push(f); try { await f.load(); } catch {} }
    const vb = root.viewBox.baseVal, w = root.width.baseVal.value, h = root.height.baseVal.value, view = vb && vb.width ? [vb.x, vb.y, vb.width, vb.height] : [0, 0, w, h];
    return { root, view, w, h, ids:new Map(), close() { host.remove(); faces.forEach(f => document.fonts.delete(f)); } };
  };
  const svgPicture = async text => {
    const D = await open(text); try { const g = stream(), [x, y, w, h] = D.view; g.px = PM1; await kids(D, D.root, g); return { form:form(g, [x, y, x + w, y + h]), x, y, vw:w, vh:h, w:D.w || w, h:D.h || h }; } finally { D.close(); }
  };
  const byRef = (D, css) => { const m = /#([^")]+)"?\)?/.exec(css || ''); if (!m) return null; const k = decodeURIComponent(m[1]); if (!D.ids.has(k)) D.ids.set(k, D.root.querySelector('#' + CSS.escape(k))); return D.ids.get(k); };
  const matrixOf = (el, cs) => { const t = cs.transform; if (!t || t === 'none') return PM1; const m = /^matrix\(([^)]+)\)/.exec(t); if (!m) throw new Error('transform'); const a = m[1].split(',').map(Number), [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat); return ox || oy ? pmMul(pmMul([1, 0, 0, 1, ox, oy], a), [1, 0, 0, 1, -ox, -oy]) : a; };
  const listM = l => { const t = l.baseVal.consolidate(), m = t && t.matrix; return m ? [m.a, m.b, m.c, m.d, m.e, m.f] : PM1; };
  const len = (el, k, ref, def) => { let e = el; for (let i = 0; e && i < 8; i++) { const s = e.getAttribute(k); if (s !== null) return /%/.test(s) ? parseFloat(s) / 100 * ref : parseFloat(s); e = e.pbRef; } return def; };

  /* gradient → wzór PDF; gray = krycie zamiast koloru (do maski) */
  const gradient = (D, el, box, base, gray) => {
    for (let e = el, i = 0; e && i < 8; i++) { const h = e.getAttribute('href') || e.getAttribute('xlink:href'); e.pbRef = h ? byRef(D, h) : null; e = e.pbRef; }
    const chain = [...(function* () { for (let e = el, i = 0; e && i < 8; i++, e = e.pbRef) yield e; })()], attr = k => { const e = chain.find(n => n.hasAttribute(k)); return e && e.getAttribute(k); }, own = chain.find(e => e.querySelector('stop'));
    if (!own) return null; const obb = attr('gradientUnits') !== 'userSpaceOnUse', W = obb ? 1 : D.view[2], H = obb ? 1 : D.view[3], gt = chain.find(e => e.hasAttribute('gradientTransform'));
    let prev = 0, stops = [...own.children].filter(s => s.localName === 'stop').map(s => { const cs = getComputedStyle(s), c = pdfColor(cs.stopColor) || { rgb:[0, 0, 0], a:1 }, o = s.getAttribute('offset') || '0'; prev = Math.max(prev, clamp(parseFloat(o) / (/%/.test(o) ? 100 : 1) || 0, 0, 1)); return { p:prev, rgb:c.rgb, a:c.a * parseFloat(cs.stopOpacity) }; });
    let m = gt ? listM(gt.gradientTransform) : PM1; if (obb) m = pmMul([box[2] - box[0], 0, 0, box[3] - box[1], box[0], box[1]], m);
    const lin = el.localName === 'linearGradient', last = stops[stops.length - 1], spread = attr('spreadMethod'), S = Math.hypot(W, H) / Math.SQRT2;
    let co = lin ? [len(el, 'x1', W, 0), len(el, 'y1', H, 0), len(el, 'x2', W, W), len(el, 'y2', H, 0)] : (() => { const cx = len(el, 'cx', W, W / 2), cy = len(el, 'cy', H, H / 2); return [len(el, 'fx', W, cx), len(el, 'fy', H, cy), len(el, 'fr', S, 0), cx, cy, len(el, 'r', S, S / 2)]; })();
    if (Math.abs(m[0] * m[3] - m[1] * m[2]) < 1e-9 || stops.length < 2 || (lin ? co[0] === co[2] && co[1] === co[3] : !(co[5] > 0))) return { flat:last };
    if (spread === 'repeat' || spread === 'reflect') {   // PDF nie powtarza gradientu, więc przejście powiela się tyle razy, ile trzeba na cały kształt
      const inv = pmInv(m), c = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]].map(p => pmPt(inv, ...p)), dx = co[2] - co[0], dy = co[3] - co[1];
      const ts = lin ? c.map(p => ((p[0] - co[0]) * dx + (p[1] - co[1]) * dy) / (dx * dx + dy * dy)) : [0, ...c.map(p => Math.hypot(p[0] - co[3], p[1] - co[4]) / co[5])], a = Math.floor(Math.min(...ts)), b = Math.max(a + 1, Math.ceil(Math.max(...ts))); if (b - a > 300) throw new Error('gradient');
      const all = []; for (let i = a; i < b; i++) { const back = spread === 'reflect' && i % 2; (back ? stops.map(s => ({ ...s, p:1 - s.p })).reverse() : stops).forEach(s => all.push({ ...s, p:(i - a + s.p) / (b - a) })); } stops = all;
      co = lin ? [co[0] + dx * a, co[1] + dy * a, co[0] + dx * b, co[1] + dy * b] : [co[3], co[4], 0, co[3], co[4], co[5] * b];
    }
    const val = s => (gray ? [s.a] : s.rgb).map(pfN).join(' '), S2 = stops.slice(); if (S2[0].p > 0) S2.unshift({ ...S2[0], p:0 }); if (S2[S2.length - 1].p < 1) S2.push({ ...S2[S2.length - 1], p:1 });
    const seg = S2.slice(1).map((s, i) => `<</FunctionType 2/Domain[0 1]/C0[${val(S2[i])}]/C1[${val(s)}]/N 1>>`), fn = seg.length === 1 ? seg[0] : `<</FunctionType 3/Domain[0 1]/Functions[${seg.join('')}]/Bounds[${S2.slice(1, -1).map(s => (+s.p.toFixed(6)).toString()).join(' ')}]/Encode[${seg.map(() => '0 1').join(' ')}]>>`;
    const id = file.add(`<</PatternType 2/Matrix[${pfM(pmMul(base, m))}]/Shading<</ShadingType ${lin ? 2 : 3}/ColorSpace/${gray ? 'DeviceGray' : 'DeviceRGB'}/Coords[${co.map(pfN).join(' ')}]/Extend[true true]/Function ${fn}>>>>`);
    return { id, soft:stops.some(s => s.a < 1), flat:last };
  };
  const softMask = (g, box, id) => { const s = stream(); push(s, `/Pattern cs ${file.name('Pattern', id)} scn ${pfN(box[0])} ${pfN(box[1])} ${pfN(box[2] - box[0])} ${pfN(box[3] - box[1])} re f`); gs(g, `/SMask<</S/Luminosity/G ${form(s, box, '/Group<</S/Transparency/CS/DeviceGray/I true>>')} 0 R>>`); };
  /* ustawia kolor wypełnienia lub obrysu; false = nic do narysowania */
  const paint = async (D, g, css, op, stroke, box) => {
    if (css === 'none' || op <= 0) return false; const c = pdfColor(css);
    if (c) { if (c.a * op <= 0) return false; push(g, c.rgb.map(pfN).join(' ') + (stroke ? ' RG' : ' rg')); alpha(g, c.a * op, stroke); return true; }
    const el = byRef(D, css); if (!el) return false;
    if (el.localName === 'pattern') { const id = await tiling(D, el, box, g.ctm); if (!id) return false; push(g, `/Pattern ${stroke ? 'CS' : 'cs'} ${file.name('Pattern', id)} ${stroke ? 'SCN' : 'scn'}`); alpha(g, op, stroke); return true; }
    const p = gradient(D, el, box, g.ctm); if (!p) return false;
    if (!p.id) { push(g, p.flat.rgb.map(pfN).join(' ') + (stroke ? ' RG' : ' rg')); alpha(g, p.flat.a * op, stroke); return p.flat.a > 0; }
    if (p.soft) softMask(g, box, gradient(D, el, box, PM1, true).id);
    push(g, `/Pattern ${stroke ? 'CS' : 'cs'} ${file.name('Pattern', p.id)} ${stroke ? 'SCN' : 'scn'}`); alpha(g, op, stroke); return true;
  };
  const tiling = async (D, el, box, base) => {
    if (el.getAttribute('href')) throw new Error('pattern'); const obb = el.getAttribute('patternUnits') !== 'userSpaceOnUse', W = box[2] - box[0], H = box[3] - box[1], x = len(el, 'x', D.view[2], 0), y = len(el, 'y', D.view[3], 0), w = len(el, 'width', obb ? 1 : D.view[2], 0) * (obb ? W : 1), h = len(el, 'height', obb ? 1 : D.view[3], 0) * (obb ? H : 1);
    if (!(w > 0 && h > 0) || el.hasAttribute('viewBox') || el.getAttribute('patternContentUnits') === 'objectBoundingBox') throw new Error('pattern');
    const g = stream(); g.px = PM1; await kids(D, el, g); const m = pmMul(pmMul(base, listM(el.patternTransform)), [1, 0, 0, 1, obb ? box[0] + x * W : 0, obb ? box[1] + y * H : 0]), X = obb ? 0 : x, Y = obb ? 0 : y;
    return file.add(`<</Type/Pattern/PatternType 1/PaintType 1/TilingType 1/BBox[${[X, Y, X + w, Y + h].map(pfN).join(' ')}]/XStep ${pfN(w)}/YStep ${pfN(h)}/Matrix[${pfM(m)}]/Resources ${file.R} 0 R>>`, g.out.join('\n'));
  };
  const clipTo = (D, g, el, box) => {
    if (!el || el.localName !== 'clipPath') return; const up = getComputedStyle(el).clipPath; if (up !== 'none') clipTo(D, g, byRef(D, up), box);
    let base = matrixOf(el, getComputedStyle(el)), even = false, d = []; if (el.getAttribute('clipPathUnits') === 'objectBoundingBox') base = pmMul(base, [box[2] - box[0], 0, 0, box[3] - box[1], box[0], box[1]]);
    [...el.children].forEach(c => { if (PDF_SKIP.has(c.localName)) return; const p = pdfShape(c), cs = getComputedStyle(c); if (!p || cs.clipPath !== 'none') throw new Error('clip'); if (cs.display === 'none') return; if (cs.clipRule === 'evenodd') even = true; if (p.length) d.push(pdfD(p, pmMul(base, matrixOf(c, cs)))); });
    push(g, (d.length ? d.join('\n') : '0 0 0 0 re') + (even ? '\nW* n' : '\nW n'));
  };
  const stroking = (g, cs, k = 1) => {
    const w = parseFloat(cs.strokeWidth) * k, cap = { round:1, square:2 }[cs.strokeLinecap] || 0, join = { round:1, bevel:2 }[cs.strokeLinejoin] || 0, dash = cs.strokeDasharray === 'none' ? [] : cs.strokeDasharray.split(/[ ,]+/).map(v => parseFloat(v) * k);
    push(g, `${pfN(w)} w ${cap} J ${join} j ${pfN(Math.max(1, parseFloat(cs.strokeMiterlimit) || 4))} M` + (dash.some(v => v > 0) ? ` [${(dash.length % 2 ? [...dash, ...dash] : dash).map(pfN).join(' ')}] ${pfN(parseFloat(cs.strokeDashoffset) * k || 0)} d` : ''));
  };
  const shape = async (D, el, cs, g, p, op) => {
    if (!p.length) return; const even = cs.fillRule === 'evenodd', sw = parseFloat(cs.strokeWidth), line = cs.stroke !== 'none' && sw > 0, box = pdfBox(p), d = pdfD(p), grow = b => [b[0] - sw * 3, b[1] - sw * 3, b[2] + sw * 3, b[3] + sw * 3];
    // sam odcinek nie ma wnętrza, a niektóre czytniki rysują wtedy czarną kreskę
    const fill = async () => { if (cs.fill === 'none' || p.length < 3) return; save(g); if (await paint(D, g, cs.fill, parseFloat(cs.fillOpacity) * op, false, box)) push(g, d + (even ? '\nf*' : '\nf')); restore(g); };
    const stroke = async () => {
      if (!line) return; save(g);
      if (cs.vectorEffect === 'non-scaling-stroke') { const m = pmMul(pmInv(g.px), g.ctm), q = pdfD(p, m); cm(g, pmInv(m)); if (await paint(D, g, cs.stroke, parseFloat(cs.strokeOpacity) * op, true, pdfBox(p, m))) { stroking(g, cs); push(g, q + '\nS'); } }
      else if (await paint(D, g, cs.stroke, parseFloat(cs.strokeOpacity) * op, true, /^url/.test(cs.stroke) && (box[2] - box[0]) * (box[3] - box[1]) ? box : grow(box))) { stroking(g, cs); push(g, d + '\nS'); }
      restore(g);
    };
    if (/^stroke/.test(cs.paintOrder)) { await stroke(); await fill(); } else { await fill(); await stroke(); }
  };

  const faceName = f => file.name('Font', faceIds.get(f) || (faceIds.set(f, file.add('')), faceIds.get(f)));
  /* litery napisu: { x, y, a, gid, face } albo { raster } dla emoji i znaków spoza krojów */
  const text = async (D, el, cs0, g, op) => {
    const total = el.getNumberOfChars(), all = el.textContent; if (!all.trim()) return;
    if (PDF_SCRIPTS.test(all) || !total) throw new Error('tekst');
    const nodes = [], tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); while (tw.nextNode()) nodes.push(tw.currentNode);
    // przeglądarka skleja zbędne odstępy, a położenia numeruje już po sklejeniu
    let i = 0, sp = true; const runs = nodes.map(n => { const cs = getComputedStyle(n.parentNode); let s = n.nodeValue; if (!/pre/.test(cs.whiteSpace) && !(n.parentNode.closest('[*|space="preserve"]'))) { s = s.replace(/[\t\n\r ]+/g, ' '); if (sp) s = s.replace(/^ /, ''); } sp = / $/.test(s) || (!s && sp); return { s, cs }; });
    if (runs.reduce((a, r) => a + r.s.length, 0) - total > 1) throw new Error('odstępy');
    for (const { s, cs } of runs) {
      const from = i; i += s.length; if (!s.trim() || cs.visibility === 'hidden') continue; const fs = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0, it = cs.fontStyle !== 'normal', w = +cs.fontWeight || 400, stack = book ? book.stack(cs.fontFamily, w, it) : [];
      if (stack[0] && stack[0].fd.own) { const f = await book.load(stack[0].fd); if (!f || (f.vari && w !== f.wght)) throw new Error('krój własny'); }   // spakowany plik (WOFF) lub inna grubość kroju zmiennego: tekst wchodzi jako obraz, ale we właściwym kroju
      measure.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`; const mt = measure.measureText('x'), db = cs.dominantBaseline, dy = db === 'central' ? (mt.fontBoundingBoxAscent - mt.fontBoundingBoxDescent) / 2 : db === 'middle' ? mt.actualBoundingBoxAscent / 2 : db === 'hanging' ? mt.fontBoundingBoxAscent * .8 : /before-edge|text-top/.test(db) ? mt.fontBoundingBoxAscent : /after-edge|text-bottom|ideographic/.test(db) ? -mt.fontBoundingBoxDescent : 0;
      const chars = [], seg = [...new Intl.Segmenter('pl', { granularity:'grapheme' }).segment(s)];
      for (const { segment, index } of seg) {
        if (from + index >= total) break; const p = el.getStartPositionOfChar(from + index), a = el.getRotationOfChar(from + index), e = el.getEndPositionOfChar(Math.min(total, from + index + segment.length) - 1), k = { x:p.x, y:p.y + dy, a, w:Math.hypot(e.x - p.x, e.y - p.y), s:segment }, one = segment.replace(/[\ufe0e\ufe0f]/g, '').normalize('NFC'), cp = one.codePointAt(0);
        if (!/\ufe0f|\p{Emoji_Presentation}/u.test(segment) && [...one].length === 1) {
          let near = null; for (const [n, m] of stack.entries()) {   // znaku nie ma w kroju ze stylu: spośród zastępczych ten, który ma szerokość znaku z ekranu
            const f = await book.load(m.fd); if (!f || (f.vari && !f.regular && !m.fd.own)) continue; const gid = f.glyph(cp === 0xa0 || cp === 9 || cp === 10 ? 32 : cp); if (!gid) continue;
            const off = Math.abs(f.width(gid) * fs / 1000 + ls - k.w); if (!near || off < near.off) near = { f, gid, m, off }; if (!n || off < fs * .03) break;
          }
          if (near) { Object.assign(k, near); near.f.used.set(near.gid, one); }
        }
        chars.push(k);
      }
      const main = chars.filter(c => c.f), adv = main.reduce((a, c) => a + c.f.width(c.gid) * fs / 1000 + ls, 0), real = main.reduce((a, c) => a + c.w, 0);
      const hs = el.getAttribute('lengthAdjust') === 'spacingAndGlyphs' && adv ? real / adv : 1;   // cyfry pod kodem kreskowym są rozciągane do jego szerokości
      if (hs === 1 && main.length > 2 && Math.abs(adv - real) > real * .12) { stat.wide = (stat.wide || 0) + 1; throw new Error('krój'); }   // przeglądarka użyła innego kroju, niż podaje styl
      const box = [Math.min(...chars.map(c => c.x)), Math.min(...chars.map(c => c.y)) - fs, Math.max(...chars.map(c => c.x + c.w)), Math.max(...chars.map(c => c.y)) + fs * .3], full = (() => { try { const b = el.getBBox(); return [b.x, b.y, b.x + b.width, b.y + b.height]; } catch { return box; } })();
      const deco = cs0.textDecorationLine !== 'none' ? cs0.textDecorationLine : cs.textDecorationLine, sw = parseFloat(cs.strokeWidth), order = /^stroke/.test(cs.paintOrder) ? ['s', 'f'] : ['f', 's'];
      for (const mode of order) {
        const col = mode === 'f' ? cs.fill : cs.stroke; if (col === 'none' || (mode === 's' && !(sw > 0))) continue;
        save(g); if (!await paint(D, g, col, parseFloat(mode === 'f' ? cs.fillOpacity : cs.strokeOpacity) * op, mode === 's', full)) { restore(g); continue; }
        if (mode === 's') stroking(g, cs);
        for (let a = 0; a < chars.length;) {
          const c = chars[a]; if (!c.f) { a++; continue; } let b = a + 1; while (b < chars.length && chars[b].f === c.f && !c.a && !chars[b].a && Math.abs(chars[b].y - c.y) < .01) b++;
          const row = chars.slice(a, b); let tj = '', hex = ''; row.forEach((q, j) => { hex += q.gid.toString(16).padStart(4, '0'); if (j < row.length - 1) { const gap = c.f.width(q.gid) - (row[j + 1].x - q.x) / fs / hs * 1000; if (Math.abs(gap) > .5) { tj += `<${hex}>${Math.round(gap)}`; hex = ''; } } }); if (hex) tj += `<${hex}>`;
          const r = c.a * Math.PI / 180, co = Math.cos(r), si = Math.sin(r), sl = c.m.slant ? .25 : 0; let bold = '';
          if (c.m.bold && mode === 'f') { const k = pdfColor(col); bold = k ? `${k.rgb.map(pfN).join(' ')} RG ${pfN(fs / 28)} w 2 Tr ` : ''; }
          push(g, `BT ${bold || (mode === 's' ? '1 Tr ' : '')}${faceName(c.f)} ${pfN(fs)} Tf ${pfM([co * hs, si * hs, co * sl + si, si * sl - co, c.x, c.y])} Tm [${tj}] TJ ET`); stat.text += row.length; a = b;
        }
        if (mode === 'f' && /underline|line-through/.test(deco)) {
          const f = main[0] && main[0].f, un = f ? f.under : [-100, 50], th = Math.max(un[1] * fs / 1000, fs / 20), y = chars[0].y + (/underline/.test(deco) ? -un[0] * fs / 1000 : -fs * .3);
          push(g, `${pfN(box[0])} ${pfN(y - (/underline/.test(deco) ? 0 : th / 2))} ${pfN(box[2] - box[0])} ${pfN(th)} re f`);
        }
        restore(g);
      }
      for (const c of chars) if (!c.f && c.s.trim()) {   // emoji i rzadkie znaki
        const S = Math.min(16, Math.max(4, 96 / fs)), k = document.createElement('canvas'), pad = fs * .2; k.width = Math.ceil((c.w + pad * 2) * S); k.height = Math.ceil(fs * 1.8 * S); const x = k.getContext('2d'), cc = pdfColor(cs.fill); x.scale(S, S); x.font = measure.font; x.fillStyle = cc ? cs.fill : '#000'; x.fillText(c.s, pad, fs * 1.25);
        save(g); alpha(g, op, false); cm(g, pmMul([1, 0, 0, 1, c.x, c.y], [Math.cos(c.a * Math.PI / 180), Math.sin(c.a * Math.PI / 180), -Math.sin(c.a * Math.PI / 180), Math.cos(c.a * Math.PI / 180), 0, 0])); place(g, canvasImage(k), -pad, -fs * 1.25, k.width / S, k.height / S); restore(g); stat.raster.push('znak ' + c.s);
      }
    }
  };

  /* element jako obraz: rysuje go przeglądarka, a do PDF trafia tylko zajęty prostokąt */
  const raster = async (D, el, g, why, scale = PDF_DPI) => {
    const m = pmMul(pmInv(g.px), g.ctm), r0 = D.root.getBoundingClientRect(), K = D.view[2] / (r0.width || D.view[2]), [vx, vy, vw, vh] = D.view; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    [el, ...el.querySelectorAll('*')].forEach(n => { const r = n.getBoundingClientRect(); if (r.width || r.height) { a = Math.min(a, r.left); b = Math.min(b, r.top); c = Math.max(c, r.right); d = Math.max(d, r.bottom); } });
    const f = [el, ...el.querySelectorAll('[filter]')].map(n => byRef(D, getComputedStyle(n).filter)).find(Boolean), pad = f ? Math.max(40, Math.min(400, parseFloat(f.getAttribute('width')) || 0)) : el.localName === 'foreignObject' ? 80 : 20;
    let box = a > c ? [vx, vy, vx + vw, vy + vh] : [Math.max(vx, (a - r0.left) * K + vx - pad), Math.max(vy, (b - r0.top) * K + vy - pad), Math.min(vx + vw, (c - r0.left) * K + vx + pad), Math.min(vy + vh, (d - r0.top) * K + vy + pad)].map((v, i) => i < 2 ? Math.floor(v) : Math.ceil(v));
    const w = box[2] - box[0], h = box[3] - box[1]; if (!(w > 0 && h > 0)) return; const S = Math.min(scale, Math.sqrt(PDF_AREA / (w * h)), 8000 / Math.max(w, h)), ser = new XMLSerializer(), cs = getComputedStyle(el.parentNode instanceof Element ? el.parentNode : el);
    const defs = [...D.root.querySelectorAll('defs, style')].filter(n => !el.contains(n) && !n.parentNode.closest('defs')).map(n => ser.serializeToString(n)).join(''), inh = PDF_INHERIT.map(k => `${k}:${cs.getPropertyValue(k)}`).join(';').replace(/url\("?(#[^")]+)"?\)/g, 'url($1)').replace(/"/g, "'");
    const im = await loadImg('data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${Math.ceil(w * S)}" height="${Math.ceil(h * S)}" viewBox="${box[0]} ${box[1]} ${w} ${h}">${defs}<g transform="matrix(${m.join(' ')})" style="${inh}">${ser.serializeToString(el)}</g></svg>`))));
    const cv = document.createElement('canvas'); cv.width = Math.ceil(w * S); cv.height = Math.ceil(h * S); const x = cv.getContext('2d', { willReadFrequently:true }); x.drawImage(im, 0, 0);
    const px = new Uint32Array(x.getImageData(0, 0, cv.width, cv.height).data.buffer), W = cv.width; let x0 = W, y0 = -1, x1 = -1, y1 = 0; for (let i = 0; i < px.length; i++) if (px[i] >>> 24) { const p = i % W, q = (i - p) / W; if (p < x0) x0 = p; if (p > x1) x1 = p; if (y0 < 0) y0 = q; y1 = q; }
    if (x1 < 0) return; const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(cv, -x0, -y0);
    save(g); cm(g, pmInv(m)); place(g, canvasImage(o), box[0] + x0 / S, box[1] + y0 / S, o.width / S, o.height / S); restore(g); stat.raster.push(why);
  };
  /* cień pod elementem (drop-shadow): obrazem zostaje sam cień, a element rysuje się na nim wektorowo */
  const shadowOnly = f => { const m = f && f.lastElementChild; if (!m || m.localName !== 'feMerge' || f.querySelectorAll('feMerge').length !== 1 || m.lastElementChild.getAttribute('in') !== 'SourceGraphic') return null; const k = f.cloneNode(true); k.id = f.id + '-c'; k.lastElementChild.lastElementChild.remove(); return k; };

  const kids = async (D, el, g) => { for (const c of el.children) await node(D, c, g); };
  const node = async (D, el, g) => {
    const tag = el.localName; if (PDF_SKIP.has(tag)) return; const cs = getComputedStyle(el); if (cs.display === 'none') return;
    const mark = g.out.length, depth = g.stack.length, ctm = g.ctm;
    try {
      if (tag === 'foreignObject') { await raster(D, el, g, 'html'); return; }
      let op = parseFloat(cs.opacity); if (op <= 0) return;
      if (cs.filter !== 'none') {
        const f = byRef(D, cs.filter), only = shadowOnly(f); if (!only) { await raster(D, el, g, 'filtr', f && [...f.children].every(c => c.localName === 'feGaussianBlur') ? PDF_SOFT : PDF_DPI); return; }
        f.after(only); const was = el.getAttribute('filter'), css = el.style.filter; el.style.filter = ''; el.setAttribute('filter', `url(#${only.id})`); try { await raster(D, el, g, 'cień', PDF_SOFT); } finally { el.setAttribute('filter', was || ''); el.style.filter = css; only.remove(); }
      }
      const m = matrixOf(el, cs), clip = cs.clipPath, mask = byRef(D, el.getAttribute('mask') || (el.style.mask || '')), bm = PDF_BLEND[cs.mixBlendMode], p = pdfShape(el), group = bm || mask || (op < 1 && (!p || (cs.fill !== 'none' && cs.stroke !== 'none')));
      if (clip !== 'none' && !/^url/.test(clip)) throw new Error('clip-path');
      if (Math.abs(m[0] * m[3] - m[1] * m[2]) < 1e-12) return;
      const wrap = m !== PM1 || clip !== 'none' || group || tag === 'svg' || tag === 'use'; if (wrap) { save(g); cm(g, m); }
      const local = () => { try { const b = el.getBBox(); return [b.x, b.y, b.x + b.width, b.y + b.height]; } catch { return p ? pdfBox(p) : [0, 0, D.view[2], D.view[3]]; } };
      if (clip !== 'none') clipTo(D, g, byRef(D, clip), local());
      let t = g; if (group) { t = stream(); t.px = pmMul(pmInv(g.ctm), g.px); }
      await body(D, el, cs, t, p, tag, group ? 1 : op);
      if (group) {
        const inv = pmInv(pmMul(pmInv(g.px), g.ctm)), [x, y, w, h] = D.view, box = pdfBox([['M', x - 5, y - 5], ['L', x + w + 5, y - 5], ['L', x + w + 5, y + h + 5], ['L', x - 5, y + h + 5]], inv);   // grupa nie wystaje poza stronę
        if (mask) { const s = stream(); s.px = t.px; if (mask.getAttribute('maskContentUnits') === 'objectBoundingBox') throw new Error('mask'); await kids(D, mask, s); gs(g, `/SMask<</S/${getComputedStyle(mask).maskType === 'alpha' ? 'Alpha' : 'Luminosity'}/G ${form(s, box, GROUP)} 0 R>>`); }
        gs(g, `/ca ${pfN(op)}/CA ${pfN(op)}${bm ? '/BM/' + bm : ''}`); push(g, file.name('XObject', form(t, box, GROUP)) + ' Do');
      }
      if (wrap) restore(g);
    } catch (err) {   // czego nie umiemy zapisać wektorowo, wchodzi jako obraz, więc nic nie ginie
      g.out.length = mark; g.stack.length = depth; g.ctm = ctm; await raster(D, el, g, err.message);
    }
  };
  const body = async (D, el, cs, g, p, tag, op) => {
    if (p) { if (cs.visibility !== 'hidden') await shape(D, el, cs, g, p, op); return; }
    if (tag === 'text') { if (cs.visibility !== 'hidden') await text(D, el, cs, g, op); return; }
    if (tag === 'g' || tag === 'a' || tag === 'switch') { await kids(D, el, g); return; }
    if (tag === 'svg') {
      const w = el.width.baseVal.value, h = el.height.baseVal.value, v = el.viewBox.baseVal, par = el.getAttribute('preserveAspectRatio') || ''; cm(g, [1, 0, 0, 1, el.x.baseVal.value, el.y.baseVal.value]); if (cs.overflow !== 'visible') push(g, `0 0 ${pfN(w)} ${pfN(h)} re W n`);
      if (v && v.width) { let x = w / v.width, y = h / v.height; if (!/none/.test(par)) x = y = (/slice/.test(par) ? Math.max : Math.min)(x, y); cm(g, [x, 0, 0, y, (w - v.width * x) / 2 - v.x * x, (h - v.height * y) / 2 - v.y * y]); } await kids(D, el, g); return;
    }
    if (tag === 'use') {
      const t = byRef(D, el.getAttribute('href') || el.getAttribute('xlink:href')); if (!t || t.contains(el)) return; cm(g, [1, 0, 0, 1, el.x.baseVal.value, el.y.baseVal.value]); if (t.localName === 'symbol') throw new Error('symbol');
      D.uses = D.uses || new Map(); if (!D.uses.has(t)) { const s = stream(), [x, y, w, h] = D.view; s.px = PM1; await node(D, t, s); D.uses.set(t, form(s, [x - w * 2, y - h * 2, x + w * 3, y + h * 3])); } push(g, file.name('XObject', D.uses.get(t)) + ' Do'); return;   // powtarzany kształt jest w pliku raz
    }
    if (tag === 'image') {
      const x = el.x.baseVal.value, y = el.y.baseVal.value, w = el.width.baseVal.value, h = el.height.baseVal.value, href = el.getAttribute('href') || el.getAttribute('xlink:href'), par = el.getAttribute('preserveAspectRatio') || 'xMidYMid meet'; if (!(w > 0 && h > 0) || !href) return;
      const i = await picture(href); if (!i) return; let W = w, H = h, X = x, Y = y; save(g); alpha(g, op, false);
      if (!/none/.test(par)) { const k = (/slice/.test(par) ? Math.max : Math.min)(w / i.w, h / i.h); W = i.w * k; H = i.h * k; X = x + (w - W) * (/xMin/.test(par) ? 0 : /xMax/.test(par) ? 1 : .5); Y = y + (h - H) * (/YMin/.test(par) ? 0 : /YMax/.test(par) ? 1 : .5); if (/slice/.test(par)) push(g, `${pfN(x)} ${pfN(y)} ${pfN(w)} ${pfN(h)} re W n`); }
      if (i.form) push(g, `q ${pfM([W / i.vw, 0, 0, H / i.vh, X - i.x * W / i.vw, Y - i.y * H / i.vh])} cm ${file.name('XObject', i.form)} Do Q`); else place(g, i.id, X, Y, W, H);
      restore(g); return;
    }
    throw new Error(tag);
  };
  return { stat,
    /* rysuje SVG na stronie: m = macierz z pikseli SVG na punkty strony */
    async draw(svg, m) { const D = await open(svg); try { const g = stream(); save(g); cm(g, m); const [x, y, w, h] = D.view; push(g, `${pfN(x)} ${pfN(y)} ${pfN(w)} ${pfN(h)} re W n`); g.px = g.ctm; await kids(D, D.root, g); restore(g); return g.out.join('\n'); } finally { D.close(); } },
    fonts() {
      faceIds.forEach((id, f) => {
        const tag = 'ABCDEF'.split('').map((_, i) => String.fromCharCode(65 + (id * 7 + i * i * 5 + f.used.size) % 26)).join(''), nm = '/' + tag + '+' + f.name.replace(/[^\w-]/g, ''), ids = [...f.used.keys()].sort((a, b) => a - b), u16 = s => [...Array(s.length).keys()].map(i => s.charCodeAt(i).toString(16).padStart(4, '0')).join('');
        const ff = f.ttf ? file.add(`<</Length1 0>>`, pdfSubset(f, ids)) : file.add('<</Subtype/CIDFontType0C>>', pdfSubset(f, ids)); if (f.ttf) file.objs[ff - 1].dict = `<</Length1 ${file.objs[ff - 1].data.length}>>`;
        const de = file.add(`<</Type/FontDescriptor/FontName${nm}/Flags 4/FontBBox[${f.bbox.map(Math.round).join(' ')}]/ItalicAngle ${pfN(f.angle)}/Ascent ${Math.round(f.asc)}/Descent ${Math.round(f.desc)}/CapHeight ${Math.round(f.asc * .75)}/StemV 80/FontFile${f.ttf ? 2 : 3} ${ff} 0 R>>`);
        const df = file.add(`<</Type/Font/Subtype/CIDFontType${f.ttf ? 2 : 0}/BaseFont${nm}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${de} 0 R/DW 0/W[${ids.map(i => `${i}[${pfN(f.width(i))}]`).join('')}]${f.ttf ? '/CIDToGIDMap/Identity' : ''}>>`);
        const blocks = []; for (let i = 0; i < ids.length; i += 100) { const p = ids.slice(i, i + 100); blocks.push(`${p.length} beginbfchar\n${p.map(k => `<${k.toString(16).padStart(4, '0')}><${u16(f.used.get(k))}>`).join('\n')}\nendbfchar`); }
        const tu = file.add('<<>>', `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo<</Registry(Adobe)/Ordering(UCS)/Supplement 0>>def\n/CMapName/Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000><ffff>\nendcodespacerange\n${blocks.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`);
        file.objs[id - 1].dict = `<</Type/Font/Subtype/Type0/BaseFont${nm}/Encoding/Identity-H/DescendantFonts[${df} 0 R]/ToUnicode ${tu} 0 R>>`;
      });
    }
  };
}

/* zasłona „Ukryj” rozmywa to, co pod nią, a tego nie ma ani w SVG, ani w PDF: wchodzi jako gotowy obraz w swoim miejscu */
async function pdfCovers(list, use) {
  if (!list.some(e => e.type === 'blur')) return { list, done() {} };
  const out = [], keys = [], [W, H] = use(() => [panel.width, panel.height]), s = Math.min(3, 8000 / Math.max(W, H)), c = redCanvas(W * s, H * s), ctx = c.getContext('2d'); let seg = [], first = true;
  for (const [i, e] of list.entries()) {
    if (e.type !== 'blur') { out.push(e); seg.push(e); continue; }
    if (seg.length || first) { const im = await loadImg('data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(use(() => panelSvg(seg, first, null, s % 1 !== 0)))))); ctx.drawImage(im, 0, 0, W * s, H * s); seg = []; first = false; }
    const full = canvasBlur(ctx, c, e, s), k = use(() => redCut(c, s, e, 0)), key = 'pdfcover' + i; if (!(k.r.w > 0 && k.r.h > 0)) continue;
    if (!full) { k.ctx.globalCompositeOperation = 'destination-over'; k.ctx.fillStyle = '#fff'; k.ctx.fillRect(0, 0, k.c.width, k.c.height); }   // na przezroczystym panelu łata musi być kryjąca, bo tekst pod nią zostaje w PDF ostry
    regImg(key, k.c.toDataURL('image/png')); keys.push(key); const no = nextId, m = mk('image', { x:k.r.x, y:k.r.y, w:k.r.w, h:k.r.h, src:'pbimg:' + key, nw:k.c.width, nh:k.c.height }); nextId = no; out.push({ ...m, id:e.id, bgColor:'transparent', radius:0, borderWidth:0, boxShadow:false });
  }
  return { list:out, done:() => keys.forEach(k => { URL.revokeObjectURL(blobs[k]); delete imgs[k]; delete blobs[k]; }) };
}
/* klikalne odnośniki: prostokąty w pikselach panelu */
function pdfLinks(list) {
  const h = document.createElement('div'); h.style.cssText = `position:fixed;left:0;top:0;width:${panel.width}px;height:${panel.height}px;visibility:hidden;pointer-events:none;z-index:-1;font-family:'Segoe UI',Arial,sans-serif`; document.body.appendChild(h);
  try {
    h.innerHTML = list.filter(e => e.type !== 'html').map(e => controlHtml(e, { exp:true, snap:true, animT:null, pos:`position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;${e.rot ? `transform:rotate(${e.rot}deg);` : ''}` })).join('');
    return [...h.querySelectorAll('a[href]')].flatMap(a => /^(https?|mailto|tel):/i.test(a.getAttribute('href')) ? [...a.getClientRects()].filter(r => r.width && r.height).map(r => ({ url:a.href, x:r.left, y:r.top, w:r.width, h:r.height })) : []);
  } finally { h.remove(); }
}
/* tworzy plik: list = karty { panel, elements }, stopka tylko przy kilku kartach (jak w druku); fill = pola do wypełniania */
async function pdfBuild(cards, book, fill) {
  const file = pdfFile(), W = pdfWriter(file, book), pages = [], root = file.add(''), tree = file.add(''), foot = String(cards[0].panel.pdfFoot || '').trim(), num = cards[0].panel.pdfNum === true, many = cards.length > 1, FH = many && (foot || num) ? 12 * 96 / 25.4 : 0, F = fill ? pdfForm(file, W, book, String(cards[0].panel.locale || '')) : null;
  for (const [i, t] of cards.entries()) {
    // stan programu podmienia się tylko na czas synchronicznego rysowania karty, bo użytkownik może w tym czasie pracować
    const use = fn => { const k = { panel, elements }; panel = t.panel; elements = t.elements; try { return fn(); } finally { panel = k.panel; elements = k.elements; } };
    const cov = await pdfCovers(use(visibleEls), use), got = fill ? pdfFields(cov.list) : null; let svg, links; try { svg = t.parts ? {} : use(() => panelSvgVector(cov.list, true, got)); links = use(() => pdfLinks(cov.list)); } finally { cov.done(); }
    if (svg.approx) W.stat.glass = true;
    const w = t.panel.width, h = t.panel.height, paper = pdfPaper(w, h), mm = 72 / 25.4, size = paper && { A5:[148, 210], A4:[210, 297], A3:[297, 420], A2:[420, 594] }[paper.slice(0, 2)].map(v => v * mm), [pw, ph] = size ? (/landscape/.test(paper) ? [size[1], size[0]] : size) : [w * .75, h * .75];
    const k = Math.min(pw / w, (ph - FH * .75) / h), x = (pw - w * k) / 2, m = [k, 0, 0, -k, x, ph]; if (!FH && size) { m[0] = pw / w; m[3] = -ph / h; m[4] = 0; }
    let c = ''; if (t.parts) for (const s of t.parts) c += await W.draw(s.svg, pmMul(m, [s.k || 1, 0, 0, s.k || 1, s.x, s.y])) + '\n'; else c = await W.draw(svg.svg, m);
    if (FH) { const L = 10 * 96 / 25.4, y = ph / .75 - 6.5 * 96 / 25.4, tx = (s, a, X) => s ? `<text x="${X}" y="${y}" text-anchor="${a}" font-size="12" fill="#475569" font-family="'Segoe UI',Arial,sans-serif">${esc(s)}</text>` : ''; c += '\n' + await W.draw(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw / .75}" height="${ph / .75}">${tx(foot, 'start', L)}${tx(num ? use(() => pxt('page')).replace('{n}', i + 1).replace('{N}', cards.length) : '', 'end', pw / .75 - L)}</svg>`, [.75, 0, 0, -.75, 0, ph]); }
    const an = links.map(l => { const [x0, y1] = pmPt(m, l.x, l.y), [x1, y0] = pmPt(m, l.x + l.w, l.y + l.h); return file.add(`<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${[x0, y0, x1, y1].map(pfN).join(' ')}]/A<</S/URI/URI(${l.url.replace(/[^\x21-\x7e]+/g, encodeURIComponent).replace(/[()\\]/g, '\\$&')})>>>>`); });
    const pid = file.add(''); if (F) { an.push(...await F.page(i, got, m, pid)); if (got.missed()) W.stat.flat = true; } pages.push(pid);
    file.objs[pid - 1].dict = `<</Type/Page/Parent ${tree} 0 R/MediaBox[0 0 ${pfN(pw)} ${pfN(ph)}]/Resources ${file.R} 0 R/Group<</S/Transparency/CS/DeviceRGB>>/Contents ${file.add('<<>>', c)} 0 R${an.length ? `/Annots[${an.map(a => a + ' 0 R').join(' ')}]${F ? '/Tabs/R' : ''}` : ''}>>`;
  }
  W.fonts(); const acro = F ? F.finish() : ''; W.stat.fields = F ? F.count : 0; file.objs[tree - 1].dict = `<</Type/Pages/Kids[${pages.map(p => p + ' 0 R').join(' ')}]/Count ${pages.length}>>`; file.objs[root - 1].dict = `<</Type/Catalog/Pages ${tree} 0 R/Lang(${String(cards[0].panel.locale || 'pl-PL').replace(/[^\w-]/g, '')})/ViewerPreferences<</DisplayDocTitle true>>${acro}>>`;
  const d = new Date(), z = v => String(v).padStart(2, '0'), info = file.add(`<</Title ${pfHex(cards[0].panel.title || 'Panel')}/Producer(PanelBuilder)/CreationDate(D:${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())})>>`);
  return { blob:await file.bytes(root, info), stat:W.stat };
}
/* „Pobierz PDF”: gotowy plik bez okna drukowania; bez dostępu do krojów zostaje zapis przez drukowanie */
let pdfBusy = false;
async function downloadPdf(all, fill, board) {   // board = plansza ekranów (js/io/screens.js), notatki (js/io/present.js) lub dokumenty seryjne (js/io/serial.js): { name, make } zamiast kart; pack = wiele plików w ZIP
  if (pdfBusy) return; if (fill && !formAny(all)) return toast('Nie ma tu pól do wypełnienia – dodaj je z grupy „Pola formularza”'); pdfBusy = true; let place = null; const mime = board && board.pack ? 'application/zip' : 'application/pdf';
  try {
    if (board && (!window.queryLocalFonts || !window.CompressionStream)) return toast(board.noApi || 'Ta przeglądarka nie utworzy planszy w PDF – zapisz ją jako PNG lub SVG');
    if (fill && (!window.queryLocalFonts || !window.CompressionStream)) return toast('Formularz PDF można utworzyć w Chrome lub Edge na komputerze');
    if (!window.queryLocalFonts || !window.CompressionStream) { toast('Ta przeglądarka nie pozwala utworzyć pliku od razu – w oknie drukowania wybierz „Zapisz jako PDF”'); if (all) exportPdfAll('A4'); else exportPdf(); return; }
    // zgoda na kroje już jest: od razu pytamy o miejsce zapisu, jak przy innych plikach; pierwszy raz najpierw musi paść pytanie o kroje
    const name = board ? board.name : fileBase() + '.pdf', known = pdfFontList || await navigator.permissions.query({ name:'local-fonts' }).then(p => p.state === 'granted', () => false), ask = pdfFontBook();
    if (known && window.showSaveFilePicker) try { place = await savePlace(name, mime); } catch (err) { if (err.name === 'AbortError') return; }
    const book = await ask; if (!book) return toast(board ? board.noFont || 'Bez zgody na użycie krojów pisma planszę zapiszesz jako PNG lub SVG' : fill ? 'Bez zgody na użycie krojów pisma nie da się utworzyć formularza PDF' : 'Bez zgody na użycie krojów pisma plik PDF zapiszesz przez okno drukowania: Zapisz → PDF → Dopasuj do A4');
    if (!place && window.showSaveFilePicker && navigator.userActivation && navigator.userActivation.isActive) try { place = await savePlace(name, mime); } catch (err) { if (err.name === 'AbortError') return; }   // po zgodzie na kroje: o miejsce też pytamy przed tworzeniem pliku
    toast('Tworzę plik PDF…'); stashTab();
    const cards = board ? await board.make() : structuredClone((all ? tabs : [{ panel, elements }]).map(t => ({ panel:t.panel, elements:t.elements }))), r = board && board.pack ? await board.pack(cards) : await pdfBuild(cards, book, fill);   // kopia: zmiany w trakcie zapisu nie trafią do pliku w połowie
    if (await saveBlob(r.blob, name, place)) toast(r.stat.lost ? 'Zapisano PDF, ale część zdjęć nie dała się wczytać' : r.stat.glass ? 'Zapisano PDF – rozmycie tła (szkło) nie ma odpowiednika w PDF i zostało pominięte' : r.stat.flat ? 'Zapisano formularz PDF – część pól jest tylko narysowana (np. suwak, podpis, wynik formuły)' : fill ? 'Zapisano formularz PDF' : 'Zapisano PDF');
  } catch (err) { console.error(err); toast('Nie udało się utworzyć PDF'); } finally {
    pdfBusy = false;
    if (place) try { if (!(await place.getFile()).size) await place.remove(); } catch {}   // okno zapisu zakłada pusty plik; nie zostaje, gdy zapis się nie udał
  }
}
