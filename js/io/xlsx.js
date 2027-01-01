'use strict';
/* =====================================================================
   EXCEL (.xlsx): arkusz jako wiersze tekstu – takie same, jakie daje csvParse, więc dalej idą tą samą drogą co CSV
   Plik .xlsx to archiwum ZIP z plikami XML. Liczby i daty są w nim surowe (15.06.2026 to 46188), dlatego zapisujemy je według formatu komórki.
   ===================================================================== */
const XL_UNZIP = 60 * 1024 * 1024;   // większy arkusz zawiesiłby kartę; chroni też przed złośliwie spakowanym plikiem
const XL_DATE = { 14:'d', 15:'d', 16:'d', 17:'d', 18:'t', 19:'ts', 20:'t', 21:'ts', 22:'dt', 45:'ts', 46:'e', 47:'ts' };
const XL_FMT = { 1:'0', 2:'0.00', 3:'#,##0', 4:'#,##0.00', 9:'0%', 10:'0.00%', 37:'#,##0', 38:'#,##0', 39:'#,##0.00', 40:'#,##0.00' };

// spis plików w archiwum: nazwa → funkcja, która rozpakowuje treść do tekstu
function zipRead(buf) {
  const u = new Uint8Array(buf), v = new DataView(buf), out = new Map(); let e = u.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('zip');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), o = v.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
    out.set(name, async () => {
      const at = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), raw = u.subarray(at, at + size); if (how === 0) return new TextDecoder().decode(raw);
      if (how !== 8) throw new Error('zip');
      const rd = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), dec = new TextDecoder(); let s = '', n = 0;
      for (;;) { const r = await rd.read(); if (r.done) return s + dec.decode(); n += r.value.length; if (n > XL_UNZIP) { rd.cancel(); throw new Error('big'); } s += dec.decode(r.value, { stream:true }); }
    });
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return out;
}
// część programów dopisuje przedrostek do nazw znaczników (x:row), dlatego szukamy po samej nazwie
const xlAll = (n, tag) => [...n.getElementsByTagNameNS('*', tag)];
const xlText = n => xlAll(n, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');   // rPh: podpowiedzi wymowy w plikach japońskich
const xlCol = ref => { let c = 0; for (const ch of ref) { const k = ch.charCodeAt(0) - 64; if (k < 1 || k > 26) break; c = c * 26 + k; } return c - 1; };

/* Format komórki z zapisu Excela: data, procent, miejsca po przecinku, odstępy tysięcy i waluta. Nieznany = liczba bez zmian. */
function xlFormat(id, code) {
  if (XL_DATE[id]) return { date:XL_DATE[id] };
  const f = String(XL_FMT[id] || code || '').split(';')[0].replace(/\[\$([^\]-]*)[^\]]*\]/g, '"$1"').replace(/\[(?![hms]+\])[^\]]*\]/gi, '').replace(/[_*]./g, '').replace(/([#0?])(?:\\[ ,.\u00A0]|[ \u00A0])(?=##0)/g, '$1,');   // odstęp tysięcy bywa zapisany jako zwykły znak
  if (/\[h+\]/i.test(f)) return { date:/s/i.test(f) ? 'es' : 'e' };   // suma godzin może przekroczyć dobę
  const lit = f.replace(/"([^"]*)"|\\(.)/g, ''), text = s => s.replace(/"([^"]*)"|\\(.)/g, (_, a, b) => a === undefined ? b : a).replace(/[%?]/g, '');
  if (/[ydhs]/i.test(lit) || /^m+$/i.test(lit)) {
    const day = /[yd]/i.test(lit) || /^m+$/i.test(lit), time = /[hs]/i.test(lit);
    return { date:(day ? 'd' : '') + (time ? 't' + (/s/i.test(lit) && !day ? 's' : '') : '') };
  }
  const m = /[#0?](?:[#0?,. ]*[#0?])?/.exec(f.replace(/"[^"]*"|\\./g, s => '\u0001'.repeat(s.length)));   // napisy w cudzysłowie mogą zawierać zera
  if (!m || /[eE@/]/.test(lit) || /[#0?],+(?![#0?])/.test(lit)) return {};
  const [int, dec = ''] = m[0].split('.');
  return { num:true, pct:lit.includes('%'), group:/,/.test(int), min:(dec.match(/0/g) || []).length, max:dec.replace(/[^#0?]/g, '').length, pre:text(f.slice(0, m.index)), post:text(f.slice(m.index + m[0].length)) };
}
function xlShow(n, f, loc, y1904) {
  if (f.date && f.date[0] === 'e' && n >= 0) { const q = Math.round(n * 86400), m = Math.floor(q / 60), two = v => ':' + String(v).padStart(2, '0'); return Math.floor(m / 60) + two(m % 60) + (f.date === 'es' ? two(q % 60) : ''); }   // Excel ucina sekundy, a nie zaokrągla minut
  if (f.date && n >= 0 && n < 2958466) {
    const d = new Date(Math.round((n + (y1904 ? 1462 : n < 60 ? 1 : 0) - 25569) * 86400) * 1000), o = { timeZone:'UTC' };   // Excel liczy nieistniejący 29.02.1900
    const day = f.date[0] === 'd' ? d.toLocaleDateString(loc, { ...o, day:'2-digit', month:'2-digit', year:'numeric' }) : '', t = f.date.includes('t') ? d.toLocaleTimeString(loc, { ...o, hour:'2-digit', minute:'2-digit', hourCycle:'h23', ...(f.date.endsWith('s') ? { second:'2-digit' } : {}) }) : '';
    return [day, t].filter(Boolean).join(' ');
  }
  if (!f.num) { const s = String(Number.isInteger(n) ? n : +n.toPrecision(10)); return loc === 'pl-PL' ? s.replace('.', ',') : s; }   // Excel też skraca długie ułamki do ok. 10 cyfr
  const s = (+(f.pct ? n * 100 : n).toPrecision(15)).toLocaleString(loc, { useGrouping:f.group, minimumFractionDigits:Math.min(f.min, 20), maximumFractionDigits:Math.min(f.max, 20) }) + (f.pct ? '%' : ''), full = (f.pre + s + f.post).trim();
  return isNaN(csvNum(full, loc !== 'pl-PL')) ? s : full;   // jednostka, np. „kg”, zrobiłaby z liczby tekst i wykres by jej nie narysował
}
/* Zwraca widoczne, niepuste arkusze: [{ name, rows }] */
async function xlsxRead(buf) {
  const zip = zipRead(buf), xml = async n => { const g = zip.get(n); if (!g) return null; const d = new DOMParser().parseFromString(await g(), 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error('xml'); return d; };
  const rel = async n => new Map((d => d ? xlAll(d, 'Relationship') : [])(await xml(n)).map(r => [r.getAttribute('Id'), r])), root = [...(await rel('_rels/.rels')).values()].find(r => /\/officeDocument$/.test(r.getAttribute('Type')));
  const book = root ? root.getAttribute('Target').replace(/^\//, '') : 'xl/workbook.xml', dir = book.slice(0, book.lastIndexOf('/') + 1), wb = await xml(book); if (!wb) throw new Error('xlsx');
  const rels = await rel(dir + '_rels/' + book.slice(dir.length) + '.rels'), path = r => { const t = r.getAttribute('Target'); return t[0] === '/' ? t.slice(1) : dir + t; }, part = async k => { const r = [...rels.values()].find(x => x.getAttribute('Type').endsWith('/' + k)); return r ? xml(path(r)) : null; };
  const sst = await part('sharedStrings'), words = sst ? xlAll(sst, 'si').map(xlText) : [], sty = await part('styles'), codes = new Map(sty ? xlAll(sty, 'numFmt').map(n => [n.getAttribute('numFmtId'), n.getAttribute('formatCode')]) : []);
  const xfs = sty && xlAll(sty, 'cellXfs')[0], fmts = xfs ? xlAll(xfs, 'xf').map(x => { const id = x.getAttribute('numFmtId') || '0'; return xlFormat(+id, codes.get(id)); }) : [];
  const pr = xlAll(wb, 'workbookPr')[0], y1904 = !!pr && /^(1|true)$/.test(pr.getAttribute('date1904') || ''), loc = /^en/i.test(panelLoc()) ? 'en-US' : 'pl-PL', out = [];
  const val = c => {
    const t = c.getAttribute('t'), v = xlAll(c, 'v')[0], s = v ? v.textContent : '';
    if (t === 's') return words[+s] || ''; if (t === 'inlineStr') return xlText(c);
    if (t === 'b') return loc === 'pl-PL' ? (s === '1' ? 'PRAWDA' : 'FAŁSZ') : s === '1' ? 'TRUE' : 'FALSE';
    if (t === 'str' || t === 'e' || !s || isNaN(+s)) return s;
    return xlShow(+s, fmts[+c.getAttribute('s') || 0] || {}, loc, y1904);
  };
  for (const sh of xlAll(wb, 'sheet')) {
    if (/hidden/i.test(sh.getAttribute('state') || '')) continue;
    const id = [...sh.attributes].find(a => a.localName === 'id' && a.prefix), r = id && rels.get(id.value), d = r && r.getAttribute('Type').endsWith('/worksheet') ? await xml(path(r)) : null; if (!d) continue;   // arkusz z samym wykresem nie ma komórek
    let nr = -1;
    const rows = xlAll(d, 'row').map(n => { const a = []; let c = -1; nr = n.hasAttribute('r') ? +n.getAttribute('r') - 1 : nr + 1; a.at = nr; xlAll(n, 'c').forEach(k => { const ref = k.getAttribute('r'); c = ref ? xlCol(ref) : c + 1; const x = val(k).trim(); if (x) a[c] = x; }); return a; }).filter(a => a.length);
    if (!rows.length) continue;
    const from = rows.reduce((m, a) => Math.min(m, a.findIndex(x => x)), 1e9), to = rows.reduce((m, a) => Math.max(m, a.length), 0);   // dane często zaczynają się dopiero od kolumny B
    const list = rows.map(a => Array.from({ length:Math.min(to - from, 500) }, (_, i) => a[from + i] || '')); list.us = loc !== 'pl-PL';
    const ms = xlAll(d, 'mergeCell').map(m => { const [a, b] = (m.getAttribute('ref') || '').split(':').map(s => [parseInt(s.replace(/^\D+/, ''), 10) - 1, xlCol(s)]); return b ? [a[0], a[1], b[0] - a[0] + 1, b[1] - a[1] + 1] : null; }).filter(m => m && m.every(v => v >= 0));
    csvMerges(list, ms, rows.map(a => a.at), from); out.push({ name:sh.getAttribute('name') || '', rows:list });
  }
  return out;
}
/* Kilka arkuszy w pliku: pytamy, który wczytać. Obietnica: numer arkusza albo null */
const xlAsk = (file, sheets) => new Promise(res => csvMenu('Który arkusz wczytać?', `<p class="mb-3 break-words text-xs text-ink-400" data-no-i18n>${esc(file)}</p>` + sheets.map((s, i) => csvItem(i, `<span data-no-i18n>${esc(s.name)}</span>`, `<span>${s.rows.length} × ${s.rows[0].length}</span>`)).join(''), k => res(k === null ? null : +k)));
