'use strict';
/* =====================================================================
   KROJE PISMA DO PDF: wektorowy tekst wymaga dołączenia kroju do pliku. Przeglądarka oddaje kroje z komputera po zgodzie użytkownika
   (queryLocalFonts: Chrome i Edge); do PDF trafiają tylko użyte litery. Krój, którego twórca zabronił osadzać, nie jest dołączany – jego litery wchodzą jako obraz.
   ===================================================================== */
const PDF_ALIAS = { helvetica:'arial', 'helvetica neue':'arial', times:'times new roman', courier:'courier new', 'sans-serif':'arial', serif:'times new roman', monospace:'consolas', 'system-ui':'segoe ui', '-apple-system':'segoe ui', cursive:'comic sans ms', fantasy:'impact' };
const PDF_FALL = ['segoe ui', 'arial', 'segoe ui symbol', 'cambria math', 'segoe ui historic', 'microsoft yahei', 'yu gothic', 'ms gothic', 'malgun gothic', 'simsun', 'noto sans', 'noto sans symbols', 'dejavu sans', 'apple symbols', 'arial unicode ms'];
const pdfWeight = s => { const k = s.toLowerCase().replace(/[\s-]/g, ''); return /thin|hairline/.test(k) ? 100 : /(extra|ultra)light/.test(k) ? 200 : /semilight|demilight/.test(k) ? 350 : /light/.test(k) ? 300 : /medium/.test(k) ? 500 : /(semi|demi)bold/.test(k) ? 600 : /(extra|ultra)bold/.test(k) ? 800 : /black|heavy/.test(k) ? 900 : /bold/.test(k) ? 700 : 400; };

/* tabele pliku TrueType / OpenType; name – krój w zbiorze (.ttc) */
function pdfParseFont(buf, name) {
  const v = new DataView(buf), tag = p => String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3));
  const dir = p => { const t = {}, n = v.getUint16(p + 4); for (let i = 0; i < n; i++) { const q = p + 12 + i * 16; t[tag(q)] = [v.getUint32(q + 8), v.getUint32(q + 12)]; } return t; };
  const psName = t => { if (!t.name) return ''; const p = t.name[0], n = v.getUint16(p + 2), s = p + v.getUint16(p + 4); for (let i = 0; i < n; i++) { const q = p + 6 + i * 12; if (v.getUint16(q + 6) === 6 && v.getUint16(q) === 3) { let o = ''; for (let j = 0; j < v.getUint16(q + 8); j += 2) o += String.fromCharCode(v.getUint16(s + v.getUint16(q + 10) + j)); return o; } } return ''; };
  let t;
  if (tag(0) === 'ttcf') { const all = [...Array(v.getUint32(8)).keys()].map(i => dir(v.getUint32(12 + i * 4))); t = all.find(x => psName(x) === name) || all[0]; } else t = dir(0);
  if (!t.head || !t.hhea || !t.hmtx || !t.maxp || !t.cmap || !(t.glyf || t['CFF '])) return null;
  const o2 = t['OS/2'], fs = o2 ? v.getUint16(o2[0] + 8) & 15 : 0; if (fs === 2) return null;   // osadzanie zabronione przez twórcę kroju
  const upm = v.getUint16(t.head[0] + 18), nh = v.getUint16(t.hhea[0] + 34), count = v.getUint16(t.maxp[0] + 4), S = 1000 / upm;
  // mapa znaków: najpełniejsza tablica Unicode, a dla krojów symbolicznych tablica 3,0
  const cp = t.cmap[0], subs = [...Array(v.getUint16(cp + 2)).keys()].map(i => { const q = cp + 4 + i * 8; return { p:v.getUint16(q), e:v.getUint16(q + 2), o:cp + v.getUint32(q + 4) }; }).map(s => ({ ...s, f:v.getUint16(s.o) }));
  const pick = subs.find(s => s.f === 12 && s.p !== 1) || subs.find(s => s.f === 4 && (s.p === 0 || (s.p === 3 && s.e === 1))) || subs.find(s => s.f === 4), sym = pick && pick.p === 3 && pick.e === 0; if (!pick) return null;
  const f4 = c => { const o = pick.o, n = v.getUint16(o + 6); if (c > 65535) return 0; for (let i = 0; i < n; i += 2) if (v.getUint16(o + 14 + i) >= c) { const st = v.getUint16(o + 16 + n + i); if (st > c) return 0; const d = v.getUint16(o + 16 + n * 2 + i), rp = o + 16 + n * 3 + i, r = v.getUint16(rp); if (!r) return (c + d) & 65535; const g = v.getUint16(rp + r + (c - st) * 2); return g ? (g + d) & 65535 : 0; } return 0; };
  const f12 = c => { let a = 0, b = v.getUint32(pick.o + 12) - 1; while (a <= b) { const m = (a + b) >> 1, q = pick.o + 16 + m * 12; if (c < v.getUint32(q)) b = m - 1; else if (c > v.getUint32(q + 4)) a = m + 1; else return v.getUint32(q + 8) + c - v.getUint32(q); } return 0; };
  const memo = new Map(), glyph = c => { let g = memo.get(c); if (g === undefined) { g = (pick.f === 12 ? f12 : f4)(c); if (!g && sym && c < 256) g = f4(0xf000 + c); memo.set(c, g); } return g; };
  const width = g => v.getUint16(t.hmtx[0] + Math.min(g, nh - 1) * 4) * S, i16 = p => v.getInt16(p) * S;
  return { v, t, upm, count, nh, glyph, width, ttf:!!t.glyf, vari:!!t.fvar, wght:o2 ? v.getUint16(o2[0] + 4) : 400, bbox:[36, 38, 40, 42].map(o => i16(t.head[0] + o)), asc:i16(t.hhea[0] + 4), desc:i16(t.hhea[0] + 6), under:t.post ? [i16(t.post[0] + 8), i16(t.post[0] + 10)] : [-100, 50], angle:t.post ? v.getInt32(t.post[0] + 4) / 65536 : 0 };
}
/* plik kroju z samymi użytymi literami; numery liter zostają bez zmian, więc reszta tabel jest po prostu wyzerowana i dobrze się pakuje */
function pdfSubset(f, used, cmap) {
  const { v, t } = f, all = new Uint8Array(v.buffer); if (!f.ttf) { const [o, n] = t['CFF ']; return all.slice(o, o + n); }
  const long = v.getInt16(t.head[0] + 50) === 1, at = g => t.glyf[0] + (long ? v.getUint32(t.loca[0] + g * 4) : v.getUint16(t.loca[0] + g * 2) * 2);
  const keep = new Set([0, ...used]), todo = [...keep];
  while (todo.length) {   // litera złożona (np. ż = z + kropka) potrzebuje swoich części
    const g = todo.pop(), p = at(g); if (at(g + 1) - p < 10 || v.getInt16(p) >= 0) continue;
    for (let q = p + 10, fl = 32; fl & 32;) { fl = v.getUint16(q); const k = v.getUint16(q + 2); if (!keep.has(k)) { keep.add(k); todo.push(k); } q += 4 + (fl & 1 ? 4 : 2) + (fl & 8 ? 2 : fl & 64 ? 4 : fl & 128 ? 8 : 0); }
  }
  const loca = new DataView(new ArrayBuffer((f.count + 1) * 4)), parts = []; let len = 0;
  for (let g = 0; g < f.count; g++) { loca.setUint32(g * 4, len); if (keep.has(g)) { const a = at(g), b = at(g + 1); if (b > a) { parts.push([len, all.subarray(a, b)]); len += (b - a + 3) & ~3; } } }
  loca.setUint32(f.count * 4, len); const glyf = new Uint8Array(len); parts.forEach(([o, d]) => glyf.set(d, o));
  const hmtx = all.slice(t.hmtx[0], t.hmtx[0] + t.hmtx[1]); for (let g = 0; g < f.nh - 1; g++) if (!keep.has(g)) hmtx.fill(0, g * 4, g * 4 + 4);
  const head = all.slice(t.head[0], t.head[0] + t.head[1]), hd = new DataView(head.buffer); hd.setInt16(50, 1); hd.setUint32(8, 0);
  const T = { glyf, head, hmtx, loca:new Uint8Array(loca.buffer) }; ['cvt ', 'fpgm', 'hhea', 'maxp', 'prep'].forEach(k => { if (t[k]) T[k] = all.subarray(t[k][0], t[k][0] + t[k][1]); }); if (cmap) T.cmap = cmap;
  const keys = Object.keys(T).sort(), n = keys.length, size = 12 + n * 16 + keys.reduce((s, k) => s + ((T[k].length + 3) & ~3), 0), out = new Uint8Array(size), d = new DataView(out.buffer), e = Math.floor(Math.log2(n));
  d.setUint32(0, 0x10000); d.setUint16(4, n); d.setUint16(6, 16 << e); d.setUint16(8, e); d.setUint16(10, n * 16 - (16 << e));
  const sum = (o, l) => { let s = 0; for (let i = 0; i < l; i += 4) s = (s + d.getUint32(o + i)) >>> 0; return s; };
  let o = 12 + n * 16, hp = 0; keys.forEach((k, i) => { const q = 12 + i * 16, l = (T[k].length + 3) & ~3; out.set(T[k], o); for (let j = 0; j < 4; j++) out[q + j] = k.charCodeAt(j); d.setUint32(q + 4, sum(o, l)); d.setUint32(q + 8, o); d.setUint32(q + 12, T[k].length); if (k === 'head') hp = o; o += l; });
  d.setUint32(hp + 8, (0xb1b0afba - sum(0, size)) >>> 0); return out;
}
/* spis krojów komputera; null = przeglądarka ich nie oddaje albo użytkownik odmówił */
let pdfFontList = null;
async function pdfFontBook() {
  if (!window.queryLocalFonts) return null;
  if (!pdfFontList) { let l = []; try { l = await window.queryLocalFonts(); } catch { return null; } if (!l.length) return null; pdfFontList = l; }
  const fams = {}, faces = new Map(), alias = {}, low = s => String(s).toLowerCase().trim();
  pdfFontList.forEach(f => { (fams[low(f.family)] = fams[low(f.family)] || []).push(f); });
  fontBook().forEach(([n, l]) => { fams[low(n)] = l; });   // kroje wczytane z pliku
  const load = fd => { if (!faces.has(fd)) faces.set(fd, (async () => { if (fd.packed) return null; try { const f = pdfParseFont(await (await fd.blob()).arrayBuffer(), fd.postscriptName); if (f) { f.name = fd.postscriptName; f.used = new Map(); f.regular = /^(regular|text|display|small)?$/i.test(fd.style); } return f; } catch (err) { console.error(err); return null; } })()); return faces.get(fd); };
  /* wybór odmiany jak w CSS; fake = pogrubienie lub pochylenie, które przeglądarka dorabia sama */
  const match = (fam, w, it) => {
    const all = fams[fam]; if (!all) return null; const st = f => low(f.style), wide = all.filter(f => !/narrow|condensed/.test(st(f))), set = wide.length ? wide : all;
    const sl = f => /italic|oblique/.test(st(f)), side = set.filter(f => sl(f) === it), pool = side.length ? side : set;
    const rank = f => { const k = pdfWeight(f.style); return k === w ? 0 : w > 500 ? (k > w ? k - w : 1000 + w - k) : w >= 400 ? (k > w && k <= 500 ? k - w : k < w ? 1000 + w - k : 2000 + k - w) : (k < w ? w - k : 1000 + k - w); };
    const f = pool.slice().sort((a, b) => rank(a) - rank(b))[0]; return { fd:f, bold:w >= 600 && pdfWeight(f.style) < 600, slant:it && !sl(f) };
  };
  return {
    faces, load,
    /* krój z @font-face w pliku SVG (grafika z PDF): local(nazwa) */
    alias(name, src) { const l = [...src.matchAll(/local\(["']?([^)"']+)["']?\)/g)].map(m => low(m[1])); const f = pdfFontList.find(k => l.some(n => [k.fullName, k.postscriptName, k.family + ' ' + k.style, /^regular$/i.test(k.style) ? k.family : ''].some(x => low(x) === n))); if (f) alias[low(name)] = f; },
    /* kolejne kroje do wypróbowania dla napisu */
    stack(css, w, it) {
      const names = css.split(',').map(s => low(s.replace(/["']/g, ''))), out = [];
      [...names, ...PDF_FALL].forEach(n => { const m = alias[n] ? { fd:alias[n], bold:false, slant:false } : match(fams[n] ? n : PDF_ALIAS[n] || n, w, it); if (m && !out.some(x => x.fd === m.fd)) out.push(m); });
      return out;
    }
  };
}
