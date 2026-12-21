'use strict';
/* =====================================================================
   KODY: QR (adres, telefon, Wi-Fi, wizytówka) i kreskowe (EAN-13, Code 128)
   Własne kodery bez bibliotek i internetu. Kod jest zwykłą ścieżką SVG, więc eksport HTML, SVG i PDF pozostaje ostry w każdym rozmiarze.
   ===================================================================== */

/* ---- Koder QR (ISO/IEC 18004, tryb bajtowy UTF-8, wersje 1–40) ---- */
const QR_LV = { L:0, M:1, Q:2, H:3 }, QR_FMT = [1, 0, 3, 2];
const QR_EC = [   // słowa korekcji na blok [poziom][wersja - 1]
  [7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
  [10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
  [13,22,18,26,18,24,18,22,20,24,28,26,24,20,30,24,28,28,26,30,28,30,30,30,30,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
  [17,28,22,16,22,28,26,26,24,28,24,28,22,24,24,30,28,28,26,28,30,24,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30,30]];
const QR_BL = [   // liczba bloków [poziom][wersja - 1]
  [1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25],
  [1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49],
  [1,1,2,2,4,4,6,6,8,8,8,10,12,16,12,17,16,18,21,20,23,23,25,27,29,34,34,35,38,40,43,45,48,51,53,56,59,62,65,68],
  [1,1,2,4,4,4,5,6,8,8,11,11,16,16,18,16,19,21,25,25,25,34,30,32,35,37,40,42,45,48,51,54,57,60,63,66,70,74,77,81]];
const qrRaw = v => { let n = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; } return n; };
const qrCap = (v, l) => Math.floor(qrRaw(v) / 8) - QR_EC[l][v - 1] * QR_BL[l][v - 1];
const qrMul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
function qrRs(data, div) { const r = div.map(() => 0); data.forEach(b => { const f = b ^ r.shift(); r.push(0); div.forEach((d, i) => { r[i] ^= qrMul(d, f); }); }); return r; }
function qrDiv(deg) { const r = Array(deg).fill(0); r[deg - 1] = 1; let root = 1; for (let i = 0; i < deg; i++) { for (let j = 0; j < deg; j++) { r[j] = qrMul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; } root = qrMul(root, 2); } return r; }
const QR_MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
// zwraca macierz [wiersz][kolumna] wartości 0 / 1 albo null, gdy tekst nie mieści się w największym kodzie
function qrMatrix(text, level = 'M') {
  const l = QR_LV[level] ?? 1, bytes = [...new TextEncoder().encode(text)];
  let v = 1; while (v <= 40 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > qrCap(v, l) * 8) v++;
  if (v > 40) return null;
  // strumień bitów: tryb, długość, dane, dopełnienie
  const bits = [], put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }, cap = qrCap(v, l);
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8)); put(0, Math.min(4, cap * 8 - bits.length)); put(0, (8 - bits.length % 8) % 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => a << 1 | b, 0));
  for (let p = 0xec; data.length < cap; p ^= 0xec ^ 0x11) data.push(p);
  // bloki z korekcją błędów i przeplot
  const nb = QR_BL[l][v - 1], ec = QR_EC[l][v - 1], raw = Math.floor(qrRaw(v) / 8), short = nb - raw % nb, len = Math.floor(raw / nb) - ec, div = qrDiv(ec), D = [], E = [];
  for (let i = 0, k = 0; i < nb; i++) { const n = len + (i < short ? 0 : 1), d = data.slice(k, k + n); k += n; D.push(d); E.push(qrRs(d, div)); }
  const all = []; for (let i = 0; i <= len; i++) D.forEach(d => { if (i < d.length) all.push(d[i]); }); for (let i = 0; i < ec; i++) E.forEach(e => all.push(e[i]));
  // wzory stałe
  const N = v * 4 + 17, m = Array.from({ length:N }, () => Array(N).fill(0)), fn = Array.from({ length:N }, () => Array(N).fill(false));
  const set = (x, y, d) => { m[y][x] = d ? 1 : 0; fn[y][x] = true; };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [N - 4, 3], [3, N - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, r = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < N && y >= 0 && y < N) set(x, y, r !== 2 && r !== 4); } });
  if (v > 1) {
    const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, pos = [6]; for (let p = N - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
    pos.forEach((cx, i) => pos.forEach((cy, j) => { if ((!i && !j) || (!i && j === n - 1) || (i === n - 1 && !j)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  }
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const b = v << 12 | r; for (let i = 0; i < 18; i++) { const x = N - 11 + i % 3, y = Math.floor(i / 3); set(x, y, b >>> i & 1); set(y, x, b >>> i & 1); } }
  const format = mask => {
    const d = QR_FMT[l] << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = (d << 10 | r) ^ 0x5412, bit = i => b >>> i & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(N - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, bit(i)); set(8, N - 8, 1);
  };
  format(0);
  // dane zygzakiem od prawego dolnego rogu
  let k = 0;
  for (let right = N - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let s = 0; s < N; s++) for (let j = 0; j < 2; j++) { const x = right - j, y = (right + 1) & 2 ? s : N - 1 - s; if (!fn[y][x] && k < all.length * 8) { m[y][x] = all[k >>> 3] >>> (7 - (k & 7)) & 1; k++; } } }
  const flip = mk => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!fn[y][x] && !QR_MASK[mk](x, y)) m[y][x] ^= 1; };
  // maska o najniższej karze (czytelność dla skanera)
  let best = 0, low = Infinity;
  for (let q = 0; q < 8; q++) { flip(q); format(q); const p = qrPenalty(m, N); if (p < low) { low = p; best = q; } flip(q); }
  flip(best); format(best);
  return m;
}
function qrPenalty(m, N) {
  let p = 0, dark = 0;
  const line = get => { let run = 0, c = -1, s = ''; for (let i = 0; i < N; i++) { const d = get(i); s += d; if (d === c) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else { c = d; run = 1; } } s = '0000' + s + '0000'; for (let i = s.indexOf('1011101'); i >= 0; i = s.indexOf('1011101', i + 1)) { if (s.slice(i - 4, i) === '0000') p += 40; if (s.slice(i + 7, i + 11) === '0000') p += 40; } };
  for (let i = 0; i < N; i++) { line(x => m[i][x]); line(y => m[y][i]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3; }
  return p + (Math.ceil(Math.abs(dark * 20 - N * N * 10) / (N * N)) - 1) * 10;
}

/* Treść kodu QR według rodzaju (telefon, Wi-Fi i wizytówkę rozpoznają aparaty telefonów) */
function qrText(el) {
  const s = k => String(el[k] ?? '').trim();
  if (el.qrKind === 'tel') { const n = s('qrTel').replace(/[^\d+]/g, ''); return n && 'tel:' + n; }
  if (el.qrKind === 'wifi') {
    const q = v => v.replace(/([\\;,":])/g, '\\$1'), enc = ['WEP', 'nopass'].includes(el.qrEnc) ? el.qrEnc : 'WPA', ssid = String(el.qrSsid ?? '');
    return ssid && `WIFI:T:${enc};S:${q(ssid)};${enc === 'nopass' ? '' : `P:${q(String(el.qrPass ?? ''))};`}${el.qrHidden ? 'H:true;' : ''};`;
  }
  if (el.qrKind === 'vcard') {
    const q = v => v.replace(/([\\;,])/g, '\\$1'), nm = s('qrName'), w = nm.split(/\s+/), last = w.length > 1 ? w.pop() : '';
    if (!nm && !s('qrOrg')) return '';
    const row = (k, v) => v ? [k + ':' + q(v)] : [];
    return ['BEGIN:VCARD', 'VERSION:3.0', `N:${q(last)};${q(w.join(' '))};;;`, 'FN:' + q(nm || s('qrOrg')), ...row('ORG', s('qrOrg')), ...row('TITLE', s('qrJob')), ...row('TEL', s('qrPhone')), ...row('EMAIL', s('qrMail')), ...row('URL', s('qrWww')), 'END:VCARD'].join('\r\n');
  }
  return s('qrText');
}

/* ---- Kody kreskowe: ciąg „1” (kreska) i „0” (przerwa) ---- */
const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const eanSum = d => (10 - [...d.slice(0, 12)].reduce((a, c, i) => a + +c * (i % 2 ? 3 : 1), 0) % 10) % 10;
function ean13(v) {
  let d = String(v).replace(/[\s-]/g, '');
  if (!/^\d{12,13}$/.test(d)) return { err:'EAN-13 to 12 lub 13 cyfr' };
  const sum = eanSum(d); if (d.length === 12) d += sum; else if (+d[12] !== sum) return { err:`Błędna cyfra kontrolna: powinno być ${sum}` };
  const inv = s => s.replace(/./g, c => c === '1' ? '0' : '1'), R = c => inv(EAN_L[c]), G = c => [...R(c)].reverse().join('');
  const left = [...d.slice(1, 7)].map((c, i) => EAN_PAR[d[0]][i] === 'L' ? EAN_L[c] : G(c)).join('');
  return { bits:'101' + left + '01010' + [...d.slice(7)].map(R).join('') + '101', text:d };
}
const C128 = '212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112'.split(',');
function code128(v) {
  const s = String(v); if (!s) return { err:'Wpisz treść kodu' };
  if (!/^[\x20-\x7e]+$/.test(s)) return { err:'Code 128 nie obsługuje polskich liter ani znaków specjalnych' };
  if (s.length > 80) return { err:'Za długa treść (maks. 80 znaków)' };
  const run = i => /^\d*/.exec(s.slice(i))[0].length, c = []; let i = 0, set = run(0) >= 4 || (run(0) === s.length && s.length % 2 === 0) ? 'C' : 'B';
  c.push(set === 'C' ? 105 : 104);
  while (i < s.length) {   // zestaw C zapisuje po dwie cyfry w jednym znaku, więc dłuższe liczby dają krótszy kod
    const r = run(i);
    if (set === 'C') { if (r >= 2) { c.push(+s.slice(i, i + 2)); i += 2; } else { set = 'B'; c.push(100); } }
    else if (r % 2 === 0 && r >= (i + r === s.length ? 4 : 6)) { set = 'C'; c.push(99); }
    else c.push(s.charCodeAt(i++) - 32);
  }
  c.push(c.reduce((a, x, n) => a + x * (n || 1), 0) % 103, 106);
  return { bits:c.map(x => [...C128[x]].map((w, n) => (n % 2 ? '0' : '1').repeat(+w)).join('')).join(''), text:s };
}

/* ---- Elementy ---- */
const codeRuns = (row, y, h) => { let d = ''; for (let x = 0; x < row.length; x++) if (+row[x]) { let n = 1; while (+row[x + n]) n++; d += `M${x} ${y}h${n}v${h}h-${n}z`; x += n; } return d; };
const codeMsg = (attrs, st, msg) => `<div${attrs} style="${st}display:flex;align-items:center;justify-content:center;text-align:center;padding:6px;overflow:hidden;font:12px/1.3 'Segoe UI',Arial,sans-serif;color:#b91c1c;">${esc(PB.i18n.t(msg))}</div>`;
const codeHint = msg => `<p class="text-[11px] leading-snug text-amber-400">${msg}</p>`;
const qrCache = new Map();   // element rysuje się przy każdym ruchu myszy, a kod zmienia się rzadko
function qrGet(text, level) {
  const k = level + text; if (qrCache.has(k)) return qrCache.get(k);
  const m = qrMatrix(text, level), r = m && { n:m.length + 8, d:m.map((row, y) => codeRuns(row, y, 1)).join('') };
  if (qrCache.size > 60) qrCache.clear(); qrCache.set(k, r); return r;
}
// skanery wymagają ciemnego kodu na jasnym tle; przezroczyste tło = tło panelu
function codeColorWarn(e) {
  const lum = c => { const h = toHex(c), f = i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(1) + .7152 * f(3) + .0722 * f(5); };
  const bg = e.bgColor === 'transparent' ? panel.bgColor : e.bgColor; if (!bg || bg === 'transparent' || isGradient(bg)) return '';
  return (lum(bg) + .05) / (lum(e.codeColor || '#000000') + .05) < 4 ? codeHint('Za mały kontrast lub jasny kod na ciemnym tle – skaner może go nie odczytać. Najlepiej: ciemny kod na białym tle.') : '';
}

// podpowiedzi i błędy pod polami: odświeżane w trakcie pisania, bez przebudowy inspektora (nie gubi kursora)
function codeHints(e) {
  if (e.type === 'qrcode') {
    const txt = qrText(e), q = txt && qrGet(txt, e.qrLevel);
    return codeColorWarn(e) + (q && (q.n > 110 || Math.min(e.w, e.h) / q.n < 2) ? codeHint('Kod jest bardzo gęsty – powiększ element albo skróć treść, bo telefon może go nie odczytać.') : '');
  }
  const ean = e.codeType !== 'code128', r = (ean ? ean13 : code128)(e.codeValue ?? '');
  return `<p class="text-[11px] leading-snug ${r.err ? 'text-red-400' : 'text-ink-500'}">${r.err || (ean ? 'Cyfra kontrolna (13.) dolicza się sama.' : 'Litery łacińskie, cyfry i znaki z klawiatury.')}</p>` + codeColorWarn(e) +
    (!r.err && barcodeBox(e, r.bits.length, ean).u < 1 ? codeHint('Kreski są bardzo wąskie – poszerz element albo skróć treść.') : '');
}
const codeInfo = e => `<div id="code-info" class="space-y-1.5">${codeHints(e)}</div>`;
document.addEventListener('input', e => {
  if (!e.target.closest('#inspector')) return;
  setTimeout(() => { const n = $('#code-info'), el = selected()[0]; if (n && el && (el.type === 'qrcode' || el.type === 'barcode')) n.innerHTML = codeHints(el); }, 0);   // po zapisaniu wartości przez applyField
});

PB.register('qrcode', {
  name:'Kod QR', pl:'Kod QR (adres, telefon, Wi-Fi, wizytówka)', group:'Dane i obliczenia',
  caps:{ frame:1, editable:false, linkable:1 },
  defaults: { w:140, h:140, qrKind:'text', qrText:'https://example.com', qrLevel:'M', codeColor:'#000000', bgColor:'#ffffff', borderWidth:0, radius:0 },
  render(el, c) {
    const { attrs, common, frame } = c, st = common + frame, txt = qrText(el); if (!txt) return codeMsg(attrs, st, 'Uzupełnij treść kodu QR');
    const q = qrGet(txt, el.qrLevel); if (!q) return codeMsg(attrs, st, 'Za dużo tekstu na jeden kod QR');
    return `<div${attrs} role="img"${el.ariaLabel ? '' : ` aria-label="QR${el.qrKind === 'wifi' || el.qrKind === 'vcard' ? '' : ': ' + esc(txt)}"`} style="${st}overflow:hidden;"><svg viewBox="-4 -4 ${q.n} ${q.n}" style="width:100%;height:100%;display:block" aria-hidden="true"><path fill="${safeColor(el.codeColor, '#000000')}" shape-rendering="crispEdges" d="${q.d}"/></svg></div>`;
  },
  inspector(e, F) {
    const kind = e.qrKind || 'text';
    const body = kind === 'tel' ? F.text('Numer telefonu', 'qrTel', e.qrTel ?? '', { ph:'+48 600 100 200' })
      : kind === 'wifi' ? F.text('Nazwa sieci (SSID)', 'qrSsid', e.qrSsid ?? '') + F.select('Zabezpieczenie', 'qrEnc', e.qrEnc || 'WPA', [['WPA', 'WPA / WPA2 / WPA3'], ['WEP', 'WEP'], ['nopass', 'Bez hasła']]) +
        (e.qrEnc === 'nopass' ? '' : F.text('Hasło sieci', 'qrPass', e.qrPass ?? '')) + F.check('Sieć ukryta', 'qrHidden', e.qrHidden) + '<p class="text-[11px] leading-snug text-ink-500">Hasło jest zapisane w kodzie: odczyta je każdy, kto go zeskanuje lub otworzy plik.</p>'
      : kind === 'vcard' ? F.text('Imię i nazwisko', 'qrName', e.qrName ?? '') + F.text('Firma', 'qrOrg', e.qrOrg ?? '') + F.text('Stanowisko', 'qrJob', e.qrJob ?? '') + F.text('Numer telefonu', 'qrPhone', e.qrPhone ?? '') + F.text('Adres e-mail', 'qrMail', e.qrMail ?? '') + F.text('Strona www', 'qrWww', e.qrWww ?? '')
      : F.area('Adres www lub tekst', 'qrText', e.qrText ?? '', { rows:3, ph:'https://' });
    return F.select('Co zawiera kod', 'qrKind', kind, [['text', 'Adres www lub tekst'], ['tel', 'Telefon'], ['wifi', 'Sieć Wi-Fi'], ['vcard', 'Wizytówka']]) + body +
      F.select('Odporność na uszkodzenia', 'qrLevel', e.qrLevel || 'M', [['L', 'Niska (7%) – najmniej punktów'], ['M', 'Średnia (15%)'], ['Q', 'Wysoka (25%)'], ['H', 'Najwyższa (30%)']]) +
      F.color('Kolor kodu', 'codeColor', e.codeColor || '#000000') + codeInfo(e);
  }
});

PB.register('barcode', {
  name:'Kod kreskowy', pl:'Kod kreskowy (EAN-13, Code 128)', group:'Dane i obliczenia',
  caps:{ frame:1, editable:false, linkable:1 },
  defaults: { w:240, h:110, codeType:'ean13', codeValue:'590123412345', codeText:true, codeColor:'#000000', bgColor:'#ffffff', borderWidth:0, radius:0 },
  render(el, c) {
    const { attrs, common, frame } = c, st = common + frame, ean = el.codeType !== 'code128', r = (ean ? ean13 : code128)(el.codeValue ?? '');
    if (r.err) return codeMsg(attrs, st, r.err);
    const { w, h, u, x0, th, show } = barcodeBox(el, r.bits.length, ean), f = v => +v.toFixed(2), col = safeColor(el.codeColor, '#000000');
    const bar = h - th, guard = ean && show ? th * .45 : 0;   // w EAN kreski skrajne i środkowe są dłuższe
    let d = ''; for (let i = 0; i < r.bits.length; i++) if (r.bits[i] === '1') { let n = 1; while (r.bits[i + n] === '1') n++; const g = i < 3 || (i >= 45 && i < 50) || i >= 92 ? guard : 0; d += `M${f(x0 + i * u)} ${f(4)}h${f(n * u)}v${f(bar - 4 + g)}h-${f(n * u)}z`; i += n; }
    const fs = th * .82, tx = (s, x, len) => `<text x="${f(x)}" y="${f(h - th * .12)}" font-family="'Segoe UI',Arial,sans-serif" font-size="${f(fs)}" text-anchor="middle"${len ? ` textLength="${f(len)}" lengthAdjust="spacingAndGlyphs"` : ''} fill="${col}">${esc(s)}</text>`;
    const txt = !show ? '' : ean ? tx(r.text[0], x0 - 5 * u) + tx(r.text.slice(1, 7), x0 + 24 * u, 38 * u) + tx(r.text.slice(7), x0 + 71 * u, 38 * u) : tx(r.text, w / 2, Math.min(r.bits.length * u, r.text.length * fs * .62));
    return `<div${attrs} role="img"${el.ariaLabel ? '' : ` aria-label="${esc(r.text)}"`} style="${st}overflow:hidden;"><svg viewBox="0 0 ${f(w)} ${f(h)}" style="width:100%;height:100%;display:block" aria-hidden="true"><path fill="${col}" shape-rendering="crispEdges" d="${d}"/>${txt}</svg></div>`;
  },
  inspector(e, F) {
    const ean = e.codeType !== 'code128';
    return F.select('Rodzaj kodu', 'codeType', ean ? 'ean13' : 'code128', [['ean13', 'EAN-13 (towary w sklepach)'], ['code128', 'Code 128 (litery i cyfry)']]) +
      F.text('Treść kodu', 'codeValue', e.codeValue ?? '', { ph:ean ? '590123412345' : 'ABC-1234' }) +
      F.check('Pokaż treść pod kodem', 'codeText', e.codeText !== false) + F.color('Kolor kodu', 'codeColor', e.codeColor || '#000000') + codeInfo(e);
  }
});
// szerokość kreski zaokrąglamy w dół (do 0,5 px, a grubsze do 1 px), bo nierówne kreski utrudniają odczyt; po bokach zostaje wymagany margines
function barcodeBox(el, bits, ean) {
  const bw = 2 * (+el.borderWidth || 0), w = Math.max(20, el.w - bw), h = Math.max(20, el.h - bw), n = bits + (ean ? 18 : 20), raw = w / n;
  const u = raw >= 3 ? Math.floor(raw) : raw >= .5 ? Math.floor(raw * 2) / 2 : raw, show = el.codeText !== false;
  return { w, h, u, show, x0:(w - n * u) / 2 + (ean ? 11 : 10) * u, th:show ? Math.min(h * .3, Math.max(9, u * 9)) : 4 };
}
