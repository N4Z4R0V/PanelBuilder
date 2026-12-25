'use strict';
/* =====================================================================
   GRAFIKA Z PDF JAKO WEKTOR: PDF.js rysuje stronę na płótnie, a tu każde rysowanie zapisuje się równolegle jako SVG.
   Dzięki temu wczytana strona zostaje ostra w każdym powiększeniu i po ponownym zapisie do PDF, a zdjęcia mają swoją pierwotną rozdzielczość.
   Miękkie maski i inne działania na pikselach wchodzą jako małe obrazy tylko w swoim miejscu. Gotowy SVG porównujemy z płótnem:
   gdy strony nie da się wiernie oddać (albo plik byłby ogromny), pdfRecorder().svg() zwraca '' i zostaje obraz całej strony.
   ===================================================================== */
const PVEC_MAX = 20e6, PVEC_PIX = 80e6, PVEC_TILES = 400;   // znaków SVG, pikseli obrazów z płótna, powtórzeń wzoru
const PVEC_BLEND = ['multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'color-burn', 'hard-light', 'soft-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'];
const pvN = v => +v.toFixed(2), pvM = m => `matrix(${[m.a, m.b, m.c, m.d].map(v => +v.toFixed(6))} ${pvN(m.e)} ${pvN(m.f)})`;
/* Path2D nie oddaje swoich punktów, więc na czas rysowania PDF.js dostaje wersję, która je pamięta */
class PvPath2D extends Path2D {
  constructor(...a) { super(...a); this.pv = []; this.pvBad = a.length > 0; }
}
['moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'rect', 'closePath'].forEach(k => { PvPath2D.prototype[k] = function (...a) { Path2D.prototype[k].apply(this, a); this.pv.push([k, a]); }; });
['arc', 'arcTo', 'ellipse', 'roundRect', 'addPath'].forEach(k => { PvPath2D.prototype[k] = function (...a) { Path2D.prototype[k].apply(this, a); this.pvBad = true; }; });

function pdfRecorder() {
  const doc = { defs:[], ids:new Map(), pix:0, len:0, bad:'' }, grads = new WeakMap(), pats = new WeakMap(), bitmaps = new WeakMap(), P2D = window.Path2D, faces = [];
  const fail = why => { doc.bad = doc.bad || why; };
  const def = (key, make) => {   // ta sama ścieżka przycinania albo zdjęcie zapisuje się raz
    let id = doc.ids.get(key); if (!id) { id = 'd' + doc.ids.size; doc.ids.set(key, id); const s = make(id); doc.defs.push(s); doc.len += s.length; if (doc.len > PVEC_MAX) fail('rozmiar'); }
    return id;
  };
  const cut = (src, x, y, w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return c; };
  /* obraz → <use> w kwadracie 1 × 1 */
  const image = (c, soft = true) => {
    doc.pix += c.width * c.height; if (doc.pix > PVEC_PIX) { fail('obrazy'); return ''; }
    let url = c.toDataURL('image/png');
    if (c.width * c.height > 40000) {   // nieprzezroczyste zdjęcie: JPEG bywa kilka razy mniejszy
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let full = true; for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) { full = false; break; }
      if (full) { const j = c.toDataURL('image/jpeg', .94); if (j.length < url.length / 2) url = j; }
    }
    return def((soft ? 'i' : 'p') + url, id => `<image id="${id}" width="1" height="1" preserveAspectRatio="none"${soft ? '' : ' style="image-rendering:pixelated"'} href="${url}"/>`);
  };
  const box = (x0, y0, x1, y1) => def(`c${x0},${y0},${x1},${y1}`, id => `<clipPath id="${id}"><path d="M${pvN(x0)} ${pvN(y0)}H${pvN(x1)}V${pvN(y1)}H${pvN(x0)}Z"/></clipPath>`);
  /* treść płótna pomocniczego (grupa, wzór, warstwa z maską) we współrzędnych jego pikseli */
  const content = c => {
    const r = c.pvRec; if (!r || r.dirty) {
      const [x, y, X, Y] = r && r.dirty.length ? r.dirty : [0, 0, c.width, c.height]; if (!(X > x && Y > y)) return '';
      if (doc.bad || doc.pix + (X - x) * (Y - y) > PVEC_PIX) { fail('obrazy'); return ''; }
      const k = cut(c, x, y, X - x, Y - y), d = new Uint32Array(k.getContext('2d').getImageData(0, 0, k.width, k.height).data.buffer), W = k.width; let x0 = W, y0 = -1, x1 = -1, y1 = 0;   // tylko zajęta część, bo warstwa z maską ma rozmiar całej strony
      for (let i = 0; i < d.length; i++) if (d[i] >>> 24) { const px = i % W, py = (i - px) / W; if (px < x0) x0 = px; if (px > x1) x1 = px; if (y0 < 0) y0 = py; y1 = py; }
      if (x1 < 0) return '';
      const part = x0 || y0 || x1 < W - 1 || y1 < k.height - 1 ? cut(k, x0, y0, x1 - x0 + 1, y1 - y0 + 1) : k;
      return `<use href="#${image(part)}" transform="matrix(${part.width} 0 0 ${part.height} ${x + x0} ${y + y0})"/>`;
    }
    return r.out.join('') + '</g>'.repeat(r.open.length);
  };
  function record(ctx) {
    const cv = ctx.canvas, o = {}, r = cv.pvRec = {}; let m = null;
    const init = () => { r.out = []; r.open = []; r.clips = []; r.stack = []; r.path = []; r.dirty = null; m = null; };
    init(); r.init = init;
    const M = () => m || (m = ctx.getTransform());
    const spoil = b => { r.dirty = b && !(r.dirty && !r.dirty.length) ? (r.dirty ? [Math.min(b[0], r.dirty[0]), Math.min(b[1], r.dirty[1]), Math.max(b[2], r.dirty[2]), Math.max(b[3], r.dirty[3])] : b) : []; };   // [] = całe płótno
    const put = (s, clip) => {
      const mode = ctx.globalCompositeOperation;
      if (ctx.filter && ctx.filter !== 'none') return fail('filtr');
      if (mode !== 'source-over' && !PVEC_BLEND.includes(mode)) return spoil();
      if (r.dirty) r.dirty = [];   // rysowanie po działaniach na pikselach: liczy się już tylko obraz płótna
      const want = clip ? [...r.clips, clip] : r.clips; let n = 0;
      if (mode === 'source-over') {
        while (n < want.length && r.open[n] === want[n]) n++;
        s = '</g>'.repeat(r.open.length - n) + want.slice(n).map(c => `<g clip-path="url(#${c})">`).join('') + s; r.open = want;
      } else {   // mieszanie z tłem działa tylko poza grupami przycinania
        s = '</g>'.repeat(r.open.length) + `<g style="mix-blend-mode:${mode}">` + want.map(c => `<g clip-path="url(#${c})">`).join('') + s + '</g>'.repeat(want.length + 1); r.open = [];
      }
      r.out.push(s); doc.len += s.length; if (doc.len > PVEC_MAX) fail('rozmiar');
    };
    const tr = (t, x, y) => [t.a * x + t.c * y + t.e, t.b * x + t.d * y + t.f];
    const add = (list, k, a) => {
      const t = M(), p = []; if (k === 'closePath') { if (list.length) list.push(['Z']); return; }
      if (k === 'rect') { const [x, y, w, h] = a; list.push(['M', ...tr(t, x, y)], ['L', ...tr(t, x + w, y)], ['L', ...tr(t, x + w, y + h)], ['L', ...tr(t, x, y + h)], ['Z']); return; }
      for (let i = 0; i + 1 < a.length; i += 2) p.push(...tr(t, +a[i], +a[i + 1])); if (!p.every(Number.isFinite)) return;
      if (!list.length && k !== 'moveTo') list.push(['M', p[0], p[1]]);
      list.push([k === 'moveTo' ? 'M' : k === 'lineTo' ? 'L' : k === 'bezierCurveTo' ? 'C' : 'Q', ...p]);
    };
    const d = (list, inv) => list.map(c => { if (!inv) return c[0] + c.slice(1).map(pvN).join(' '); const q = []; for (let i = 1; i < c.length; i += 2) q.push(...tr(inv, c[i], c[i + 1]).map(v => +v.toFixed(5))); return c[0] + q.join(' '); }).join('');
    const pathOf = a => { if (!(a[0] instanceof P2D)) return r.path; if (!a[0].pv || a[0].pvBad) { fail('ścieżka'); return []; } const l = []; a[0].pv.forEach(([k, v]) => add(l, k, v)); return l; };
    const ruleOf = a => (typeof a[0] === 'string' ? a[0] : a[1]) === 'evenodd';
    /* kolor, gradient albo wzór jako atrybut */
    const paint = (name, st) => {
      const op = ctx.globalAlpha < 1 ? ` ${name}-opacity="${+ctx.globalAlpha.toFixed(3)}"` : '';
      if (typeof st === 'string') return `${name}="${st}"${op}`;
      const g = grads.get(st); if (g) {
        let { a, stops } = g, t = pvM(M()), body;
        if (a.length === 4) body = ['linearGradient', `x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}"`];
        else { if (a[2] > a[5]) { a = [a[3], a[4], a[5], a[0], a[1], a[2]]; stops = stops.map(([p, c]) => [1 - p, c]).reverse(); } body = ['radialGradient', `cx="${a[3]}" cy="${a[4]}" r="${a[5]}" fx="${a[0]}" fy="${a[1]}" fr="${a[2]}"`]; }
        const s = stops.map(([p, c]) => `<stop offset="${+p.toFixed(5)}" stop-color="${c}"/>`).join('');
        return `${name}="url(#${def('g' + t + body[1] + s, id => `<${body[0]} id="${id}" gradientUnits="userSpaceOnUse" ${body[1]} gradientTransform="${t}">${s}</${body[0]}>`)})"${op}`;
      }
      const p = pats.get(st); if (!p) { fail('wypełnienie'); return ''; }
      const t = pvM(M().multiply(p.m));
      return `${name}="url(#${def('t' + t + p.s, id => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${p.w}" height="${p.h}" patternTransform="${t}">${p.s}</pattern>`)})"${op}`;
    };
    const fill = (l, even) => {
      if (!l.length) return; const st = ctx.fillStyle, p = typeof st === 'object' && pats.get(st), s = d(l);
      if (!p) return put(`<path d="${s}"${even ? ' fill-rule="evenodd"' : ''} ${paint('fill', st)}/>`);
      // wzór: kopie treści przycięte do kształtu, bo wypełnienie wzorem przeglądarka zamienia w druku na piksele
      const t = M().multiply(p.m), inv = t.inverse(), xs = [], ys = []; l.forEach(c => { for (let i = 1; i < c.length; i += 2) { const q = tr(inv, c[i], c[i + 1]); xs.push(q[0]); ys.push(q[1]); } });
      const lim = v => [v.reduce((a, b) => Math.min(a, b), 1e9), v.reduce((a, b) => Math.max(a, b), -1e9)], [x0, x1] = lim(xs), [y0, y1] = lim(ys), rep = p.rep !== 'no-repeat';
      const i0 = rep ? Math.floor(x0 / p.w) : 0, i1 = rep ? Math.ceil(x1 / p.w) : 1, j0 = rep ? Math.floor(y0 / p.h) : 0, j1 = rep ? Math.ceil(y1 / p.h) : 1;
      if (!((i1 - i0) * (j1 - j0) <= PVEC_TILES)) return put(`<path d="${s}"${even ? ' fill-rule="evenodd"' : ''} ${paint('fill', st)}/>`);
      if (!p.s) return;
      const edge = box(0, 0, p.w, p.h), id = def('s' + p.s, n => `<g id="${n}" clip-path="url(#${edge})">${p.s}</g>`); let out = '';
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) out += `<use href="#${id}" x="${i * p.w}" y="${j * p.h}"/>`;
      put(`<g transform="${pvM(t)}"${ctx.globalAlpha < 1 ? ` opacity="${+ctx.globalAlpha.toFixed(3)}"` : ''}>${out}</g>`, def('c' + even + s, n => `<clipPath id="${n}"><path d="${s}"${even ? ' clip-rule="evenodd"' : ''}/></clipPath>`));
    };
    const line = k => `stroke-width="${+(ctx.lineWidth * k).toFixed(4)}"${ctx.lineCap !== 'butt' ? ` stroke-linecap="${ctx.lineCap}"` : ''}${ctx.lineJoin !== 'miter' ? ` stroke-linejoin="${ctx.lineJoin}"` : ` stroke-miterlimit="${ctx.miterLimit}"`}${ctx.getLineDash().length ? ` stroke-dasharray="${ctx.getLineDash().map(v => +(v * k).toFixed(4)).join(' ')}" stroke-dashoffset="${+(ctx.lineDashOffset * k).toFixed(4)}"` : ''}`;
    const stroke = l => {
      if (!l.length) return; const t = M(), k = Math.hypot(t.a, t.b), same = Math.abs(t.a * t.c + t.b * t.d) < 1e-4 * k * k && Math.abs(k - Math.hypot(t.c, t.d)) < 1e-4 * k, st = ctx.strokeStyle;
      if (!k || Math.abs(t.a * t.d - t.b * t.c) < 1e-9) return;
      if (same && typeof st === 'string') return put(`<path d="${d(l)}" fill="none" ${paint('stroke', st)} ${line(k)}/>`);
      if (typeof st !== 'string') { const old = m; m = new DOMMatrix(); const p = paint('stroke', st); m = old; return put(`<path transform="${pvM(t)}" d="${d(l, t.inverse())}" fill="none" ${p} ${line(1)}/>`); }   // gradient liczy się w tym samym układzie co przekształcona ścieżka
      put(`<path transform="${pvM(t)}" d="${d(l, t.inverse())}" fill="none" ${paint('stroke', st)} ${line(1)}/>`);
    };
    const wrap = (k, fn) => { o[k] = ctx[k]; ctx[k] = function (...a) { return fn(a, () => o[k].apply(ctx, a)); }; };
    ['translate', 'scale', 'rotate', 'transform', 'setTransform', 'resetTransform'].forEach(k => wrap(k, (a, go) => { m = null; go(); }));
    wrap('save', (a, go) => { r.stack.push(r.clips); go(); });
    wrap('restore', (a, go) => { if (r.stack.length) r.clips = r.stack.pop(); m = null; go(); });
    wrap('beginPath', (a, go) => { r.path = []; go(); });
    ['moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'rect', 'closePath'].forEach(k => wrap(k, (a, go) => { add(r.path, k, a); go(); }));
    ['arc', 'arcTo', 'ellipse', 'roundRect'].forEach(k => wrap(k, (a, go) => { fail('łuk'); go(); }));
    wrap('clip', (a, go) => {
      const s = d(pathOf(a)), even = ruleOf(a); go();
      r.clips = [...r.clips, def('c' + even + s, id => `<clipPath id="${id}"><path d="${s}"${even ? ' clip-rule="evenodd"' : ''}/></clipPath>`)];
    });
    wrap('fill', (a, go) => { fill(pathOf(a), ruleOf(a)); go(); });
    wrap('stroke', (a, go) => { stroke(pathOf(a)); go(); });
    const rect = a => { const l = []; add(l, 'rect', a); return l; };
    wrap('fillRect', (a, go) => { fill(rect(a), false); go(); });
    wrap('strokeRect', (a, go) => { stroke(rect(a)); go(); });
    wrap('clearRect', (a, go) => {
      go(); const [x, y, w, h] = a, t = M(), [x0, y0] = tr(t, x, y), [x1, y1] = tr(t, x + w, y + h);
      if (x0 <= 0 && y0 <= 0 && x1 >= cv.width && y1 >= cv.height) { r.out = []; r.open = []; r.dirty = null; } else if (r.out.length) spoil();
    });
    wrap('putImageData', (a, go) => { go(); spoil([Math.max(0, a[1]), Math.max(0, a[2]), Math.min(cv.width, a[1] + a[0].width), Math.min(cv.height, a[2] + a[0].height)]); });
    const text = (kind, [s, x, y]) => {   // krój spoza pliku: zwykły tekst; litery z kroju w pliku przychodzą jako ścieżki
      const t = M(), st = ctx[kind + 'Style'], old = m; m = new DOMMatrix(); const p = paint(kind, st); m = old;
      put(`<text transform="${pvM(t)}" x="${pvN(x)}" y="${pvN(y)}" style="font:${esc(ctx.font)};white-space:pre" ${p}${kind === 'stroke' ? ` fill="none" ${line(1)}` : ''}>${esc(s)}</text>`);
    };
    wrap('fillText', (a, go) => { text('fill', a); go(); });
    wrap('strokeText', (a, go) => { text('stroke', a); go(); });
    ['createLinearGradient', 'createRadialGradient'].forEach(k => {
      const f = ctx[k]; ctx[k] = function (...a) { const g = f.apply(ctx, a), e = { a, stops:[] }, s = g.addColorStop; grads.set(g, e); g.addColorStop = (p, c) => { s.call(g, p, c); e.stops.push([p, c]); }; return g; };
    });
    const cp = ctx.createPattern; ctx.createPattern = function (src, rep) {
      const p = cp.call(ctx, src, rep); if (!p) return p; const e = { s:content(src), w:src.width, h:src.height, rep, m:new DOMMatrix() }, f = p.setTransform; pats.set(p, e);
      p.setTransform = t => { f.call(p, t); e.m = DOMMatrix.fromMatrix(t); }; return p;
    };
    wrap('drawImage', (a, go) => {
      const src = a[0], W = src.width, H = src.height, [sx, sy, sw, sh, dx, dy, dw, dh] = a.length > 5 ? a.slice(1) : [0, 0, W, H, a[1], a[2], a.length > 3 ? a[3] : W, a.length > 3 ? a[4] : H];
      const op = ctx.globalAlpha < 1 ? ` opacity="${+ctx.globalAlpha.toFixed(3)}"` : '';
      if (sw > 0 && sh > 0 && dw && dh && !doc.bad) {
        const t = M().translate(dx, dy).scale(dw / sw, dh / sh).translate(-sx, -sy);
        if (src.pvRec) {
          const s = content(src), blend = s.includes('mix-blend-mode') ? ' style="isolation:isolate"' : '';
          if (s) put(`<g transform="${pvM(t)}"${op}${blend}><g clip-path="url(#${box(sx, sy, sx + sw, sy + sh)})">${s}</g></g>`);
        } else {
          const full = !sx && !sy && sw === W && sh === H, soft = ctx.imageSmoothingEnabled !== false || Math.hypot(t.a, t.b) <= 1; let id = full && soft && bitmaps.get(src);
          if (!id) { id = image(cut(src, sx, sy, sw, sh), soft); if (full && soft) bitmaps.set(src, id); }
          put(`<use href="#${id}" transform="${pvM(t.translate(sx, sy).scale(sw, sh))}"${op}/>`);
        }
      }
      go();
    });
    return ctx;
  }
  return {
    record, doc,
    start() { window.Path2D = PvPath2D; }, stop() { window.Path2D = P2D; faces.forEach(f => document.fonts.delete(f)); },
    /* kroje spoza pliku nie mają ścieżek liter: rysuje je system, a SVG wskazuje ten sam krój */
    async font(f) {
      if (f.isType3Font || !f.missingFile) return; f.disableFontFace = false; const s = f.systemFontInfo;
      if (!s || !s.src) return;
      def('f' + s.loadedName, () => `<style>@font-face{font-family:"${s.loadedName}";src:${s.src}${s.style ? `;font-weight:${s.style.weight};font-style:${s.style.style}` : ''}}</style>`);
      const face = new FontFace(s.loadedName, s.src, s.style || {}); document.fonts.add(face); faces.push(face); try { await face.load(); } catch {}   // brak kroju: przeglądarka weźmie zastępczy, tak samo w SVG
    },
    /* gotowy SVG strony; '' = zostaje obraz. Strona z samym zdjęciem (skan) też tu trafia, bo zdjęcie wchodzi bez zmiany rozdzielczości */
    async svg(c) {
      const body = content(c); if (c.pvRec.dirty) fail('piksele'); if (doc.bad) return '';
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="0 0 ${c.width} ${c.height}"><defs>${doc.defs.join('')}</defs>${body}</svg>`, u8 = new TextEncoder().encode(svg);
      let bin = ''; for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode(...u8.subarray(i, i + 32768));
      const url = 'data:image/svg+xml;base64,' + btoa(bin);
      try { doc.diff = await this.compare(c, url); } catch { doc.diff = [255, 1]; }
      if (doc.diff[0] > 60 || doc.diff[1] > .01) { fail('różnica'); return ''; }
      return url;
    },
    /* różnica obu wersji w polach 8 × 8 px karty: [największa, część pól wyraźnie innych] */
    async compare(c, url) {
      const k = 1 / PDF_QUALITY / 2, w = Math.max(1, Math.round(c.width * k)), h = Math.max(1, Math.round(c.height * k)), im = await loadImg(url);
      const px = src => { const g = document.createElement('canvas'); g.width = w; g.height = h; const x = g.getContext('2d', { willReadFrequently:true }); x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(src, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
      const a = px(c), full = document.createElement('canvas'); full.width = c.width; full.height = c.height; full.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const b = px(full); full.width = full.height = 0;   // to samo zmniejszanie po obu stronach
      let max = 0, many = 0, n = 0;
      for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
        const s = [0, 0, 0, 0, 0, 0]; let q = 0; for (let j = y; j < Math.min(h, y + 4); j++) for (let i = x; i < Math.min(w, x + 4); i++, q++) for (let z = 0; z < 3; z++) { s[z] += a[(j * w + i) * 4 + z]; s[z + 3] += b[(j * w + i) * 4 + z]; }
        const v = Math.max(...[0, 1, 2].map(z => Math.abs(s[z] - s[z + 3]) / q)); if (v > max) max = v; if (v > 12) many++; n++;
      }
      return [max, many / n];
    }
  };
}
