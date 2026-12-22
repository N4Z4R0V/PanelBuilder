'use strict';
/* =====================================================================
   CSV: wczytywanie danych z pliku do tabeli i wykresu (csvParse, csvNum, csvToTable, csvToChart)
   ===================================================================== */
const CSV_MAX = 5 * 1024 * 1024, CSV_ROWS = 200, CSV_COLS = 30;

// Excel w polskim Windowsie zapisuje CSV w windows-1250, a „Tekst Unicode” w UTF-16; reszta programów w UTF-8
function csvDecode(buf) {
  const b = new Uint8Array(buf), dec = (enc, o) => new TextDecoder(enc, o).decode(b);
  if (b[0] === 0xFF && b[1] === 0xFE) return dec('utf-16le');
  if (b[0] === 0xFE && b[1] === 0xFF) return dec('utf-16be');
  try { return dec('utf-8', { fatal:true }); } catch (_) { return dec('windows-1250'); }
}
// wiersze pliku; pole w cudzysłowie może zawierać separator, podwojony cudzysłów i nową linię
function csvSplit(txt, sep) {
  const rows = [[]]; let v = '', q = false;
  const put = () => { rows[rows.length - 1].push(v); v = ''; };
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i];
    if (q) { if (ch !== '"') v += ch; else if (txt[i + 1] === '"') { v += '"'; i++; } else q = false; }
    else if (ch === '"' && !v.trim()) { q = true; v = ''; }
    else if (ch === sep) put();
    else if (ch === '\n') { put(); rows.push([]); }
    else v += ch;
  }
  put();
  return rows.filter(r => r.some(x => x.trim()));
}
function csvParse(raw) {
  let txt = String(raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'), sep = '';
  const head = /^sep=(.)\n/i.exec(txt); if (head) { sep = head[1]; txt = txt.slice(head[0].length); }
  if (!sep) {   // separator: ten, który daje najwięcej kolumn w jednakowej liczbie; przecinek dziesiętny nie wygra ze średnikiem
    let best = 0; const part = txt.slice(0, 20000);
    [';', '\t', ',', '|'].forEach(s => {
      const n = csvSplit(part, s).slice(0, 20).map(r => r.length), top = n[0] || 1, same = n.filter(x => x === top).length / (n.length || 1), score = top < 2 ? 0 : same * 10 + Math.min(top, 9) / 10;
      if (score > best) { best = score; sep = s; }
    });
  }
  const rows = csvSplit(txt, sep || ';'), nc = Math.max(0, ...rows.map(r => r.length));
  const out = rows.map(r => Array.from({ length:nc }, (_, i) => (r[i] || '').trim()));
  out.us = sep === ',';   // plik dzielony przecinkami ma kropkę dziesiętną, więc „1,234” to tysiąc
  return out;
}
// „1 234,50 zł”, „1,234.50”, „-12%” → liczba; NaN, gdy to nie jest liczba
function csvNum(s, us) {
  let t = String(s).replace(/[\s\u00A0\u202F']/g, '').replace(/^(-?)(?:zł|pln|eur|usd|[€$£])/i, '$1').replace(/(?:zł|pln|eur|usd|[€$£%])$/i, '');
  const c = t.lastIndexOf(','), d = t.lastIndexOf('.');
  if (c >= 0 && d >= 0) t = c > d ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (c >= 0) t = t.indexOf(',') === c && !(us && /^[-+]?\d{1,3},\d{3}$/.test(t)) ? t.replace(',', '.') : t.replace(/,/g, '');
  else if (d >= 0 && t.indexOf('.') !== d) t = /^-?\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : '';   // 01.02.2026 to data
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? parseFloat(t) : NaN;
}
// kolumna z samymi liczbami (puste pola są dozwolone)
const csvIsNum = (rows, c, us) => { const v = rows.map(r => r[c]).filter(Boolean); return v.length > 0 && v.every(x => !isNaN(csvNum(x, us))); };

function csvPick(id, use) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.csv,.tsv,.txt,text/csv,text/plain';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    if (f.size > CSV_MAX) { toast('Plik jest za duży (limit 5 MB)'); return; }
    const rd = new FileReader();
    rd.onerror = () => toast('Nie udało się wczytać pliku');
    rd.onload = () => {
      const x = byId(id); if (!x) return;
      let rows = []; try { const t = csvDecode(rd.result); if (!t.includes('\0')) rows = csvParse(t); } catch (err) { console.error(err); }
      if (!rows.length) { toast('W pliku nie ma danych do wczytania'); return; }
      const msg = use(x, rows); if (!msg) return;
      commit(); refresh(); toast(msg);
    };
    rd.readAsArrayBuffer(f);
  };
  inp.click();
}
/* Zastępuje dane tabeli. Kolory i styl nagłówka zostają; formatowanie pojedynczych komórek i szerokości tylko przy tej samej liczbie kolumn.
   Scalenia znikają zawsze, bo zakryłyby część wczytanych danych. */
function csvToTable(x, all) {
  const rows = all.slice(0, CSV_ROWS).map(r => r.slice(0, CSV_COLS)), old = tblRows(x), nr = rows.length, nc = rows[0].length, cut = all.length > nr || all[0].length > nc;
  const { rh } = tblDims(x), body = rows.length > 1 && x.headerRow !== false ? rows.slice(1) : rows;
  delete x.merges; ui.tc = null;
  if (nc !== old[0].length) { x.cells = {}; delete x.colW; x.colAlign = rows[0].map((_, c) => csvIsNum(body, c) ? 'right' : 'left'); }
  else x.cells = Object.fromEntries(Object.entries(x.cells || {}).filter(([k]) => +k.split(',')[0] < nr));
  x.rows = rows;
  if (nr !== old.length) { delete x.rowH; x.h = Math.round(rh.reduce((s, v) => s + v, 0) / old.length * nr); }
  if (tblLow(x)) tblOp(x, 'fith');
  if (cut) return `Wczytano ${nr} × ${nc} komórek. Plik jest większy – limit to ${CSV_ROWS} wierszy i ${CSV_COLS} kolumn`;
  return x.y + x.h > panel.height ? 'Tabela sięga teraz poza dolną krawędź panelu' : `Wczytano ${nr} × ${nc} komórek`;
}
/* Pierwsza kolumna to etykiety, a każda następna z samymi liczbami to seria. Pierwszy wiersz bez liczb daje nazwy serii. */
function csvToChart(x, all) {
  const one = all[0].length < 2, from = one ? 0 : 1, cols = all[0].map((_, i) => i).slice(from), hasNum = r => cols.some(c => !isNaN(csvNum(r[c])));
  const head = all.length > 1 && !hasNum(all[0]) ? all[0] : null, body = head ? all.slice(1) : all;
  const nums = cols.filter(c => csvIsNum(body, c, all.us)), use = nums.slice(0, CHART_NS), rows = body.slice(0, CHART_ROWS);
  if (!use.length) { toast('W pliku nie ma kolumny z liczbami'); return ''; }
  // dwukropek oddziela w danych etykietę od wartości, więc w samej etykiecie (np. 12:30) zastępuje go podobny znak
  x.data = rows.map((r, i) => (one ? String(i + 1) : (r[0] || String(i + 1)).replace(/\s+/g, ' ').replace(/:/g, '∶')) + ': ' + use.map(c => csvNum(r[c], all.us) || 0).join('; ')).join('\n');
  const vals = rows.flatMap(r => use.map(c => csvNum(r[c], all.us) || 0)), lim = [chartLim(x.axisMin), chartLim(x.axisMax)];
  if ((lim[0] && Math.min(...vals) < +lim[0]) || (lim[1] && Math.max(...vals) > +lim[1])) { delete x.axisMin; delete x.axisMax; }   // stary zakres osi uciąłby nowe dane
  x.chartSeries = head ? use.map(c => head[c].replace(/[;\s]+/g, ' ')).join('; ') : '';
  return body.length > rows.length || nums.length > use.length ? `Wczytano ${rows.length} pozycji i ${use.length} serii. Plik jest większy – wykres mieści ${CHART_ROWS} pozycji i ${CHART_NS} serii` : `Wczytano dane wykresu: pozycje ${rows.length}, serie ${use.length}`;
}
