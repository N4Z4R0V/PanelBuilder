'use strict';
/* =====================================================================
   ZAPIS OBRAZU: PNG, JPEG, WebP, GIF, BMP (24 bity, 256 / 16 kolorów, 1 bit) i ICO
   PNG / JPEG / WebP koduje przeglądarka (canvas.toBlob); BMP i GIF – własne kodery poniżej.
   JPEG, GIF i BMP nie mają kanału alfa (u nas), więc przezroczyste tło dostają białe.
   ===================================================================== */
const IMG_FORMATS = {
  png:   { ext:'png',  label:'PNG',                   hint:'bez strat' },
  jpeg:  { ext:'jpg',  label:'JPEG',                  hint:'jakość 92%' },
  webp:  { ext:'webp', label:'WebP',                  hint:'jakość 92%' },
  gif:   { ext:'gif',  label:'GIF',                   hint:'256 kolorów, animacja' },
  bmp24: { ext:'bmp',  label:'BMP 24-bitowa',         hint:'16,7 mln kolorów', bits:24 },
  bmp8:  { ext:'bmp',  label:'BMP 256-kolorowa',      hint:'8 bitów', bits:8 },
  bmp4:  { ext:'bmp',  label:'BMP 16-kolorowa',       hint:'4 bity', bits:4 },
  bmp1:  { ext:'bmp',  label:'BMP monochromatyczna',  hint:'1 bit', bits:1 },
  ico:   { ext:'ico',  label:'ICO (ikona)',           hint:'16–256 px' },
};
const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
// standardowa 16-kolorowa paleta Windows (kolejność jak w plikach BMP z Painta)
const PAL16 = ['000000','800000','008000','808000','000080','800080','008080','c0c0c0','808080','ff0000','00ff00','ffff00','0000ff','ff00ff','00ffff','ffffff']
  .map(h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
const PAL2 = [[0, 0, 0], [255, 255, 255]];

const imgScale = () => { const s = localStorage.getItem('panelbuilder_pngscale'); return PNG_SCALES[s] ? s : '2'; };
const canvasBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
// kopia płótna na jednolitym tle (dla formatów bez przezroczystości)
function flatCanvas(c, bg) {
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
  const x = o.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, o.width, o.height); x.drawImage(c, 0, 0); return o;
}

/* Paleta adaptacyjna (median cut): histogram 5 bitów na kanał, ale kolor wynikowy to średnia prawdziwych kolorów w pudełku,
   więc płaskie kolory interfejsu zostają dokładne. Zwraca tablicę [r,g,b] (najwyżej n). */
function medianCut(img, n) {
  const d = img.data, cnt = new Uint32Array(32768), sr = new Float64Array(32768), sg = new Float64Array(32768), sb = new Float64Array(32768);
  const step = Math.max(1, Math.floor(d.length / 4 / 2e6)) * 4;   // najwyżej ~2 mln próbek
  for (let p = 0; p < d.length; p += step) {
    const k = (d[p] >> 3) << 10 | (d[p + 1] >> 3) << 5 | (d[p + 2] >> 3);
    cnt[k]++; sr[k] += d[p]; sg[k] += d[p + 1]; sb[k] += d[p + 2];
  }
  const bins = []; for (let k = 0; k < 32768; k++) if (cnt[k]) bins.push(k);
  const ch = (k, c) => (k >> (10 - c * 5)) & 31;
  const box = list => {
    let lo = [31, 31, 31], hi = [0, 0, 0], n = 0;
    for (const k of list) { n += cnt[k]; for (let c = 0; c < 3; c++) { const v = ch(k, c); if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; } }
    const rg = hi.map((h, c) => h - lo[c]), axis = rg.indexOf(Math.max(...rg));
    return { list, n, axis, range:rg[axis] };
  };
  const boxes = [box(bins)];
  while (boxes.length < n) {
    let bi = -1, best = 0;
    boxes.forEach((b, i) => { const s = b.range * b.n; if (b.list.length > 1 && s > best) { best = s; bi = i; } });
    if (bi < 0) break;
    const b = boxes[bi]; b.list.sort((x, y) => ch(x, b.axis) - ch(y, b.axis));
    let acc = 0, cut = 1; for (let i = 0; i < b.list.length - 1; i++) { acc += cnt[b.list[i]]; if (acc >= b.n / 2) { cut = i + 1; break; } cut = i + 1; }
    boxes.splice(bi, 1, box(b.list.slice(0, cut)), box(b.list.slice(cut)));
  }
  return boxes.map(b => {
    let r = 0, g = 0, bl = 0, m = 0; for (const k of b.list) { r += sr[k]; g += sg[k]; bl += sb[k]; m += cnt[k]; }
    return [Math.round(r / m), Math.round(g / m), Math.round(bl / m)];
  });
}

/* Indeksy palety dla każdego piksela. dither = Floyd–Steinberg (dla 16 kolorów i 1 bitu: oddaje szarości i przejścia).
   Najbliższy kolor jest zapamiętywany dla każdego z 16,7 mln kolorów (tablica 32 MB tworzona raz na zapis; klatki animacji dzielą jedną – memo). */
const paletteMemo = () => new Int16Array(1 << 24).fill(-1);
function paletteIndex(img, pal, dither, memo = paletteMemo()) {
  const w = img.width, h = img.height, d = img.data, out = new Uint8Array(w * h), np = pal.length;
  const near = (r, g, b) => {
    const k = r << 16 | g << 8 | b; let i = memo[k];
    if (i < 0) {
      let bd = Infinity; i = 0;
      for (let j = 0; j < np; j++) { const p = pal[j], dr = r - p[0], dg = g - p[1], db = b - p[2], e = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (e < bd) { bd = e; i = j; } }
      memo[k] = i;
    }
    return i;
  };
  if (!dither) { for (let i = 0, p = 0; i < out.length; i++, p += 4) out[i] = near(d[p], d[p + 1], d[p + 2]); return out; }
  let cur = new Float32Array((w + 2) * 3), nxt = new Float32Array((w + 2) * 3);
  const cl = v => v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4, e = (x + 1) * 3;
      const r = cl(d[p] + cur[e]), g = cl(d[p + 1] + cur[e + 1]), b = cl(d[p + 2] + cur[e + 2]);
      const i = near(r, g, b), q = pal[i]; out[y * w + x] = i;
      const er = r - q[0], eg = g - q[1], eb = b - q[2];
      cur[e + 3] += er * 7 / 16; cur[e + 4] += eg * 7 / 16; cur[e + 5] += eb * 7 / 16;
      nxt[e - 3] += er * 3 / 16; nxt[e - 2] += eg * 3 / 16; nxt[e - 1] += eb * 3 / 16;
      nxt[e] += er * 5 / 16; nxt[e + 1] += eg * 5 / 16; nxt[e + 2] += eb * 5 / 16;
      nxt[e + 3] += er / 16; nxt[e + 4] += eg / 16; nxt[e + 5] += eb / 16;
    }
    const t = cur; cur = nxt; nxt = t; nxt.fill(0);
  }
  return out;
}

/* BMP (BITMAPINFOHEADER, bez kompresji, wiersze od dołu, wyrównane do 4 bajtów). bits: 24 | 8 | 4 | 1 */
function encodeBmp(img, bits, pal, idx, dpi) {
  const w = img.width, h = img.height, nPal = bits <= 8 ? 1 << bits : 0;
  const row = Math.ceil(w * bits / 32) * 4, off = 54 + nPal * 4, size = off + row * h;
  const buf = new ArrayBuffer(size), v = new DataView(buf), u = new Uint8Array(buf), d = img.data, ppm = Math.round((dpi || 96) / .0254);
  u[0] = 0x42; u[1] = 0x4D; v.setUint32(2, size, true); v.setUint32(10, off, true);
  v.setUint32(14, 40, true); v.setInt32(18, w, true); v.setInt32(22, h, true); v.setUint16(26, 1, true); v.setUint16(28, bits, true);
  v.setUint32(30, 0, true); v.setUint32(34, row * h, true); v.setInt32(38, ppm, true); v.setInt32(42, ppm, true); v.setUint32(46, nPal, true); v.setUint32(50, 0, true);
  for (let i = 0; i < nPal; i++) { const p = pal[i] || [0, 0, 0]; u[54 + i * 4] = p[2]; u[55 + i * 4] = p[1]; u[56 + i * 4] = p[0]; }
  for (let y = 0; y < h; y++) {
    const o = off + (h - 1 - y) * row, r0 = y * w;
    if (bits === 24) for (let x = 0, q = o; x < w; x++) { const s = (r0 + x) * 4; u[q++] = d[s + 2]; u[q++] = d[s + 1]; u[q++] = d[s]; }
    else if (bits === 8) u.set(idx.subarray(r0, r0 + w), o);
    else if (bits === 4) for (let x = 0; x < w; x += 2) u[o + (x >> 1)] = idx[r0 + x] << 4 | (x + 1 < w ? idx[r0 + x + 1] : 0);
    else for (let x = 0; x < w; x++) if (idx[r0 + x]) u[o + (x >> 3)] |= 0x80 >> (x & 7);
  }
  return new Blob([buf], { type:'image/bmp' });
}

/* GIF89a: globalna paleta 256 kolorów, kompresja LZW (kody 9–12 bitów, jak w omggif).
   Strumień LZW indeksów palety (bez podziału na podbloki); tablice słownika wspólne dla wszystkich klatek (numer pokolenia zamiast czyszczenia). */
let lzwCode = null, lzwGen = null, lzwG = 0;
function gifLzw(idx) {
  let lz = new Uint8Array(Math.max(1024, idx.length >> 2)), ll = 0, acc = 0, nb = 0;
  const emitByte = b => { if (ll === lz.length) { const n = new Uint8Array(lz.length * 2); n.set(lz); lz = n; } lz[ll++] = b; };
  if (!lzwCode) { lzwCode = new Int16Array(4096 * 256); lzwGen = new Int32Array(4096 * 256); }
  const CLEAR = 256, EOI = 257, code = lzwCode, gen = lzwGen;
  let size = 9, next = 258, g = ++lzwG;
  const emit = c => { acc |= c << nb; nb += size; while (nb >= 8) { emitByte(acc & 255); acc >>>= 8; nb -= 8; } };
  emit(CLEAR);
  let pre = idx[0];
  for (let i = 1; i < idx.length; i++) {
    const k = idx[i], key = pre << 8 | k;
    if (gen[key] === g) { pre = code[key]; continue; }
    emit(pre);
    if (next === 4096) { emit(CLEAR); g = ++lzwG; size = 9; next = 258; }
    else { if (next >= 1 << size) size++; code[key] = next++; gen[key] = g; }
    pre = k;
  }
  emit(pre); emit(EOI); if (nb > 0) emitByte(acc & 255);
  return lz.subarray(0, ll);
}
// zapis pliku GIF: nagłówek + paleta, opcjonalnie pętla (NETSCAPE2.0), klatki { x, y, w, h, lz, delay (setne sekundy) }
function gifFile(w, h, pal, frames, loop) {
  let buf = new Uint8Array(1024 + frames.reduce((a, f) => a + f.lz.length + Math.ceil(f.lz.length / 255) + 32, 0)), len = 0;
  const put = b => { buf[len++] = b; }, put16 = n => { put(n & 255); put(n >> 8 & 255); };
  'GIF89a'.split('').forEach(c => put(c.charCodeAt(0)));
  put16(w); put16(h); put(0xF7); put(0); put(0);                         // globalna paleta 2^8, rozdzielczość 8 bitów
  for (let i = 0; i < 256; i++) { const p = pal[i] || [0, 0, 0]; put(p[0]); put(p[1]); put(p[2]); }
  if (loop) { put(0x21); put(0xFF); put(11); 'NETSCAPE2.0'.split('').forEach(c => put(c.charCodeAt(0))); put(3); put(1); put16(0); put(0); }   // pętla bez końca
  for (const f of frames) {
    if (f.delay != null) { put(0x21); put(0xF9); put(4); put(1 << 2); put16(f.delay); put(0); put(0); }   // klatka zostaje pod następną (tylko zmieniony fragment)
    put(0x2C); put16(f.x); put16(f.y); put16(f.w); put16(f.h); put(0);    // opis obrazu, bez lokalnej palety i przeplotu
    put(8);                                                                // minimalny rozmiar kodu LZW
    for (let i = 0; i < f.lz.length; i += 255) { const n = Math.min(255, f.lz.length - i); put(n); buf.set(f.lz.subarray(i, i + n), len); len += n; }
    put(0);
  }
  put(0x3B);
  return new Blob([buf.subarray(0, len)], { type:'image/gif' });
}
// GIF z jedną klatką
function encodeGif(img, pal, idx) { return gifFile(img.width, img.height, pal, [{ x:0, y:0, w:img.width, h:img.height, lz:gifLzw(idx) }], false); }

/* ICO: kwadratowa ikona w kilku rozmiarach (16–256 px). Panel inny niż kwadrat jest wyśrodkowany na przezroczystym tle.
   Pomniejszanie stopniami po połowie (ostrzejsze małe rozmiary niż jedno duże pomniejszenie).
   256 px zapisany jako PNG, mniejsze jako 32-bitowy BMP z kanałem alfa i maską AND – tak czytają je wszystkie wersje Windows i przeglądarki. */
function iconCanvas(c, n) {
  let cur = c;
  const k = n / Math.max(c.width, c.height);
  while (Math.max(cur.width, cur.height) > 2 * n) {
    const h = document.createElement('canvas'); h.width = Math.max(1, Math.round(cur.width / 2)); h.height = Math.max(1, Math.round(cur.height / 2));
    const x = h.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, h.width, h.height); cur = h;
  }
  const o = document.createElement('canvas'); o.width = o.height = n;
  const x = o.getContext('2d'), dw = c.width * k, dh = c.height * k; x.imageSmoothingQuality = 'high';
  x.drawImage(cur, (n - dw) / 2, (n - dh) / 2, dw, dh);
  return o;
}
function icoDib(img) {
  const n = img.width, d = img.data, mrow = Math.ceil(n / 32) * 4, size = 40 + n * n * 4 + mrow * n;
  const buf = new ArrayBuffer(size), v = new DataView(buf), u = new Uint8Array(buf);
  v.setUint32(0, 40, true); v.setInt32(4, n, true); v.setInt32(8, n * 2, true); v.setUint16(12, 1, true); v.setUint16(14, 32, true);
  v.setUint32(20, n * n * 4 + mrow * n, true);
  for (let y = 0; y < n; y++) {
    const o = 40 + (n - 1 - y) * n * 4, m = 40 + n * n * 4 + (n - 1 - y) * mrow;
    for (let x = 0; x < n; x++) {
      const s = (y * n + x) * 4, q = o + x * 4;
      u[q] = d[s + 2]; u[q + 1] = d[s + 1]; u[q + 2] = d[s]; u[q + 3] = d[s + 3];
      if (!d[s + 3]) u[m + (x >> 3)] |= 0x80 >> (x & 7);   // maska AND: piksel przezroczysty
    }
  }
  return u;
}
async function encodeIco(c, sizes = ICO_SIZES) {
  const parts = [];
  for (const n of sizes) {
    const ic = iconCanvas(c, n);
    parts.push(n >= 256 ? new Uint8Array(await (await canvasBlob(ic, 'image/png')).arrayBuffer()) : icoDib(ic.getContext('2d').getImageData(0, 0, n, n)));
  }
  const head = new Uint8Array(6 + 16 * sizes.length), v = new DataView(head.buffer);
  v.setUint16(2, 1, true); v.setUint16(4, sizes.length, true);
  let off = head.length;
  sizes.forEach((n, i) => {
    const e = 6 + 16 * i; head[e] = n >= 256 ? 0 : n; head[e + 1] = n >= 256 ? 0 : n;   // 0 = 256 px
    v.setUint16(e + 4, 1, true); v.setUint16(e + 6, 32, true); v.setUint32(e + 8, parts[i].length, true); v.setUint32(e + 12, off, true);
    off += parts[i].length;
  });
  return new Blob([head, ...parts], { type:'image/x-icon' });
}

// koduje płótno w wybranym formacie; zwraca Blob albo null (np. przeglądarka bez kodera WebP)
async function encodeImage(c, fmt, dpi) {
  const F = IMG_FORMATS[fmt];
  if (fmt === 'png') return canvasBlob(c, 'image/png');
  if (fmt === 'ico') return encodeIco(c);
  if (fmt === 'webp') { const b = await canvasBlob(c, 'image/webp', .92); return b && b.type === 'image/webp' ? b : null; }
  const flat = flatCanvas(c, '#ffffff');
  if (fmt === 'jpeg') return canvasBlob(flat, 'image/jpeg', .92);
  const img = flat.getContext('2d').getImageData(0, 0, flat.width, flat.height);
  if (fmt === 'gif') { const pal = medianCut(img, 256); return encodeGif(img, pal, paletteIndex(img, pal, false)); }
  if (F.bits === 24) return encodeBmp(img, 24, null, null, dpi);
  const pal = F.bits === 8 ? medianCut(img, 256) : F.bits === 4 ? PAL16 : PAL2;
  return encodeBmp(img, F.bits, pal, paletteIndex(img, pal, F.bits < 8), dpi);
}

/* Animowany GIF z animacji przepływu (biegnące odcinki, kropki, pulsowanie…): pętla smilCycle, klatka co 5/100 s (20 klatek/s), najwyżej 240 klatek
   (dłuższa pętla – rzadsze klatki); klatka najwyżej ok. 1,5 mln pikseli (wybrana skala, w razie potrzeby mniejsza – rozmiar pliku i czas zapisu).
   Paleta wspólna z czterech klatek; każda następna klatka zapisuje tylko prostokąt, który się zmienił (klatka bez zmian wydłuża poprzednią). null = brak animacji. */
async function encodeGifAnim(list, sc) {
  // długi zapis: klatki powstają z kopii, więc edycja i zmiana karty w tym czasie ich nie psują
  const P = structuredClone(panel), E = structuredClone(elements), ids = new Map(E.map(e => [e.id, e])); list = list.map(e => ids.get(e.id) || structuredClone(e));
  const use = fn => { const k = { panel, elements }; panel = P; elements = E; try { return fn(); } finally { panel = k.panel; elements = k.elements; } };
  const W = panel.width, H = panel.height, probe = document.createElement('div');
  probe.innerHTML = list.map(e => controlHtml(e, { exp:true, snap:true, animT:0, pos:'' })).join('');
  const T = smilCycle(probe); if (!(T > 0)) return null;
  const s = Math.min(sc, Math.sqrt(1.5e6 / (W * H)));
  let delay = 5, n = Math.round(T * 100 / delay); if (n > 240) { delay = Math.ceil(T * 100 / 240); n = Math.max(1, Math.round(T * 100 / delay)); }
  const grab = async t => { const { c } = await use(() => phCanvas(list, s, { t, T })), f = flatCanvas(c, '#ffffff'); return f.getContext('2d').getImageData(0, 0, f.width, f.height); };
  const smp = []; for (let k = 0; k < 4; k++) smp.push(await grab(T * k / 4));
  const all = new Uint8ClampedArray(smp.reduce((a, m) => a + m.data.length, 0)); let o = 0; smp.forEach(m => { all.set(m.data, o); o += m.data.length; });
  const pal = medianCut({ data:all }, 256), memo = paletteMemo(), w = smp[0].width, h = smp[0].height, frames = [];
  let prev = null;
  for (let i = 0; i < n; i++) {
    const idx = paletteIndex(i ? await grab(T * i / n) : smp[0], pal, false, memo);
    if (!prev) frames.push({ x:0, y:0, w, h, lz:gifLzw(idx), delay });
    else {
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) { const r = y * w; for (let x = 0; x < w; x++) if (idx[r + x] !== prev[r + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } }
      if (x1 < 0) frames[frames.length - 1].delay += delay;
      else {
        const fw = x1 - x0 + 1, fh = y1 - y0 + 1, sub = new Uint8Array(fw * fh);
        for (let y = 0; y < fh; y++) sub.set(idx.subarray((y0 + y) * w + x0, (y0 + y) * w + x0 + fw), y * fw);
        frames.push({ x:x0, y:y0, w:fw, h:fh, lz:gifLzw(sub), delay });
      }
    }
    prev = idx;
    if (i % 8 === 7) await new Promise(r => setTimeout(r, 0));   // nie blokuje okna przy długim zapisie
  }
  return gifFile(w, h, pal, frames, true);
}

async function exportImage(fmt) {
  const F = IMG_FORMATS[fmt] || IMG_FORMATS.png; fmt = IMG_FORMATS[fmt] ? fmt : 'png';
  try {
    const sc = +imgScale(), list = visibleEls(), base = fileBase();
    if (fmt === 'gif' && list.some(flowOn)) {   // animacje na panelu → animowany GIF
      toast('Przygotowuję animowany GIF…');
      await new Promise(r => setTimeout(r, 30));
      const blob = await encodeGifAnim(list, sc);
      if (blob) { if (await saveBlob(blob, base + '.gif')) toast('Zapisano animowany GIF'); return; }
    }
    const { c, s } = await phCanvas(list, fmt === 'ico' ? 512 / Math.max(panel.width, panel.height) : sc);   // ikona: dłuższy bok 512 px (2× największego rozmiaru), wybrana rozdzielczość nie ma znaczenia
    if (fmt !== 'png' && c.width * c.height > 4e6) toast('Przygotowuję obraz ' + F.label + '…');
    await new Promise(r => setTimeout(r, 30));   // pozwala wyświetlić komunikat przed dłuższym kodowaniem
    const blob = await encodeImage(c, fmt, Math.round(96 * s));
    if (!blob) return toast(fmt === 'webp' ? 'Ta przeglądarka nie umie zapisać WebP – wybierz PNG lub JPEG' : 'Nie udało się wygenerować obrazu ' + F.label);
    if (await saveBlob(blob, base + '.' + F.ext)) toast('Zapisano obraz ' + F.label);
  } catch (err) { console.error(err); toast('Nie udało się wygenerować obrazu ' + F.label); }
}
