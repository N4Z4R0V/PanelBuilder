'use strict';
/* =====================================================================
   CSV i Excel (js/io/xlsx.js): wczytywanie danych z jednego lub kilku plików do tabeli i wykresu (csvParse, csvNum, csvJoin, csvToTable, csvToChart, csvCount)
   oraz zapis tabeli do CSV (csvText, csvSave)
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
function csvSplit(txt, sep, all) {   // all: zostaw też puste wiersze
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
  return all ? rows : rows.filter(r => r.some(x => x.trim()));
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
  const out = rows.map(r => Array.from({ length:nc }, (_, i) => (r[i] || '').trim().replace(/^'(?=[+\-@])/, '')));   // apostrof dodaje csvText, żeby arkusz nie wziął tekstu za formułę
  out.us = sep === ',';   // plik dzielony przecinkami ma kropkę dziesiętną, więc „1,234” to tysiąc
  return out;
}
/* Tabela jako tekst CSV. Zamiast formuł są ich wyniki, bo po wczytaniu do arkusza odwołania do pól formularza nic by nie znaczyły.
   Kwoty idą bez waluty i odstępów, żeby arkusz widział w nich liczby.
   Średnik albo przecinek zależy od języka panelu, tak jak w pliku z odpowiedziami: tego oczekuje Excel w danym kraju. */
function csvText(x) {
  const rows = tblRows(x), fx = tblCalc(x, rows, s => s.replace(/^cur,(\d),1,.*/, 'num,$1,0,').replace(/^(num|pct),(\d),1/, '$1,$2,0')), sep = (1.1).toLocaleString(panelLoc()).includes(',') ? ';' : ',';
  const cell = v => {
    v = v.replace(/[\u00a0\u202f]/g, ' ').replace(/^\u2212(?=\d)/, '-');   // Excel nie rozpoznaje liczby z twardą spacją ani z typograficznym minusem
    if (/^[=@\t\r]/.test(v) || (/^[+\-]./.test(v) && !/^[+\-][\d\s.,()\-]+$/.test(v) && isNaN(csvNum(v)))) v = "'" + v;   // arkusz nie może uruchomić tekstu jako formuły
    return v.includes(sep) || /["\r\n]|^\s|\s$/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  return '\ufeff' + rows.map((r, i) => r.map((v, c) => cell(fx[i][c] ?? v)).join(sep)).join('\r\n') + '\r\n';   // znacznik na początku: bez niego Excel psuje polskie znaki
}
async function csvSave(x) {
  try { if (await saveBlob(new Blob([csvText(x)], { type:'text/csv' }), fileBase() + '-' + PB.i18n.t('tabela') + '.csv')) toast('Zapisano tabelę do pliku CSV'); }
  catch (err) { console.error(err); toast('Nie udało się zapisać pliku'); }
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

/* Kilka plików w jeden, np. odpowiedzi z formularza: każda osoba ma osobny plik z nagłówkiem i jednym wierszem.
   Kolumny łączą się po nazwach, więc pliki mogą mieć je w innej kolejności; pliki bez nagłówków są doklejane jeden pod drugim. */
function csvJoin(list) {
  if (list.length < 2) return list[0] || [];
  const mix = list.some(f => f.us) && list.some(f => !f.us);   // pliki z polskiej i angielskiej strony: jeden zapis liczb
  if (mix) list = list.map(f => f.us ? f.map(r => r.map(v => /^[-+]?(\d+|\d{1,3}(,\d{3})+)\.\d+$/.test(v) ? v.replace(/,/g, '').replace('.', ',') : v)) : f);
  const text = r => r.some(Boolean) && r.every(v => isNaN(csvNum(v))), same = list.every(f => f[0].join('\n') === list[0][0].join('\n'));
  const keys = r => { const n = {}; return r.map(v => { const k = v.toLowerCase(); n[k] = (n[k] || 0) + 1; return k + '\n' + n[k]; }); };   // druga kolumna o tej samej nazwie to osobna kolumna
  const K = list.map(f => keys(f[0])), named = v => v[0] !== '\n', meet = K.some((k, i) => K.slice(0, i).some(p => p.some(v => named(v) && k.includes(v))));
  const byName = same ? list.some(f => f.length > 1) : list.every(f => text(f[0])) && (meet || list.some(f => f[0].length !== list[0][0].length));
  let out;
  if (byName) {
    const at = new Map(), head = [];
    list.forEach((f, i) => K[i].forEach((k, c) => { if (!at.has(k)) { at.set(k, head.length); head.push(f[0][c]); } }));
    out = [head, ...list.flatMap((f, i) => f.slice(1).map(r => { const row = Array(head.length).fill(''); r.forEach((v, c) => { row[at.get(K[i][c])] = v; }); return row; }))];
  } else { const nc = Math.max(...list.map(f => f[0].length)); out = list.flatMap(f => f.map(r => Array.from({ length:nc }, (_, c) => r[c] || ''))); }
  out.us = !mix && !!list[0].us; out.head = byName; out.files = list.length;
  return out;
}
// null = użytkownik zrezygnował z wyboru arkusza
async function csvReadAll(files) {
  const list = []; let big = 0, bad = 0, old = 0, pick = null;
  for (const f of [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric:true }))) {   // nazwy plików z odpowiedziami mają datę i godzinę
    if (f.size > CSV_MAX) { big++; continue; }
    let rows = [];
    try {
      const buf = await f.arrayBuffer(), sig = buf.byteLength > 3 ? new DataView(buf).getUint32(0) : 0;   // o rodzaju pliku decyduje treść, bo rozszerzenie bywa zmienione
      if (sig === 0xD0CF11E0) { old++; continue; }   // stary .xls albo .xlsx z hasłem
      if (sig === 0x504B0304) {
        const S = await xlsxRead(buf); let i = S.length > 1 ? S.findIndex(s => s.name === pick) : 0;   // kolejne pliki o takim samym układzie nie pytają drugi raz
        if (i < 0) { i = await xlAsk(f.name, S); if (i === null) return null; pick = S[i].name; }
        if (S.length) rows = S[i].rows;
      } else { const t = csvDecode(buf); if (!t.includes('\0')) rows = csvParse(t); }
    } catch (err) { if (err.message === 'big') big++; else bad++; console.error(err); }
    if (rows.length) list.push(rows);
  }
  return { list, big, bad, old };
}
function csvPick(id, use) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = '.csv,.tsv,.txt,.xlsx,.xlsm,.xls,text/csv,text/plain';
  inp.onchange = () => { if (inp.files.length) csvLoad(id, inp.files, use); };
  inp.click();
}
async function csvLoad(id, files, use) {
  const n = files.length, got = await csvReadAll(files); if (!got) return;
  const { list, big, bad, old } = got;
  if (!list.length) { toast(old ? 'Ten plik ma stary format .xls albo hasło. Zapisz go w Excelu jako .xlsx bez hasła' : big ? 'Plik jest za duży (limit 5 MB)' : bad ? 'Nie udało się wczytać pliku' : 'W pliku nie ma danych do wczytania'); return; }
  const x = id === null ? null : byId(id); if (id !== null && !x) return;   // null: tabela dopiero powstanie
  const rows = csvJoin(list); rows.miss = n - list.length; rows.files = list.length;
  csvDone(use(x, rows), rows);
}
function csvDone(msg, rows) {
  if (!msg) return;
  commit(); refresh();
  const m = /^Wczytano (\d+ × \d+) komórek$/.exec(msg);
  toast(rows.miss ? `Połączono pliki: ${rows.files} z ${rows.files + rows.miss}. Pozostałe są puste, za duże lub nieczytelne` : rows.files > 1 && m ? `Połączono pliki: ${rows.files}. Tabela ma ${m[1]} komórek` : msg);
}
/* Scalenia arkusza jako list.merges = [[wiersz, kolumna, wierszy, kolumn]] we współrzędnych wczytanych danych. ms – to samo w arkuszu,
   at – numery wierszy arkusza, które zostały (puste są pomijane), from – pierwsza kolumna z danymi. */
function csvMerges(list, ms, at, from) {
  const nc = list[0].length, top = at.slice(0, CSV_ROWS), out = [];
  ms.forEach(([r, c, rs, cs]) => {
    const a = top.findIndex(n => n >= r && n < r + rs); if (a < 0) return; let b = a; while (b < top.length && top[b] < r + rs) b++;
    const c1 = Math.max(0, c - from), c2 = Math.min(nc, c - from + cs); if (c2 > c1 && (b - a) * (c2 - c1) > 1) out.push([a, c1, b - a, c2 - c1]);
  });
  if (out.length) list.merges = out;
}
// wiersze pod nagłówkiem; nagłówek ze scalonymi komórkami ma zwykle kilka pięter (tytuł, grupy kolumn, a pod nimi nazwy), więc kończy go dopiero wiersz z liczbą
function csvBody(all, rows) {
  if (!(all.merges || []).some(m => m[0] === 0)) return rows.slice(1);
  const i = rows.findIndex((r, k) => k > 0 && r.some(v => !isNaN(csvNum(v, all.us)))); return rows.slice(i > 0 && i < 5 ? i : 1);
}
/* Zastępuje dane tabeli. Kolory i styl nagłówka zostają; formatowanie pojedynczych komórek i szerokości tylko przy tej samej liczbie kolumn.
   Dawne scalenia znikają zawsze, bo zakryłyby część wczytanych danych; zostają te z arkusza (all.merges). */
function csvToTable(x, all) {
  const rows = all.slice(0, CSV_ROWS).map(r => r.slice(0, CSV_COLS)), old = tblRows(x), nr = rows.length, nc = rows[0].length, cut = all.length > nr || all[0].length > nc;
  const { rh } = tblDims(x), body = rows.length > 1 && x.headerRow !== false ? csvBody(all, rows) : rows;
  delete x.merges; ui.tc = null;
  if (nc !== old[0].length) { x.cells = {}; delete x.colW; x.colAlign = rows[0].map((_, c) => csvIsNum(body, c) ? 'right' : 'left'); }
  else x.cells = Object.fromEntries(Object.entries(x.cells || {}).filter(([k]) => +k.split(',')[0] < nr));
  x.rows = rows;
  if (all.merges) {
    tblSetMerges(x, all.merges.filter(([r, c]) => r < nr && c < nc).map(([r, c, rs, cs]) => ({ r, c, rs:Math.min(rs, nr - r), cs:Math.min(cs, nc - c) }))); x.rows = tblRows(x);
    tblMergesOf(x).forEach(m => { const k = m.r + ',' + m.c; if (m.cs > 1) x.cells[k] = { a:'center', ...x.cells[k] }; });   // „Scal i wyśrodkuj” to w Excelu zwykły sposób scalania w poziomie
  }
  if (nr !== old.length) { delete x.rowH; x.h = Math.round(rh.reduce((s, v) => s + v, 0) / old.length * nr); }
  if (tblLow(x)) tblOp(x, 'fith');
  if (cut) return `Wczytano ${nr} × ${nc} komórek. Plik jest większy – limit to ${CSV_ROWS} wierszy i ${CSV_COLS} kolumn`;
  return x.y + x.h > panel.height ? 'Tabela sięga teraz poza dolną krawędź panelu' : `Wczytano ${nr} × ${nc} komórek`;
}
/* Nowa tabela z danych wklejonych (Ctrl+V po skopiowaniu w Excelu) albo upuszczonych jako plik. Szerokości kolumn są dobrane do tekstu.
   Na pustym panelu powiększa się sam panel, a na zajętym tabela mieści się w jego szerokości. at = miejsce upuszczenia (środek tabeli). */
function csvNewTable(all, at) {
  const top = all.slice(0, CSV_ROWS), head = csvHead(all), body = head ? csvBody(all, top) : top, nc = Math.min(all[0].length, CSV_COLS), empty = !elements.length, gap = 20;
  const wide = new Set((all.merges || []).filter(m => m[3] > 1).map(m => m[0] + ',' + m[1]));   // tekst scalonej komórki ma miejsce w kilku kolumnach, więc nie poszerza pierwszej
  const cw = Array.from({ length:nc }, (_, c) => clamp(Math.max(...top.map((r, i) => wide.has(i + ',' + c) ? 0 : Math.max(...String(r[c] || '').split('\n').map(s => s.length)))) * 7.5 + 24, 56, 260));
  const x = mk('table', { rows:[all[0].slice(0, nc)], w:Math.round(Math.max(120, Math.min(cw.reduce((s, v) => s + v, 0), empty ? 1400 : panel.width * .95))), h:34, colW:cw, headerRow:head, colAlign:cw.map((_, c) => csvIsNum(body, c, all.us) ? 'right' : 'left') });
  const msg = csvToTable(x, all);
  if (empty) { panel.width = clamp(Math.max(panel.width, x.w + 2 * gap), 1, 3840); panel.height = clamp(Math.max(panel.height, x.h + 2 * gap), 1, 3840); x.x = x.y = gap; }
  else { x.x = Math.max(0, Math.round((at ? at.x : panel.width / 2) - x.w / 2)); x.y = Math.max(0, Math.round((at ? at.y : panel.height / 2) - x.h / 2)); if (at) x.x = Math.max(0, Math.min(x.x, panel.width - x.w)); }
  ui.tool = 'select'; ui.region = null; elements.push(x); setSel([x.id]); if (empty) fitZoom();
  return x.y + x.h > panel.height && !/limit/.test(msg) ? 'Tabela sięga teraz poza dolną krawędź panelu' : msg;
}
const csvDrop = (files, at) => csvLoad(null, files, (_, rows) => csvNewTable(rows, at));
/* Tabela HTML ze scalonymi komórkami jako wiersze z list.merges; null, gdy scaleń nie ma. Tylko wtedy czytamy HTML, bo zwykły tekst ze schowka
   mówi o scaleniach za mało, a przeglądarki pomijają w nim zakryte pola. Excel zapisuje jako colspan także tekst, który wystaje na puste komórki obok – to nie scalenie. */
function csvHtml(t) {
  const grid = [], ms = [], num = (td, k) => clamp(parseInt(td.getAttribute(k), 10) || 1, 1, 1000);
  [...t.rows].forEach((tr, r) => {
    const g = grid[r] = grid[r] || []; let c = 0;
    [...tr.cells].forEach(td => {
      while (g[c] !== undefined) c++;
      const cs = num(td, 'colspan'), rs = Math.min(num(td, 'rowspan'), t.rows.length - r), at = td.getAttributeNames(), fake = /mso-ignore:\s*(colspan|rowspan)/i.test(td.getAttribute('style') || '') || (cs > 1 && /^xl\d/.test(td.className) && at.indexOf('class') < at.indexOf('colspan'));   // bez dopisku mso-ignore zdradza go tylko kolejność: scalenie Excel zapisuje przed klasą
      td.querySelectorAll('br').forEach(n => n.replaceWith('\u0001')); td.querySelectorAll('p + p, div + div').forEach(n => n.prepend('\u0001'));
      for (let i = 0; i < rs; i++) { const h = grid[r + i] = grid[r + i] || []; for (let j = 0; j < cs; j++) h[c + j] = ''; }
      g[c] = td.textContent.replace(/[ \t\n\r]+/g, ' ').replace(/ ?\u0001 ?/g, '\n').trim();
      if (!fake && rs * cs > 1) ms.push([r, c, rs, cs]); c += cs;
    });
  });
  const at = grid.map((_, i) => i).filter(i => grid[i].some(Boolean)); if (!ms.length || !at.length) return null;
  const nc = Math.max(...at.map(i => grid[i].length)), list = at.map(i => Array.from({ length:nc }, (_, c) => grid[i][c] || '')); csvMerges(list, ms, at, 0);
  return list.merges ? list : null;
}
/* Komórki ze schowka (Excel, Arkusze Google, LibreOffice, tabela ze strony) jako wiersze; null, gdy to nie jest sama tabela – np. artykuł z tabelą w środku. */
function csvClip(html, text) {
  text = String(text || '').replace(/\r\n?/g, '\n').replace(/\n+$/, ''); if (!text.trim()) return null;
  let merged = null;
  if (html) {
    const b = new DOMParser().parseFromString(html, 'text/html').body; b.querySelectorAll('style, script, title').forEach(n => n.remove());
    const t = b.querySelectorAll('table'); if (t.length !== 1) return null;
    merged = csvHtml(t[0]);
    t[0].remove(); if (b.textContent.trim() || b.querySelector('img')) return null;
  }
  if (merged) { merged.us = /^en/i.test(panelLoc()); return merged; }
  const rows = csvSplit(text, '\t'), n = rows.length ? rows[0].length : 0;
  if (!n || (!html && (n < 2 || rows.some(r => r.length !== n)))) return null;   // zwykły tekst z tabulatorem to jeszcze nie tabela
  const nc = Math.max(...rows.map(r => r.length)); if (rows.length * nc < 2) return null;
  const out = rows.map(r => Array.from({ length:nc }, (_, i) => (r[i] || '').trim())); out.us = /^en/i.test(panelLoc()); return out;
}
function csvPaste(rows) {
  const x = ui.tc && selIds.length === 1 && ui.tc.id === selIds[0] ? selected()[0] : null;
  if (x && x.type === 'table' && !isLock(x)) tblPaste(x, ui.tc.r1, ui.tc.c1, rows);   // zaznaczona komórka: dane trafiają do tabeli od tego miejsca
  else csvDone(csvNewTable(rows), rows);
}
/* Pierwsza kolumna to etykiety, a każda następna z samymi liczbami to seria. Pierwszy wiersz bez liczb daje nazwy serii. */
function csvToChart(x, all) {
  const one = all[0].length < 2, from = one ? 0 : 1, cols = all[0].map((_, i) => i).slice(from), hasNum = r => cols.some(c => !isNaN(csvNum(r[c])));
  const head = all.head || (all.length > 1 && !hasNum(all[0])) ? all[0] : null, body = head ? all.slice(1) : all;
  const nums = cols.filter(c => csvIsNum(body, c, all.us)), use = nums.slice(0, CHART_NS), rows = body.slice(0, CHART_ROWS);
  if (!use.length) { toast('W pliku nie ma kolumny z liczbami'); return ''; }
  // dwukropek oddziela w danych etykietę od wartości, więc w samej etykiecie (np. 12:30) zastępuje go podobny znak
  x.data = rows.map((r, i) => (one ? String(i + 1) : (r[0] || String(i + 1)).replace(/\s+/g, ' ').replace(/:/g, '∶')) + ': ' + use.map(c => csvNum(r[c], all.us) || 0).join('; ')).join('\n');
  const vals = rows.flatMap(r => use.map(c => csvNum(r[c], all.us) || 0)), lim = [chartLim(x.axisMin), chartLim(x.axisMax)];
  if ((lim[0] && Math.min(...vals) < +lim[0]) || (lim[1] && Math.max(...vals) > +lim[1])) { delete x.axisMin; delete x.axisMax; }   // stary zakres osi uciąłby nowe dane
  x.chartSeries = head ? use.map(c => head[c].replace(/[;\s]+/g, ' ')).join('; ') : '';
  return body.length > rows.length || nums.length > use.length ? `Wczytano ${rows.length} pozycji i ${use.length} serii. Plik jest większy – wykres mieści ${CHART_ROWS} pozycji i ${CHART_NS} serii` : `Wczytano dane wykresu: pozycje ${rows.length}, serie ${use.length}`;
}
const csvHead = all => all.head || (all.length > 1 && all[0].every(v => isNaN(csvNum(v, all.us))));
/* Liczy, ile razy padła każda odpowiedź w kolumnie; oceny i inne liczby idą rosnąco, teksty od najczęstszych. Puste pola są pomijane. */
function csvTally(all, c) {
  const m = new Map(); (csvHead(all) ? all.slice(1) : all).forEach(r => { const v = (r[c] || '').replace(/\s+/g, ' '); if (v) m.set(v, (m.get(v) || 0) + 1); });
  const l = [...m], num = l.every(([v]) => !isNaN(csvNum(v, all.us)));
  return l.sort((a, b) => num ? csvNum(a[0], all.us) - csvNum(b[0], all.us) : b[1] - a[1] || a[0].localeCompare(b[0]));
}
function csvCount(x, all, c) {
  const l = csvTally(all, c).slice(0, CHART_ROWS); if (!l.length) return '';
  x.data = l.map(([v, n]) => v.replace(/:/g, '∶') + ': ' + n).join('\n');
  x.chartSeries = csvHead(all) ? all[0][c].replace(/[;\s]+/g, ' ') : ''; delete x.axisMin; delete x.axisMax;
  return `Policzono odpowiedzi: ${l.reduce((s, [, n]) => s + n, 0)}`;
}
/* Okno z listą do wyboru (dane wykresu, arkusz Excela). done(klucz) po kliknięciu, done(null) po zamknięciu */
const csvItem = (k, l, h) => `<button class="mb-1.5 flex w-full items-center gap-3 rounded-lg border border-ink-700 bg-ink-800 px-3 py-2 text-left text-xs text-ink-100 hover:bg-ink-700" data-csvc="${k}"><span class="min-w-0 flex-1 truncate">${l}</span><span class="shrink-0 text-[11px] text-ink-400">${h}</span></button>`;
function csvMenu(title, html, done) {
  const back = document.activeElement, m = document.createElement('div'); m.id = 'csv-modal'; m.className = 'fixed inset-0 z-[190] flex items-center justify-center bg-black/60 p-4';
  m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', title);
  m.innerHTML = `<div class="max-h-[85vh] w-[460px] max-w-full overflow-y-auto rounded-xl border border-ink-600 bg-ink-900 p-4 shadow-2xl">
    <div class="mb-2 flex items-center justify-between"><h2 class="text-sm font-bold text-ink-50">${title}</h2><button class="ib" data-csvc="x" title="Zamknij (Esc)">${ic('x', 'w-4 h-4')}</button></div>
    ${html}</div>`;
  const close = k => { m.remove(); document.removeEventListener('keydown', key, true); if (back && back.isConnected) back.focus({ preventScroll:true }); done(k); };
  const key = e => {
    if (e.key === 'Escape') { e.stopPropagation(); close(null); }
    else if (e.key === 'Tab') { const l = [...m.querySelectorAll('button')], i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
    else if (e.key !== 'Enter' && e.key !== ' ') e.stopPropagation();   // skróty programu nie działają pod otwartym oknem
  };
  m.addEventListener('click', e => { const b = e.target.closest('[data-csvc]'); if (e.target === m || b) close(!b || b.dataset.csvc === 'x' ? null : b.dataset.csvc); });
  document.addEventListener('keydown', key, true); document.body.appendChild(m); (m.querySelector('[data-csvc]:not([data-csvc=x])') || m.querySelector('button')).focus();
}
/* Wykres z kilku plików albo z samych tekstów: trzeba wybrać, czy pokazać liczby, czy policzyć odpowiedzi w kolumnie */
function csvChartAsk(x, all) {
  const body = csvHead(all) ? all.slice(1) : all, nums = all[0].slice(1).some((_, i) => csvIsNum(body, i + 1, all.us)) || (all[0].length < 2 && csvIsNum(body, 0, all.us));
  if (nums && !(all.files > 1)) return csvToChart(x, all);
  const cols = all[0].map((v, c) => ({ c, name:csvHead(all) && v ? v : 'Kolumna ' + (c + 1), n:csvTally(all, c).length })).filter(k => k.n && k.n <= CHART_ROWS);
  if (!nums && !cols.length) { toast('W pliku nie ma danych do wczytania'); return ''; }
  const id = x.id;
  csvMenu('Co pokazać na wykresie?', (nums ? csvItem('v', '<span>Liczby z plików</span>', '<span>każdy wiersz osobno</span>') : '') +
    (cols.length ? `<div class="group-title">Policz takie same odpowiedzi</div>` + cols.map(k => csvItem(k.c, /^Kolumna \d+$/.test(k.name) ? `<span>${k.name}</span>` : `<span data-no-i18n>${esc(k.name)}</span>`, `<span>różnych: ${k.n}</span>`)).join('') : ''), k => {
    const el = byId(id); if (k !== null && el) csvDone(k === 'v' ? csvToChart(el, all) : csvCount(el, all, +k), all);
  });
  return '';
}
