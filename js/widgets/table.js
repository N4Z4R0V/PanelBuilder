'use strict';
/* =====================================================================
   TABELA: dane i wymiary (tblRows, tblDims, tblSetDims, tblShift, tblRefs, tblOp), zaznaczanie komórek (tcRange, tcApply, tblCellAt),
   uchwyty .tblh, edycja komórki na płótnie, wklejanie z Excela (\t\n), pasek formatowania komórek
   ===================================================================== */
/* tabela: dane jako prostokątna tablica tekstów (kopia, nigdy referencja do DEFAULTS) */
function tblRows(el) {
  const src = Array.isArray(el.rows) && el.rows.length ? el.rows : [['']];
  const nc = Math.max(1, ...src.map(r => Array.isArray(r) ? r.length : 1));
  const R = src.map(r => Array.from({ length:nc }, (_, c) => String((Array.isArray(r) ? r[c] : '') ?? '')));
  // komórki zakryte przez scaloną są puste: inaczej niewidoczna liczba wchodziłaby do sumy
  tblMerges(el, R.length, nc).forEach(m => { for (let r = m.r; r < m.r + m.rs; r++) for (let c = m.c; c < m.c + m.cs; c++) if (r !== m.r || c !== m.c) R[r][c] = ''; });
  return R;
}
/* scalone komórki: x.merges = [[wiersz, kolumna, ile wierszy, ile kolumn], …]. Plik mógł być zmieniony ręcznie, więc bierzemy tylko prostokąty mieszczące się w tabeli i niezachodzące na siebie */
function tblMerges(el, nr, nc) {
  const out = [];
  (Array.isArray(el.merges) ? el.merges : []).forEach(a => {
    if (!Array.isArray(a) || a.length < 4 || !a.slice(0, 4).every(v => Number.isInteger(v) && v >= 0)) return;
    const [r, c, rs, cs] = a; if (rs < 1 || cs < 1 || rs * cs < 2 || r + rs > nr || c + cs > nc) return;
    if (!out.some(m => r < m.r + m.rs && m.r < r + rs && c < m.c + m.cs && m.c < c + cs)) out.push({ r, c, rs, cs });
  });
  return out;
}
const tblMergesOf = el => { const R = tblRows(el); return tblMerges(el, R.length, R[0].length); };
const tblSetMerges = (el, ms) => { const a = ms.filter(m => m.rs > 0 && m.cs > 0 && m.rs * m.cs > 1).map(m => [m.r, m.c, m.rs, m.cs]); if (a.length) el.merges = a; else delete el.merges; };
const inMerge = (m, r, c) => r >= m.r && r < m.r + m.rs && c >= m.c && c < m.c + m.cs;
// scalona komórka, do której należy pole (r, c); zwykła komórka = 1 × 1
const tblSpan = (ms, r, c) => ms.find(m => inMerge(m, r, c)) || { r, c, rs:1, cs:1 };
// następne pole przy przechodzeniu klawiaturą: scaloną komórkę przeskakuje się w całości
function tblStep(el, r, c, dr, dc) {
  const R = tblRows(el), m = tblSpan(tblMergesOf(el), r, c);
  return { r:clamp(dr > 0 ? m.r + m.rs - 1 + dr : dr < 0 ? m.r + dr : r, 0, R.length - 1), c:clamp(dc > 0 ? m.c + m.cs - 1 + dc : dc < 0 ? m.c + dc : c, 0, R[0].length - 1) };
}
/* wymiary kolumn i wierszy: wagi (colW / rowH) przeliczone na px tak, by sumowały się do w / h */
function tblDims(x) {
  const R = tblRows(x);
  const norm = (arr, n, tot) => {
    let a = Array.from({ length:n }, (_, i) => +(arr || [])[i] > 0 ? +arr[i] : 0);
    const k = a.filter(v => v > 0), avg = k.length ? k.reduce((s, v) => s + v, 0) / k.length : 1;
    a = a.map(v => v || avg); const s = a.reduce((p, v) => p + v, 0);
    return a.map(v => v / s * tot);
  };
  return { cw:norm(x.colW, R[0].length, x.w), rh:norm(x.rowH, R.length, x.h) };
}
function tblSetDims(x, cw, rh) {
  x.colW = cw.map(v => Math.round(v * 10) / 10); x.rowH = rh.map(v => Math.round(v * 10) / 10);
  x.w = Math.max(40, Math.round(cw.reduce((s, v) => s + v, 0))); x.h = Math.max(20, Math.round(rh.reduce((s, v) => s + v, 0)));
}
/* style pojedynczych komórek (x.cells["wiersz,kolumna"]) przesuwają się razem z wierszami / kolumnami */
function tblShift(x, axis, idx, delta) {
  const out = {}, at = axis, len = axis === 'r' ? 'rs' : 'cs';
  tblSetMerges(x, tblMergesOf(x).map(m => {
    const n = { ...m };
    if (delta > 0) { if (idx <= m[at]) n[at]++; else if (idx < m[at] + m[len]) n[len]++; }
    else if (idx < m[at]) n[at]--; else if (idx < m[at] + m[len]) n[len]--;
    return n;
  }));
  Object.entries(x.cells || {}).forEach(([k, v]) => {
    let [r, c] = k.split(',').map(Number), n = axis === 'r' ? r : c;
    if (delta > 0) { if (n >= idx) n++; } else { if (n === idx) return; if (n > idx) n--; }
    if (axis === 'r') r = n; else c = n;
    out[r + ',' + c] = v;
  });
  x.cells = out;
  if (axis === 'c' && x.rules) tblSetRules(x, tblRules(x).filter(u => delta > 0 || u.c !== idx).map(u => ({ ...u, c:u.c >= idx && u.c >= 0 ? u.c + (delta > 0 ? 1 : u.c > idx ? -1 : 0) : u.c })));   // reguła idzie za swoją kolumną
}
/* Przepisuje odwołania w formule: fn(a, b, tekst) dostaje komórkę albo zakres i zwraca nowy zapis. Teksty w cudzysłowie, {pola} i nazwy funkcji zostają. */
function tblRefMap(raw, fn) {
  const col = s => [...s.toUpperCase()].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  const parse = s => { const m = /^(\$?)([A-Za-z]{1,2})(\$?)(\d+)$/.exec(s); return m && { c:col(m[2]), r:+m[4] - 1, fc:m[1], fr:m[3] }; };
  return raw.replace(/"[^"]*"|'[^']*'|\{[^}]*\}|(?:\$?[A-Za-z]{1,2}\$?\d+(?!\w)|[A-Za-z_]\w*)(?::\$?[A-Za-z]{1,2}\$?\d+(?!\w))?/g, (w, at) => {
    const [p, q] = w.split(':'), a = parse(p), b = q && parse(q);
    return !a || /^\s*\(/.test(raw.slice(at + w.length)) ? w : fn(a, b, w);
  });
}
const tblRefOut = a => a.fc + (a.c > 25 ? String.fromCharCode(64 + Math.floor(a.c / 26)) : '') + String.fromCharCode(65 + a.c % 26) + a.fr + (a.r + 1);
/* Odwołania w formułach idą za swoimi komórkami, gdy wstawia się lub usuwa wiersz (axis 'r') albo kolumnę ('c'). Wywołać na wierszach sprzed zmiany.
   ms = scalone komórki sprzed zmiany: po usunięciu ich pierwszego wiersza treść zostaje w następnym, więc odwołanie też. */
function tblRefs(rows, axis, idx, delta, ms) {
  const out = tblRefOut, kept = a => ms.some(m => m.r === a.r && m.c === a.c && (axis === 'r' ? m.rs : m.cs) > 1);
  rows.forEach((row, r) => row.forEach((raw, c) => {
    if (!/^\s*=/.test(raw)) return;
    row[c] = tblRefMap(raw, (a, b, w) => {
      if (!b) {
        if (delta < 0 && a[axis] === idx && !kept(a)) return '#REF!';
        if (delta > 0 ? a[axis] < idx : a[axis] <= idx) return w;
        a[axis] += delta; return out(a);
      }
      const lo = a[axis] <= b[axis] ? a : b, hi = lo === a ? b : a, l = lo[axis], h = hi[axis];
      if (delta > 0) {
        if (l >= idx) lo[axis]++;
        // nowy wiersz tuż nad podsumowaniem wchodzi do sumy, choć leży już za końcem zakresu
        if (h >= idx || (h === idx - 1 && l < h && (axis === 'r' ? r : c) === idx)) hi[axis]++;
      } else {
        if (l === idx && h === idx && !kept(a)) return '#REF!';
        if (l > idx) lo[axis]--;
        if (h > idx || (h === idx && l < h)) hi[axis]--;
      }
      return lo[axis] === l && hi[axis] === h ? w : out(a) + ':' + out(b);
    });
  }));
}
/* ---------- format liczb: x.cells["wiersz,kolumna"].nf = „rodzaj,miejsca,odstęp,waluta” (PBFX.nf). W x.rows zostaje to, co wpisano ---------- */
const NF_RE = /^(num|cur|pct),([0-6]),([01]),([A-Z]{3})?$/;   // plik mógł być zmieniony ręcznie
const tblNf = (x, r, c) => { const s = ((x.cells || {})[r + ',' + c] || {}).nf, m = NF_RE.exec(s || ''); return m && (m[1] !== 'cur' || PBFX.cur[m[4]]) ? s : ''; };
const nfNew = v => v === 'num' ? 'num,2,1,' : v === 'int' ? 'num,2,0,' : v === 'pct' ? 'pct,0,1,' : PBFX.cur[v] ? `cur,2,1,${v}` : '';
const nfKind = s => { const p = s.split(','); return !s ? '' : p[0] === 'cur' ? p[3] : p[0] === 'pct' ? 'pct' : p[2] === '1' ? 'num' : 'int'; };
const isFx = s => /^\s*=/.test(s);
const nfPure = s => (PBFX.num('1,5') === 1.5 ? /^(\d+([.,]\d+)?|\d{1,3}(\.\d{3})+,\d+)$/ : /^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/).test(s);
/* zwykła komórka z liczbą w wybranym formacie; null = zostaje wpisany tekst (nazwa, data, liczba sztuk albo kwota w innej walucie) */
function tblPlain(raw, nf) {
  const m = nf && /^([-+]?)([$€£₴]?)([-+]?)(\d[\d.,]*)(\D*)$/.exec(String(raw).replace(/\s/g, '').replace(/\u2212/g, '-'));
  if (!m || !nfPure(m[4]) || (m[2] && m[5])) return null;
  const [k, , , code] = nf.split(','), u = (m[2] || m[5]).toLowerCase(), is = c => u === c.toLowerCase() || u === PBFX.cur[c].toLowerCase();
  if (u && !(k === 'cur' ? is(code) : k === 'pct' ? u === '%' : u === '%' || Object.keys(PBFX.cur).some(is))) return null;
  return PBFX.nf((m[1] === '-' || m[3] === '-' ? -1 : 1) * PBFX.num(m[4]) / (u === '%' ? 100 : 1), nf);
}
/* teksty tabeli do pokazania: wyniki formuł i liczby w formacie; null = bez zmian. to(format) pozwala zapisowi do pliku zmienić format */
function tblCalc(x, rows, to = s => s) {
  const nf = (r, c) => { const s = tblNf(x, r, c); return s && to(s); };
  return PBFX.calcTable(rows, id => fxModelVal(id), nf).map((row, r) => row.map((v, c) => v ?? (isFx(rows[r][c]) ? null : tblPlain(rows[r][c], nf(r, c)))));
}
// „23” wpisane w komórce z formatem procentowym to 23%, a nie 2300% (tak samo jak w arkuszu)
const tblTyped = (x, r, c, v) => tblNf(x, r, c).startsWith('pct') && nfPure(v.trim().replace(/^[-+\u2212]/, '')) ? v.trim() + '%' : v;
/* nowy wiersz dostaje format liczb od sąsiada: wiersza wyżej (jeśli to nie nagłówek) albo niżej */
function tblRowNf(x, i) {
  const nc = tblRows(x)[0].length;
  for (let c = 0; c < nc; c++) {
    const s = (i > (x.headerRow !== false ? 1 : 0) && tblNf(x, i - 1, c)) || tblNf(x, i + 1, c), k = i + ',' + c;
    if (s) x.cells = { ...(x.cells || {}), [k]:{ ...((x.cells || {})[k] || {}), nf:s } };
  }
}
/* zmiana formatu zaznaczonych komórek; nagłówek zaznaczony razem z kolumną zostaje bez zmian, bo „2026” to w nim rok, a nie kwota */
function tcFormat(x, rg, fn) {
  const skip = x.headerRow !== false && rg.r1 === 0 && rg.r2 > 0;
  tcApply(x, (s, r, c) => { if (skip && r === 0) return; const v = fn(tblNf(x, r, c)); if (v) s.nf = v; else delete s.nf; });
  if (tblRows(x).slice(rg.r1, rg.r2 + 1).some(r => r.slice(rg.c1, rg.c2 + 1).some(isFx))) toast('Wynik formuły w tym formacie zobaczysz w Podglądzie i po zapisie');
}
const nfCell = (x, rg) => [x.headerRow !== false && rg.r1 === 0 && rg.r2 > 0 ? 1 : rg.r1, rg.c1];
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || t.dataset.cellnf === undefined || !t.closest('#ftb')) return;
  const x = selected()[0]; if (!x || x.type !== 'table') return;
  if (tcAction(x, 'nf', t.value)) { commit(); refresh(); const n = $('#ftb [data-cellnf]'); if (n) n.focus(); }
});
/* Wypełnianie w dół: pierwszy zaznaczony wiersz idzie do następnych, a numery wierszy w formułach rosną ($ je blokuje).
   Zaznaczony jeden wiersz wypełnia puste komórki pod spodem, do pierwszej zajętej. Podsumowanie (suma zakresu) zostaje nietknięte. Zwraca liczbę komórek. */
function tcFill(x, rg) {
  const R = tblRows(x), nr = R.length, ms = tblMergesOf(x), r0 = nfCell(x, rg)[0], one = rg.r2 === r0;
  const own = (r, c) => { const m = tblSpan(ms, r, c); return m.r === r && m.c === c; }, sums = r => R[r].some(v => isFx(v) && /[A-Za-z]\$?\d+:\$?[A-Za-z]/.test(v));
  const total = r => (x.footRow && r === nr - 1) || (sums(r) && !sums(r0));
  let n = 0, last = r0; const src = [...R[r0]];
  for (let c = rg.c1; c <= rg.c2; c++) {
    if (!src[c].trim() || !own(r0, c)) continue;
    for (let r = r0 + 1; r <= (one ? nr - 1 : rg.r2); r++) {
      if (one && (total(r) || R[r][c].trim())) break;
      if (total(r) || !own(r, c)) continue;
      const d = r - r0, mv = a => tblRefOut({ ...a, r:a.fr ? a.r : a.r + d }), nf = tblNf(x, r0, c), k = r + ',' + c, s = { ...((x.cells || {})[k] || {}) };
      R[r][c] = isFx(src[c]) ? tblRefMap(src[c], (a, b) => mv(a) + (b ? ':' + mv(b) : '')) : src[c];
      if (nf) s.nf = nf; else delete s.nf;
      x.cells = { ...(x.cells || {}) }; if (Object.keys(s).length) x.cells[k] = s; else delete x.cells[k];
      n++; last = Math.max(last, r);
    }
  }
  if (n) { x.rows = R; if (one) ui.tc = { id:x.id, r1:r0, c1:rg.c1, r2:last, c2:rg.c2 }; }
  return n;
}
/* zaznaczone komórki tabeli (ui.tc) – tylko gdy ta tabela jest jedynym zaznaczonym elementem */
function tcRange(el) {
  const t = ui.tc; if (!t || ui.live || t.id !== el.id || selIds.length !== 1 || selIds[0] !== el.id) return null;
  const R = tblRows(el), nr = R.length, nc = R[0].length, cl = (v, m) => Math.max(0, Math.min(m - 1, v));
  const rg = { r1:cl(Math.min(t.r1, t.r2), nr), r2:cl(Math.max(t.r1, t.r2), nr), c1:cl(Math.min(t.c1, t.c2), nc), c2:cl(Math.max(t.c1, t.c2), nc) }, ms = tblMerges(el, nr, nc);
  for (let more = true; more;) {   // zaznaczenie obejmuje scalone komórki w całości, a po powiększeniu może zahaczyć o kolejne
    more = false;
    ms.forEach(m => {
      if (m.r > rg.r2 || m.r + m.rs <= rg.r1 || m.c > rg.c2 || m.c + m.cs <= rg.c1) return;
      const n = { r1:Math.min(rg.r1, m.r), r2:Math.max(rg.r2, m.r + m.rs - 1), c1:Math.min(rg.c1, m.c), c2:Math.max(rg.c2, m.c + m.cs - 1) };
      if (Object.keys(n).some(k => n[k] !== rg[k])) { Object.assign(rg, n); more = true; }
    });
  }
  return rg;
}
const tcMerges = (el, rg) => tblMergesOf(el).filter(m => m.r >= rg.r1 && m.r <= rg.r2 && m.c >= rg.c1 && m.c <= rg.c2);
const tcSingle = (el, rg) => { const m = tblSpan(tblMergesOf(el), rg.r1, rg.c1); return rg.r2 === m.r + m.rs - 1 && rg.c2 === m.c + m.cs - 1; };
// scala zaznaczone komórki w jedną; zostaje pierwszy niepusty tekst
function tcMerge(x, rg) {
  const R = tblRows(x), txt = [];
  for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) if (R[r][c].trim()) txt.push(R[r][c]);
  R[rg.r1][rg.c1] = txt[0] || ''; x.rows = R;
  tblSetMerges(x, [...tblMergesOf(x).filter(m => m.r > rg.r2 || m.r < rg.r1 || m.c > rg.c2 || m.c < rg.c1), { r:rg.r1, c:rg.c1, rs:rg.r2 - rg.r1 + 1, cs:rg.c2 - rg.c1 + 1 }]);
  x.rows = tblRows(x);
  if (txt.length > 1) toast('Scalono komórki. Został tylko pierwszy tekst (Ctrl+Z cofa)');
}
function tcApply(x, fn) {
  const rg = tcRange(x); if (!rg) return;
  x.cells = { ...(x.cells || {}) };
  for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) {
    const k = r + ',' + c, s = { ...(x.cells[k] || {}) }; fn(s, r, c);
    if (Object.keys(s).length) x.cells[k] = s; else delete x.cells[k];
  }
}
/* która komórka leży pod kursorem (z uwzględnieniem obrotu tabeli) */
function tblCellAt(el, e) {
  const p = toPanel(e), t = -(el.rot || 0) * Math.PI / 180, cx = el.x + el.w / 2, cy = el.y + el.h / 2, dx = p.x - cx, dy = p.y - cy;
  const lx = cx + dx * Math.cos(t) - dy * Math.sin(t) - el.x, ly = cy + dx * Math.sin(t) + dy * Math.cos(t) - el.y;
  const { cw, rh } = tblDims(el), find = (arr, v) => { let a = 0; for (let i = 0; i < arr.length; i++) { a += arr[i]; if (v < a) return i; } return arr.length - 1; };
  return { r:find(rh, Math.max(0, ly)), c:find(cw, Math.max(0, lx)) };
}
function tblOp(x, op, i) {
  const rows = tblRows(x), nr = rows.length, nc = rows[0].length, al = x.colAlign || [];
  const { cw, rh } = tblDims(x), avgC = x.w / nc, avgR = x.h / nr;
  if (op === 'delrow' || op === 'delcol') tblMerges(x, nr, nc).forEach(m => {   // znika pierwszy wiersz / kolumna scalonej komórki: jej tekst i wygląd przechodzą na to, co zostaje
    const row = op === 'delrow'; if ((row ? m.r : m.c) !== i || (row ? m.rs : m.cs) < 2) return;
    const r = m.r + (row ? 1 : 0), c = m.c + (row ? 0 : 1), a = m.r + ',' + m.c;
    rows[r][c] = rows[m.r][m.c]; x.cells = { ...(x.cells || {}) };
    if (x.cells[a]) x.cells[r + ',' + c] = x.cells[a]; else delete x.cells[r + ',' + c];
  });
  if (op === 'insrow' || op === 'inscol' || (op === 'delrow' && nr > 1) || (op === 'delcol' && nc > 1)) tblRefs(rows, op.endsWith('row') ? 'r' : 'c', i, op.startsWith('ins') ? 1 : -1, tblMerges(x, nr, nc));
  if (op === 'addrow') { rows.push(Array(nc).fill('')); rh.push(avgR); }
  else if (op === 'insrow') { rows.splice(i, 0, Array(nc).fill('')); rh.splice(i, 0, avgR); tblShift(x, 'r', i, 1); }
  else if (op === 'inscol') { rows.forEach(r => r.splice(i, 0, '')); al.splice(i, 0, al[i] || 'left'); cw.splice(i, 0, avgC); tblShift(x, 'c', i, 1); }
  else if (op === 'delrow' && nr > 1) { rows.splice(i, 1); rh.splice(i, 1); tblShift(x, 'r', i, -1); }
  else if (op === 'addcol') { rows.forEach(r => r.push('')); al[nc] = 'left'; cw.push(avgC); }
  else if (op === 'delcol' && nc > 1) { rows.forEach(r => r.splice(i, 1)); al.splice(i, 1); cw.splice(i, 1); tblShift(x, 'c', i, -1); }
  else if (op === 'align') al[i] = { left:'center', center:'right', right:'left' }[al[i] || 'left'];
  else if (op === 'eqcols') cw.fill(x.w / nc);
  else if (op === 'eqrows') rh.fill(x.h / nr);
  else if (op === 'fith') rh.splice(0, nr, ...tblFit(x).rh);
  x.rows = rows; x.colAlign = al; tblSetDims(x, cw, rh);
  if (op === 'addrow') tblRowNf(x, nr); else if (op === 'insrow') tblRowNf(x, i);
}
/* Czy wszystkie wiersze się mieszczą: wysokości wierszy w CSS są tylko najmniejsze, więc przy za niskiej tabeli przeglądarka je powiększa, a ramka ucina dół.
   Mierzymy wersję z eksportu (z wyliczonymi formułami), wstawioną na chwilę na planszę, żeby miała te same style. Zwraca wysokości wierszy z miejscem na treść. */
function tblFit(el) {
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden';
  host.innerHTML = controlHtml(el, { exp:true, snap:true, pos:`position:absolute;left:0;top:0;width:${el.w}px;height:${el.h}px;` });
  board.appendChild(host);
  const t = host.querySelector('table'), rh = t ? [...t.rows].map(r => r.getBoundingClientRect().height / ui.zoom) : [];
  host.remove();
  const sum = rh.reduce((s, v) => s + v, 0);
  if (rh.length) rh[rh.length - 1] += Math.ceil(sum) - sum;   // wysokość tabeli jest całkowita – zaokrąglamy w górę
  return { rh, low:sum - el.h > Math.max(2, +el.cellPad || 0) };   // ucięty sam odstęp pod tekstem nikomu nie przeszkadza
}
const tblLow = el => el.type === 'table' && tblFit(el).low;
const tblFitHtml = el => tblLow(el) ? `<div class="flex flex-col gap-1.5 rounded-md border border-amber-500 p-2 text-[11px] leading-snug text-ink-200" role="status"><span>⚠ Tabela jest za niska – dolne wiersze są ucięte.</span><button class="btn btn-sm justify-center" data-act="tbl:fith" title="Powiększa wiersze, w których tekst się nie mieści, i całą tabelę">Dopasuj wysokość</button></div>` : '';
// pole w panelu właściwości zmienia tabelę bez przerysowania panelu – ostrzeżenie odświeżamy osobno
document.addEventListener('change', e => {
  if (!e.target.closest || !e.target.closest('#inspector')) return;
  setTimeout(() => { const n = $('#tbl-fit'), x = selected()[0]; if (n && x && x.type === 'table') n.innerHTML = tblFitHtml(x); }, 0);
});
function tablePicker(e) {
  const rows = tblRows(e), nr = rows.length, nc = rows[0].length, AL = { left:'aL', center:'aC', right:'aR' };
  const { cw, rh } = tblDims(e), ms = tblMerges(e, nr, nc);
  const hid = (r, c) => { const m = tblSpan(ms, r, c); return m.r !== r || m.c !== c ? ' disabled title="Część scalonej komórki"' : ''; };
  const cols = `grid-template-columns:repeat(${nc},minmax(78px,1fr)) 24px 50px`;
  const wRow = cw.map((v, c) => `<input class="field !h-6 !px-1 text-center !text-[10px]" type="number" min="16" data-colw="${c}" value="${Math.round(v)}" title="Szerokość kolumny ${c + 1} (px)">`).join('') + '<span></span><span class="self-center text-[9px] text-ink-500">w / h px</span>';
  const colHead = Array.from({ length:nc }, (_, c) => {
    const a = (e.colAlign || [])[c] || 'left';
    return `<div class="flex items-center gap-0.5"><button class="ib ib-sm" data-act="tbl:align:${c}" title="Wyrównanie kolumny ${c + 1} (kliknij, aby zmienić)">${ic(AL[a])}</button><span class="flex-1 truncate text-center text-[10px] text-ink-500">${c + 1}</span><button class="ib ib-sm" data-act="tbl:delcol:${c}" title="Usuń kolumnę ${c + 1}" ${nc < 2 ? 'disabled' : ''}>${ic('x')}</button></div>`;
  }).join('') + '<span></span><span></span>';
  const grid = rows.map((r, ri) => r.map((v, ci) => `<input class="field !h-7 !px-1.5 !text-[11px] ${e.headerRow !== false && ri === 0 ? '!font-bold' : ''}" data-cell="${ri},${ci}" value="${esc(v)}"${hid(ri, ci)}>`).join('') +
    `<button class="ib ib-sm self-center" data-act="tbl:delrow:${ri}" title="Usuń wiersz ${ri + 1}" ${nr < 2 ? 'disabled' : ''}>${ic('x')}</button><input class="field !h-6 !px-1 text-center !text-[10px] self-center" type="number" min="16" data-rowh="${ri}" value="${Math.round(rh[ri])}" title="Wysokość wiersza ${ri + 1} (px)">`).join('');
  return `<div id="tbl-fit" class="empty:hidden">${tblFitHtml(e)}</div><div class="fld"><span class="lbl">Dane tabeli (${nr} × ${nc})</span>
      <div class="max-h-72 overflow-auto rounded-md border border-ink-700 bg-ink-950 p-1.5"><div class="grid min-w-max gap-1" style="${cols}">${colHead}${wRow}${grid}</div></div></div>
    <div class="grid grid-cols-2 gap-2"><button class="btn" data-act="tbl:addrow">${ic('plus')} Wiersz</button><button class="btn" data-act="tbl:addcol">${ic('plus')} Kolumna</button><button class="btn" data-act="tbl:eqcols" title="Wyrównaj szerokości wszystkich kolumn">Równe kolumny</button><button class="btn" data-act="tbl:eqrows" title="Wyrównaj wysokości wszystkich wierszy">Równe wiersze</button><button class="btn col-span-2 justify-center" data-act="tbl:csv" title="Zastępuje dane tabeli danymi z pliku Excela (.xlsx) lub CSV. Kilka plików naraz, np. z odpowiedziami, program połączy w jedną tabelę">${ic('upload')} Wczytaj Excel lub CSV</button><button class="btn col-span-2 justify-center" data-act="tbl:csvout" title="Zapisuje dane tabeli do pliku, który otworzysz w Excelu. Zamiast formuł są w nim ich wyniki; kolory i scalenia nie są zapisywane">${ic('download')} Zapisz tabelę do CSV</button><button class="btn col-span-2 justify-center" data-act="tbl:xlsx" title="Plik .xlsx z kolorami, scaleniami, formatem liczb i działającymi formułami. Formuły, których Excel nie policzy tak samo, np. z polami formularza, zapisuje jako wyniki">${ic('download')} Zapisz tabelę do Excela</button></div>
    <p class="text-[10px] leading-snug text-ink-500">Szerokość kolumny i wysokość wiersza zmienisz w polach pod numerami kolumn i po prawej stronie wierszy albo przeciągając granice na zaznaczonej tabeli.</p>
    <p class="text-[10px] leading-snug text-ink-500">Edycja na płótnie: kliknij komórkę (Shift+klik = zakres), dwuklik lub zacznij pisać = edycja tekstu, Tab / Enter / strzałki = przejście do innej komórki. Nad tabelą pojawia się pasek formatowania komórek (wyrównanie, kolor, tło, format liczb, scalanie, wstawianie i usuwanie wierszy i kolumn). Dane z Excela możesz wkleić Ctrl+V w polu poniżej.</p>
    <p class="text-[10px] leading-snug text-ink-500">Komórka zaczynająca się od „=” to formuła, np. =B2*C2, =sum(B2:B5), =days(B2) (dni do daty) lub =today()+14. Godziny liczą się jak w arkuszu: =C2-B2, a =D2*30 to wypłata według stawki. Przycisk „↓ Wypełnij” nad tabelą kopiuje formułę do wierszy poniżej: =B2*C2 zmienia się w =B3*C3. Znak $ blokuje komórkę, np. =B2*$D$1. Wynik widać w Podglądzie i po zapisie.</p>
    ${F.check('Wyróżniony nagłówek (pierwszy wiersz)', 'headerRow', e.headerRow !== false)}
    ${F.check('Wyróżniona pierwsza kolumna', 'headerCol', e.headerCol)}
    ${F.check('Paski (co drugi wiersz)', 'striped', e.striped)}
    ${tblUiFields(e)}
    ${F.select('Linie siatki', 'gridMode', e.gridMode || 'all', [['all','Wszystkie (poziome i pionowe)'],['rows','Tylko poziome'],['none','Brak linii wewnętrznych']])}
    ${F.num('Odstęp w komórkach (px)', 'cellPad', e.cellPad ?? 8, { min:0, max:200 })}
    <div class="flex flex-col gap-2">${F.color('Tło nagłówka', 'headBg', e.headBg)}${F.color('Tekst nagłówka', 'headColor', e.headColor)}${F.color('Tło 1. kolumny', 'colBg', e.colBg)}${F.color('Tło pasków', 'stripeColor', e.stripeColor)}</div>`;
}
/* przeciąganie granic kolumn / wierszy na płótnie (sąsiednia kolumna / wiersz kompensuje, rozmiar tabeli bez zmian) */
board.addEventListener('pointerdown', e => {
  const h = e.target.closest && e.target.closest('.tblh'); if (!h || ui.live) return;
  const x = byId(h.closest('.el')?.dataset.id); if (!x) return;
  e.stopPropagation(); e.preventDefault();
  const col = h.dataset.tcol !== undefined, i = +(col ? h.dataset.tcol : h.dataset.trow);
  const { cw, rh } = tblDims(x), arr = col ? cw : rh, a0 = arr[i], b0 = arr[i + 1], p0 = col ? e.clientX : e.clientY;
  const mv = ev => {
    let d = ((col ? ev.clientX : ev.clientY) - p0) / ui.zoom;
    d = Math.max(-(a0 - 16), Math.min(b0 - 16, d));
    arr[i] = a0 + d; arr[i + 1] = b0 - d;
    tblSetDims(x, cw, rh); renderBoard(); positionFtb();
    const g = board.querySelector(`.tblh[data-${col ? 'tcol' : 'trow'}="${i}"]`); if (g) g.classList.add('on');
  };
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); commit(); renderInspector(); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
}, true);
document.addEventListener('change', e => {
  const t = e.target, isC = t.matches && t.matches('[data-colw]'), isR = t.matches && t.matches('[data-rowh]');
  if (!(isC || isR) || !t.closest('#inspector')) return;
  const x = selected()[0]; if (!x || x.type !== 'table') return;
  const { cw, rh } = tblDims(x), v = Math.max(16, parseFloat(t.value) || 16);
  if (isC) cw[+t.dataset.colw] = v; else rh[+t.dataset.rowh] = v;
  tblSetDims(x, cw, rh); commit(); refresh();
});
/* zaznaczanie komórek kliknięciem (Shift = zakres) – przeciągnięcie nadal przesuwa tabelę */
board.addEventListener('pointerdown', e => {
  if (ui.live || ui.tool !== 'select' || ui.crop || e.button !== 0) return;
  const node = e.target.closest('.el'); if (!node || e.target.closest('.hdl, .tblh, .inline-edit')) return;
  const x = byId(node.dataset.id); if (!x || x.type !== 'table' || isLock(x)) return;
  const sx = e.clientX, sy = e.clientY, shift = e.shiftKey, id = x.id;
  const up = ev => {
    window.removeEventListener('pointerup', up);
    if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 4) return;
    const t = byId(id); if (!t) return; const hit = tblCellAt(t, ev);
    setTimeout(() => {   // dopiero po zdarzeniach click i dblclick: przerysowanie w trakcie kliknięcia usuwa jego cel i dwuklik (edycja tekstu) przepada
      if (!byId(id) || board.querySelector('.inline-edit')) return;
      ui.tc = shift && tcRange(t) ? { ...ui.tc, r2:hit.r, c2:hit.c } : { id, r1:hit.r, c1:hit.c, r2:hit.r, c2:hit.c };
      selIds = [id]; refresh();
    }, 0);
  };
  window.addEventListener('pointerup', up);
});
/* edycja tekstu komórki na płótnie */
function openCellEditor(el, r0, c0, first) {
  const { r, c, rs, cs } = tblSpan(tblMergesOf(el), r0, c0);
  ui.tc = { id:el.id, r1:r, c1:c, r2:r, c2:c }; selIds = [el.id]; refresh();
  const node = board.querySelector(`.el[data-id="${el.id}"]`); if (!node) return;
  const { cw, rh } = tblDims(el), rows = tblRows(el), st = (el.cells || {})[r + ',' + c] || {};
  const left = cw.slice(0, c).reduce((s, v) => s + v, 0), top = rh.slice(0, r).reduce((s, v) => s + v, 0);
  const inp = document.createElement('textarea');
  inp.className = 'inline-edit select-text';
  inp.value = first !== undefined ? first : rows[r][c];
  Object.assign(inp.style, { inset:'auto', left:left + 'px', top:top + 'px', width:cw.slice(c, c + cs).reduce((s, v) => s + v, 0) + 'px', height:rh.slice(r, r + rs).reduce((s, v) => s + v, 0) + 'px', fontFamily:`'${String(el.fontFamily).replace(/[^\w\s-]/g, '')}',sans-serif`, fontSize:((+st.fs || +el.fontSize || 14)) + 'px', zIndex:60 });
  node.appendChild(inp); inp.focus(); if (first === undefined) inp.select(); else inp.setSelectionRange(inp.value.length, inp.value.length);
  let done = false;
  const finish = (ok, dr = 0, dc = 0) => {
    if (done) return; done = true;
    if (ok && inp.value !== rows[r][c]) { const R = tblRows(el); R[r][c] = tblTyped(el, r, c, inp.value); el.rows = R; commit(); }
    const { r:nr, c:nc } = tblStep(el, r, c, dr, dc);
    ui.tc = { id:el.id, r1:nr, c1:nc, r2:nr, c2:nc }; refresh();
  };
  inp.addEventListener('blur', () => finish(true));
  inp.addEventListener('pointerdown', ev => ev.stopPropagation());
  inp.addEventListener('keydown', ev => {
    ev.stopPropagation();
    if (ev.key === 'Escape') finish(false);
    else if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); finish(true, 1, 0); }
    else if (ev.key === 'Tab') { ev.preventDefault(); finish(true, 0, ev.shiftKey ? -1 : 1); }
  });
}
/* przyciski paska komórki */
function tcAction(x, p, v) {
  const rg = tcRange(x); if (!rg) return false;
  const first = (x.cells || {})[rg.r1 + ',' + rg.c1] || {};
  const nr = tblRows(x).length, nc = tblRows(x)[0].length, T = ui.tc;
  if (p === 'a') tcApply(x, s => { s.a = v; });
  else if (p === 'va') tcApply(x, s => { if (v === 'middle') delete s.v; else s.v = v; });
  else if (p === 'b') { const hd = (x.headerRow !== false && rg.r1 === 0) || (x.headerCol && rg.c1 === 0), cur = first.b !== undefined ? first.b : hd; tcApply(x, s => { s.b = !cur; }); }
  else if (p === 'i') { const nv = !first.i; tcApply(x, s => { if (nv) s.i = true; else delete s.i; }); }
  else if (p === 'u') { const nv = !first.u; tcApply(x, s => { if (nv) s.u = true; else delete s.u; }); }
  else if (p === 'nf') tcFormat(x, rg, () => nfNew(v));
  else if (p === 'fill') { const n = tcFill(x, rg); toast(n ? `Wypełniono komórki: ${n}` : 'Nie ma czego wypełnić. Zaznacz komórkę z formułą albo tekstem i puste komórki pod nią'); if (!n) return false; }
  else if (p === 'dec') {   // bez formatu zaczynamy od zwykłej liczby bez odstępów, żeby zmieniły się tylko miejsca po przecinku
    const f = (tblNf(x, ...nfCell(x, rg)) || 'num,0,0,').split(','), d = clamp(+f[1] + +v, 0, 6);
    tcFormat(x, rg, s => { const q = (s || f.join(',')).split(','); q[1] = d; return q.join(','); });
  }
  else if (p === 'clear') tcApply(x, s => { Object.keys(s).forEach(k => delete s[k]); });
  else if (p === 'merge') tcMerge(x, rg);
  else if (p === 'split') { const cut = tcMerges(x, rg); tblSetMerges(x, tblMergesOf(x).filter(m => !cut.some(k => k.r === m.r && k.c === m.c))); }
  else if (p === 'selrow') ui.tc = { id:x.id, r1:rg.r1, r2:rg.r2, c1:0, c2:nc - 1 };
  else if (p === 'selcol') ui.tc = { id:x.id, c1:rg.c1, c2:rg.c2, r1:0, r2:nr - 1 };
  else if (p === 'insrow') { const at = v === 'above' ? rg.r1 : rg.r2 + 1; tblOp(x, 'insrow', at); if (v === 'above') { T.r1 += 1; T.r2 += 1; } }
  else if (p === 'inscol') { const at = v === 'left' ? rg.c1 : rg.c2 + 1; tblOp(x, 'inscol', at); if (v === 'left') { T.c1 += 1; T.c2 += 1; } }
  else if (p === 'delrow') { for (let r = rg.r2; r >= rg.r1; r--) if (tblRows(x).length > 1) tblOp(x, 'delrow', r); }
  else if (p === 'delcol') { for (let c = rg.c2; c >= rg.c1; c--) if (tblRows(x)[0].length > 1) tblOp(x, 'delcol', c); }
  else if (p === 'exit') ui.tc = null;
  else return false;
  return true;
}
document.addEventListener('input', e => {
  const t = e.target, prop = t.dataset && t.dataset.cellprop; if (!prop || !t.closest('#ftb')) return;
  const x = selected()[0]; if (!x || x.type !== 'table') return;
  const v = t.type === 'number' ? (parseFloat(t.value) || undefined) : t.value;
  tcApply(x, s => { if (v === undefined) delete s[prop]; else s[prop] = v; }); renderBoard();
});
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.cellprop && e.target.closest('#ftb')) { commit(); if (clrDirty) { clrDirty = false; renderFtb(); } } });
/* edycja komórek tabeli w inspektorze (bez przerysowania inspektora, żeby nie tracić fokusu) */
document.addEventListener('input', e => {
  const t = e.target; if (!t.matches || !t.matches('[data-cell]') || !t.closest('#inspector')) return;
  const x = selected()[0]; if (!x || x.type !== 'table') return;
  const [r, c] = t.dataset.cell.split(',').map(Number), rows = tblRows(x); rows[r][c] = t.value; x.rows = rows;
  renderBoard();
});
document.addEventListener('change', e => {
  const t = e.target; if (!t.matches || !t.matches('[data-cell]') || !t.closest('#inspector')) return;
  const x = selected()[0], [r, c] = t.dataset.cell.split(',').map(Number), v = x && x.type === 'table' ? tblTyped(x, r, c, t.value) : t.value;
  if (v !== t.value) { const R = tblRows(x); R[r][c] = t.value = v; x.rows = R; renderBoard(); }
  commit();
});
document.addEventListener('paste', e => {
  const t = e.target; if (!t.matches || !t.matches('[data-cell]') || !t.closest('#inspector')) return;
  const txt = (e.clipboardData || window.clipboardData).getData('text');
  if (!/[\t\n]/.test(txt.replace(/\r?\n$/, ''))) return;   // pojedyncza wartość – zwykłe wklejanie
  e.preventDefault();
  const x = selected()[0]; if (!x || x.type !== 'table') return;
  const [r0, c0] = t.dataset.cell.split(',').map(Number);
  tblPaste(x, r0, c0, csvSplit(txt.replace(/\r\n?/g, '\n').replace(/\n$/, ''), '\t', true));
});
// wpisuje dane od wskazanej komórki; tabela powiększa się, gdy się nie mieszczą
function tblPaste(x, r0, c0, data) {
  const rows = tblRows(x), al = x.colAlign || [];
  const needR = r0 + data.length, needC = c0 + Math.max(...data.map(d => d.length));
  const oldR = rows.length, oldC = rows[0].length, rh = x.h / oldR, cw = x.w / oldC;
  while (rows.length < needR) rows.push(Array(oldC).fill(''));
  if (needC > oldC) { rows.forEach(r => { while (r.length < needC) r.push(''); }); for (let i = oldC; i < needC; i++) al[i] = al[i] || 'left'; }
  data.forEach((d, i) => d.forEach((v, j) => { rows[r0 + i][c0 + j] = v; }));
  // scalenia pod wklejanymi danymi zakryłyby ich część; ich miejsce zajmują scalenia skopiowane razem z danymi
  const nr = rows.length, nc = rows[0].length, was = tblMerges(x, oldR, oldC).filter(m => m.r >= needR || m.r + m.rs <= r0 || m.c >= needC || m.c + m.cs <= c0);
  tblSetMerges(x, [...was, ...(data.merges || []).map(([r, c, rs, cs]) => ({ r:r0 + r, c:c0 + c, rs:Math.min(rs, nr - r0 - r), cs:Math.min(cs, nc - c0 - c) }))]);
  x.rows = rows; x.rows = tblRows(x); x.colAlign = al;
  if (needR > oldR) x.h = Math.round(rh * needR); if (needC > oldC) x.w = Math.round(cw * needC);
  commit(); refresh(); toast(`Wklejono ${data.length} × ${Math.max(...data.map(d => d.length))} komórek`);
}

/* data w komórce → rrrrmmdd, godzina jako ułamek doby (kolejność w obrębie dnia); null = to nie data */
function pbCellDate(L, s) {
  var t = String(s).replace(/[\s\u00a0\u202f]+/g, ' ').trim(), us = L.loc === 'en-US', h = 0, m = /(?:,? |T)(\d{1,2}):(\d\d)(?::(\d\d)(?:[.,]\d+)?)?(?: ?([ap])\.?m\.?)?(?:Z|[+-]\d\d:?\d\d)?$/i.exec(t);
  if (m) { h = +m[1]; if (m[4]) h = h % 12 + (/p/i.test(m[4]) ? 12 : 0); if (h > 23 || +m[2] > 59) return null; h = (h * 3600 + m[2] * 60 + (+m[3] || 0)) / 86400; t = t.slice(0, m.index); }
  t = t.replace(/(\d) ?r\.?$/i, '$1');   // „05.01.2020 r.”
  var out = function (y, mo, d) { return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? y * 1e4 + mo * 100 + +d + h : null; };
  // rok z dwóch cyfr tylko przy pełnym zapisie „05.01.20”, żeby numer „1.2.34” nie stał się datą
  if ((m = /^(\d{1,2}) ?[.\/-] ?(\d{1,2}) ?[.\/-] ?(\d{4})$/.exec(t) || /^(\d\d)[.\/](\d\d)[.\/](\d\d)$/.exec(t))) { var y = +m[3]; if (m[3].length < 3) y += y < 70 ? 2000 : 1900; return us ? out(y, +m[1], +m[2]) : out(y, +m[2], +m[1]); }
  if ((m = /^(\d{4}) ?([.\/-]) ?(\d{1,2}) ?\2 ?(\d{1,2})$/.exec(t))) return out(+m[1], +m[3], +m[4]);
  var w = (m = /^(\d{1,2})\.? (?:de )?([^\d\s.,]{3,})\.?,? (?:de )?(\d{4})$/.exec(t)) ? [m[3], m[2], m[1]] : (m = /^([^\d\s.,]{3,})\.? (\d{1,2}),? (\d{4})$/.exec(t)) ? [m[3], m[1], m[2]] : null; if (!w) return null;
  // nazwa miesiąca w języku panelu albo po angielsku, cała lub skrócona; lista zapamiętana, bo jej ułożenie jest wolne
  var all = pbCellDate.mon = pbCellDate.mon || {}, ms = all[L.loc], i, j;
  if (!ms) for (ms = all[L.loc] = [], i = 0; i < 12; i++) for (j = 0; j < 4; j++) ms.push([i + 1, new Date(Date.UTC(2020, i, 5)).toLocaleDateString(j < 2 ? L.loc : 'en-US', j % 2 ? { month: 'long', timeZone: 'UTC' } : { day: 'numeric', month: 'long', timeZone: 'UTC' }).toLowerCase().replace(/^[\d.\s]+(de )?|\s*\d+$/g, '')]);
  for (i = 0; i < ms.length; i++) if (ms[i][1].indexOf(w[1].toLowerCase()) === 0) return out(+w[0], ms[i][0], +w[2]);
  return null;
}
/* data albo liczba z jednostką („49,00 zł”, „12%”) → liczba do porównania; null = zwykły tekst (toString – trafia też na stronę) */
function pbCellVal(L, s) {
  var t = s.replace(/[\s\u00a0\u202f]/g, '').replace(/\u2212/g, '-'), m, d = pbCellDate(L, s); if (d !== null) return d;
  if ((m = L.time(s))) return +m;
  m = /^([-+]?)[$\u20ac\u00a3\u00a5]?([-+]?\d[\d.,]*)[^\d.,]{0,6}$/.exec(t);
  return m ? (m[1] === '-' ? -1 : 1) * L.num(m[2]) : null;
}
/* Kolory warunkowe: tło i tekst komórki (r, c) wg reguł; T = widoczne teksty tabeli, cs = ile kolumn zajmuje komórka.
   Tło i tekst rozstrzygają się osobno: dla każdego wygrywa pierwsza pasująca reguła, która go zmienia. */
function pbTint(L, rules, T, r, c, cs) {
  var out = { bg: '', fg: '' }, low = function (s) { return String(s).trim().toLowerCase(); };
  var hit = function (u, s) {
    s = String(s == null ? '' : s).trim(); if (u.op === 'empty') return !s;
    if (u.op === 'past' || u.op === 'today' || u.op === 'soon') {   // liczone w dniu otwarcia strony, wg zegara odwiedzającego
      var d = pbCellDate(L, s), z = new Date(), n; if (d === null) return false; d = Math.floor(d);
      n = Math.round((Date.UTC(Math.floor(d / 1e4), Math.floor(d / 100) % 100 - 1, d % 100) - Date.UTC(z.getFullYear(), z.getMonth(), z.getDate())) / 864e5);
      return u.op === 'past' ? n < 0 : u.op === 'today' ? n === 0 : n >= 0 && n <= (parseInt(u.v, 10) || 0);
    }
    if (!s || !String(u.v).trim()) return false;
    if (u.op === 'has') return low(s).indexOf(low(u.v)) >= 0;
    var a = pbCellVal(L, s), b = pbCellVal(L, String(u.v)), nums = a !== null && b !== null;
    if (u.op === 'eq' || u.op === 'ne') return (nums ? a === b : low(s) === low(u.v)) === (u.op === 'eq');
    return nums && (u.op === 'lt' ? a < b : a > b);
  };
  rules.forEach(function (u) {
    if ((out.bg || !u.bg) && (out.fg || !u.fg)) return;
    var on = false; for (var k = 0; k < T[r].length; k++) if ((u.c < 0 || u.c === k) && (u.row || (k >= c && k < c + cs)) && hit(u, T[r][k])) on = true;
    if (on) { out.bg = out.bg || u.bg; out.fg = out.fg || u.fg; }
  });
  return out;
}
/* formuły w tabeli liczą się na stronie na nowo, więc po każdym przeliczeniu kolory też; reguły z datą zależą od dnia, więc strona liczy je po otwarciu */
function pbRuleHook(L) {
  Array.prototype.forEach.call(document.querySelectorAll('[data-pbrules]'), function (box) {
    var rules = JSON.parse(box.getAttribute('data-pbrules')), lim = box.getAttribute('data-rr').split(','), at = L.grid(box), T = at.map(function (row) { return row.map(function (o) { return o.td.textContent; }); });
    at.forEach(function (row, r) {
      if (r < +lim[0] || r >= +lim[1]) return;
      row.forEach(function (o, c) {
        if (o.r !== r || o.c !== c) return;
        var td = o.td, t = pbTint(L, rules, T, r, c, o.cs), s = td.pbSlot || { l: td.getAttribute('data-l'), b: td.getAttribute('data-b') }, own = t.bg || td.getAttribute('data-bo');   // pbSlot: miejsce komórki po posortowaniu
        if (own) td.setAttribute('data-o', own); else td.removeAttribute('data-o');
        td.style.background = (s.l ? s.l + ',' : '') + (own || s.b); td.style.color = t.fg || td.getAttribute('data-co') || '';
      });
    });
  });
}
/* sortowanie i szukanie w Podglądzie i na wyeksportowanej stronie (toString – bez odwołań do edytora).
   Przestawiane są całe wiersze; połączone scaloną komórką trzymają się razem. Tło pasków i linie należą do miejsca w tabeli, a nie do wiersza. */
function pbTableUi(L) {
  var off = function () { return L.tipOff && L.tipOff(); }, each = function (l, f) { Array.prototype.forEach.call(l, f); };
  var fold = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0142/g, 'l'); };
  var val = function (s) { return pbCellVal(L, s); };
  var setup = function (box) {
    var t = box.querySelector('table'); if (t.pbUi) return t.pbUi;
    var rows = Array.prototype.slice.call(t.querySelectorAll('tr')), at = L.grid(t), end = rows.length - (box.getAttribute('data-foot') ? 1 : 0), r, h = 0, simple = true, groups = [];
    var reach = function (a) { var b = a + 1; for (var i = a; i < b && i < rows.length; i++) at[i].forEach(function (o) { b = Math.max(b, o.r + o.rs); }); return b; };
    if (box.getAttribute('data-head')) h = reach(0);
    for (r = h; r < end;) { var b = reach(r); if (b > end) { end = r; break; } groups.push({ a: r, b: b }); r = b; }
    for (r = h; r < end; r++) at[r].forEach(function (o) { if (o.rs * o.cs > 1) simple = false; });
    var line = ''; groups.forEach(function (g) { at[g.b - 1].forEach(function (o) { line = line || o.td.style.borderBottom; }); });
    t.pbRows = rows;
    return (t.pbUi = { t: t, rows: rows, at: at, groups: groups, simple: simple, line: line, foot: rows[end] || null, c: -1, d: 0, slot: groups.map(function (g) { return at[g.a].map(function (o) { return { l: o.td.getAttribute('data-l'), b: o.td.getAttribute('data-b'), bb: o.td.style.borderBottom }; }); }) });
  };
  var apply = function (box) {
    var u = setup(box), list = u.groups.slice(), id = box.getAttribute('data-q'), f = null, body = u.rows[0].parentNode, txt = function (g) { return u.at[g.a][u.c].td.textContent.trim(); };
    if (id) each(document.querySelectorAll('[data-pbid]'), function (n) { if (!f && n.getAttribute('data-pbid') === id) f = n; });
    if (u.d) {
      var ks = list.map(function (g, i) { var s = txt(g); return { g: g, i: i, s: s, v: val(s) }; });
      ks.sort(function (a, b) {
        if (!a.s || !b.s) return a.s ? -1 : b.s ? 1 : a.i - b.i;   // puste zawsze na końcu
        if ((a.v === null) !== (b.v === null)) return (a.v === null ? 1 : -1) * u.d;   // „—” albo „brak” nie zmienia kolejności liczb
        return ((a.v !== null ? a.v - b.v : 0) || a.s.localeCompare(b.s, L.loc, { numeric: true, sensitivity: 'base' })) * u.d || a.i - b.i;
      });
      list = ks.map(function (k) { return k.g; });
    }
    var words = fold(f ? f.value || '' : '').split(/\s+/).filter(Boolean), seen = [];
    list.forEach(function (g) {
      var trs = u.rows.slice(g.a, g.b), s = words.length ? fold(trs.map(function (tr) { return Array.prototype.map.call(tr.children, function (c) { return c.textContent; }).join(' '); }).join(' ')) : '';
      var on = words.every(function (w) { return s.indexOf(w) >= 0; }); if (on) seen.push(g);
      trs.forEach(function (tr) { tr.style.display = on ? '' : 'none'; body.insertBefore(tr, u.foot); });
    });
    seen.forEach(function (g, p) {
      var last = !u.foot && p === u.groups.length - 1;
      u.at[g.b - 1].forEach(function (o, c) {
        if (!u.simple) { if (u.line) o.td.style.borderBottom = last ? '' : u.line; return; }
        var s = u.slot[p][c], own = o.td.getAttribute('data-o'); if (s.l === null) return;
        o.td.pbSlot = s; o.td.style.borderBottom = s.bb; o.td.style.background = (s.l ? s.l + ',' : '') + (own || s.b);
      });
    });
    if (u.none) { u.none.parentNode.removeChild(u.none); u.none = null; }
    if (words.length && !seen.length) {
      var tr = document.createElement('tr'), td = document.createElement('td'); td.colSpan = u.at[0].length; td.textContent = box.getAttribute('data-none');
      td.style.cssText = 'padding:12px;text-align:center;opacity:.65'; tr.appendChild(td); body.insertBefore(tr, u.foot); u.none = tr;
    }
    u.t.style.height = words.length ? 'auto' : '100%';   // inaczej pozostałe wiersze rozciągnęłyby się na całą tabelę
    each(box.querySelectorAll('[data-sortc]'), function (n) {
      var d = +n.getAttribute('data-sortc') === u.c ? u.d : 0, p = n.querySelectorAll('path');
      n.setAttribute('aria-sort', d > 0 ? 'ascending' : d < 0 ? 'descending' : 'none');
      if (p.length > 1) { p[0].setAttribute('opacity', d > 0 ? 1 : d < 0 ? .15 : .45); p[1].setAttribute('opacity', d < 0 ? 1 : d > 0 ? .15 : .45); }
    });
  };
  var sort = function (ev) {
    var n = ev.target && ev.target.closest ? ev.target.closest('[data-sortc]') : null; if (!n || off()) return;
    if (ev.type === 'keydown') { if (ev.key !== 'Enter' && ev.key !== ' ') return; ev.preventDefault(); }
    var box = n.closest('[data-pbtu]'), u = setup(box), c = +n.getAttribute('data-sortc');
    if (u.c !== c) { u.c = c; u.d = 1; } else u.d = u.d === 1 ? -1 : u.d ? 0 : 1;   // rosnąco → malejąco → kolejność początkowa
    apply(box);
  };
  document.addEventListener('click', sort); document.addEventListener('keydown', sort);
  document.addEventListener('input', function (ev) {
    var id = ev.target && ev.target.getAttribute ? ev.target.getAttribute('data-pbid') : null; if (!id || off()) return;
    each(document.querySelectorAll('[data-pbtu]'), function (b) { if (b.getAttribute('data-q') === id) apply(b); });
  });
  if (!off()) each(document.querySelectorAll('[data-pbtu][data-q]'), apply);   // pole może mieć wartość początkową
}
/* ---------- kolory warunkowe: x.rules = [{ c: kolumna lub -1 (wszystkie), op, v, bg, fg, row }] ---------- */
const RULE_OPS = [['lt', 'jest mniejsze niż'], ['gt', 'jest większe niż'], ['eq', 'jest równe'], ['ne', 'jest różne od'], ['has', 'zawiera'], ['empty', 'jest puste'], ['past', 'data przed dzisiaj'], ['today', 'dzisiejsza data'], ['soon', 'data w ciągu … dni']], RULE_MAX = 20;
const RULE_DAY = ['past', 'today', 'soon'], tblDayRules = el => tblRules(el).some(u => RULE_DAY.includes(u.op) && (u.bg || u.fg));
const RULE_CLR = [['#fee2e2', '#b91c1c'], ['#dcfce7', '#15803d'], ['#fef9c3', '#a16207'], ['#dbeafe', '#1d4ed8']];
// plik mógł być zmieniony ręcznie, a kolory trafiają do stylów strony
const tblRules = el => (Array.isArray(el.rules) ? el.rules : []).filter(u => u && typeof u === 'object' && RULE_OPS.some(o => o[0] === u.op)).slice(0, RULE_MAX)
  .map(u => ({ c:Number.isInteger(u.c) && u.c >= 0 ? u.c : -1, op:u.op, v:String(u.v ?? '').slice(0, 200), bg:clrHex(u.bg), fg:clrHex(u.fg), row:!!u.row }));
const tblSetRules = (x, l) => { if (l.length) x.rules = l; else delete x.rules; };
function tblRuleOp(x, p, i) {
  const l = tblRules(x);
  if (p === 'ruleadd') { const rg = tcRange(x), k = RULE_CLR[l.length % RULE_CLR.length]; if (l.length >= RULE_MAX) return; l.push({ c:rg && rg.c1 === rg.c2 ? rg.c1 : -1, op:'lt', v:'0', bg:k[0], fg:k[1], row:false }); }
  else if (p === 'ruledel') l.splice(i, 1);
  else if (p === 'ruleup' && i > 0) l.splice(i - 1, 0, l.splice(i, 1)[0]);
  tblSetRules(x, l);
}
function tblRulesHtml(e) {
  const l = tblRules(e), R = tblRows(e), nc = R[0].length, head = e.headerRow !== false;
  const colName = c => { const n = c + 1, t = head && c < nc ? R[0][c].trim().slice(0, 30) : ''; return t ? n + '. ' + t : PB.i18n.t('Kolumna ' + n); };
  const cols = u => `<option value="-1">Wszystkie kolumny</option>` + Array.from({ length:Math.max(nc, u.c + 1) }, (_, c) => `<option value="${c}" data-no-i18n ${u.c === c ? 'selected' : ''}>${esc(colName(c))}</option>`).join('');
  const clr = (u, i, k, name) => `<div class="flex items-center gap-1.5"><label class="chk"><input type="checkbox" data-rule="${i}:${k}on" ${u[k] ? 'checked' : ''}> ${name}</label>${u[k] ? `<input class="clr" type="color" data-rule="${i}:${k}" value="${u[k]}" aria-label="${name}">` : ''}</div>`;
  return `<div class="space-y-2 rounded-md border border-ink-700 p-2"><span class="lbl">Kolory warunkowe</span>` + l.map((u, i) => `<div class="space-y-1.5 rounded-md bg-ink-950 p-2">
      <div class="flex items-center gap-1"><select class="field min-w-0 flex-1" data-rule="${i}:c" aria-label="Kolumna">${cols(u)}</select>${i ? `<button class="ib ib-sm" data-act="tbl:ruleup:${i}" title="Przesuń regułę wyżej"><span class="inline-flex rotate-180">${ic('chevron')}</span></button>` : ''}<button class="ib ib-sm" data-act="tbl:ruledel:${i}" title="Usuń regułę">${ic('x')}</button></div>
      <div class="flex gap-1.5"><select class="field min-w-0 flex-1" data-rule="${i}:op" aria-label="Warunek">${RULE_OPS.map(([k, n]) => `<option value="${k}" ${u.op === k ? 'selected' : ''}>${n}</option>`).join('')}</select>${['empty', 'past', 'today'].includes(u.op) ? '' : u.op === 'soon' ? `<label class="flex w-24 shrink-0 items-center gap-1.5 text-[11px] text-ink-400"><input class="field min-w-0 flex-1" type="number" min="0" max="3650" data-rule="${i}:v" value="${esc(u.v)}" aria-label="Liczba dni"> dni</label>` : `<input class="field min-w-0 flex-1" type="text" maxlength="200" data-rule="${i}:v" value="${esc(u.v)}" aria-label="Wartość">`}</div>
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">${clr(u, i, 'bg', 'Tło')}${clr(u, i, 'fg', 'Tekst')}<label class="chk"><input type="checkbox" data-rule="${i}:row" ${u.row ? 'checked' : ''}> Cały wiersz</label></div></div>`).join('') +
    `<button class="btn w-full justify-center" data-act="tbl:ruleadd" ${l.length >= RULE_MAX ? 'disabled' : ''} title="Komórka zmienia kolor zależnie od wartości, np. liczby poniżej zera na czerwono">${ic('plus')} Dodaj regułę</button>` +
    (l.length ? '<p class="text-[10px] leading-snug text-ink-500">Gdy pasuje kilka reguł, wygrywa ta wyżej. Porównywać można liczby (także z walutą lub %), daty i teksty.</p>' + (l.some(u => RULE_DAY.includes(u.op)) ? '<p class="text-[10px] leading-snug text-ink-500">Zapisana strona liczy dni od nowa przy każdym otwarciu. Data może mieć zapis 2027-01-31 lub 31.01.2027.</p>' : '') : '') + '</div>';
}
/* pola reguł: podczas pisania zmienia się tylko płótno, żeby nie tracić fokusu w panelu */
document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset || !t.dataset.rule || !t.closest('#inspector')) return;
  const x = selected()[0]; if (!x || x.type !== 'table') return;
  const [i, k] = t.dataset.rule.split(':'), l = tblRules(x), u = l[+i]; if (!u) return;
  if (k === 'bgon' || k === 'fgon') { const f = k.slice(0, 2); u[f] = t.checked ? RULE_CLR[+i % RULE_CLR.length][f === 'bg' ? 0 : 1] : ''; } else u[k] = k === 'row' ? t.checked : k === 'c' ? +t.value : t.value;
  if (k === 'op' && u.op === 'soon' && !/^\d+$/.test(u.v.trim())) u.v = '7';
  x.rules = l; renderBoard();
});
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.dataset.rule || !t.closest('#inspector')) return; const re = /:(op|bgon|fgon)$/.test(t.dataset.rule), at = t.dataset.rule; commit(); if (re) { renderInspector(); const n = inspector.querySelector(`[data-rule="${at}"]`); if (n) n.focus(); } });
const TBL_FIND = ['search', 'input'];   // pola, którymi można przeszukiwać tabelę
const tblFinders = () => elements.filter(e => TBL_FIND.includes(e.type) && e.aiId);
function tblAddSearch(x) {
  const w = Math.min(220, x.w), h = 36, y = x.y >= h + 8 ? x.y - h - 8 : x.y + x.h + 8, s = mk('search', { x:Math.round(x.x + x.w - w), y:Math.round(y), w, h });
  elements.push(s); x.searchBy = s.aiId;
  toast(y + h > panel.height ? 'Dodano pole szukania pod tabelą, poza dolną krawędzią panelu' : 'Dodano pole szukania');
}
const tblUiFields = e => {
  const L = tblFinders(), on = e.sortable || e.searchBy || tblRules(e).length;
  return `<div class="space-y-2 rounded-md border border-ink-700 p-2"><span class="lbl">Podgląd i strona HTML</span>
    ${F.check('Sortowanie po kliknięciu nagłówka', 'sortable', e.sortable)}
    ${e.sortable && e.headerRow === false ? '<p class="text-[10px] leading-snug text-amber-500">Sortowanie wymaga włączonego nagłówka tabeli.</p>' : ''}
    ${L.length ? F.select('Szukanie w tabeli', 'searchBy', L.some(x => x.aiId === e.searchBy) ? e.searchBy : '', [['', 'Wyłączone'], ...L.map(x => [x.aiId, x.aiId])]) : ''}
    ${L.some(x => x.type === 'search') ? '' : `<button class="btn w-full justify-center" data-act="tbl:addsearch" title="Wstawia przy tabeli pole, które na bieżąco filtruje jej wiersze">${ic('search')} Dodaj pole szukania</button>`}
    ${on ? F.check('Ostatni wiersz to podsumowanie (zostaje na dole)', 'footRow', e.footRow) : ''}</div>
    ${tblRulesHtml(e)}`;
};

// gradient linii wewnętrznych = gradient obramowania; null, gdy obramowanie ma jeden kolor albo linii nie ma
const tblLineGrad = el => +el.borderWidth > 0 && (el.gridMode || 'all') !== 'none' ? parseGradient(el.borderColor) : null;

PB.register('table', {
  name:'Tabela', pl:'Tabela (nagłówek, kolumny, paski)', group:'Dane i obliczenia',
  caps:{ text:1, frame:1, editable:false, linkable:1 },
  defaults: { w:360, h:136, rows:[['Nazwa','Ilość','Cena'],['Produkt A','2','49,00 zł'],['Produkt B','5','19,00 zł'],['Produkt C','1','99,00 zł']], colAlign:['left','center','right'],
headerRow:true, headerCol:false, striped:true, gridMode:'all', cellPad:8, fontSize:13, bgColor:'#ffffff', borderWidth:1, borderColor:'#cbd5e1', radius:6,
headBg:'#1e293b', headColor:'#ffffff', colBg:'#eef2f7', stripeColor:'#f8fafc' },
  render(el, c) { const { attrs, common, T, frame, bc, o, live, exp } = c;
    {
      const rows = tblRows(el), nr = rows.length, nc = rows[0].length, bw = Math.max(0, +el.borderWidth || 0), mode = el.gridMode || 'all';
      const hr = el.headerRow !== false, hc = !!el.headerCol, pad = Math.max(0, +el.cellPad ?? 8);
      const hb = safeColor(el.headBg, '#1e293b'), hcol = safeColor(el.headColor, '#ffffff'), cb = safeColor(el.colBg, '#eef2f7'), sb = safeColor(el.stripeColor, '#f8fafc');
      const line = `${bw || 1}px solid ${bc}`, lg = tblLineGrad(el);   // lg: linie w gradiencie obramowania, rysowane jako tło komórek (zwykłe obramowanie komórki ma tylko jeden kolor)
      const { cw, rh } = tblDims(el), iw = (el.w - 2 * bw) / el.w, ih = (el.h - 2 * bw) / el.h, sum = (a, n) => a.slice(0, n).reduce((x, y) => x + y, 0);   // tabela leży wewnątrz ramki
      const cg = '<colgroup>' + cw.map(v => `<col style="width:${(v / el.w * 100).toFixed(3)}%">`).join('') + '</colgroup>';
      const rg = !exp && !live && !o.snap ? tcRange(el) : null;   // zaznaczone komórki (tylko w edytorze)
      const fx = exp || live || o.snap ? tblCalc(el, rows) : null;   // komórki „=…” (Podgląd, eksport, PNG)
      const hasF = !!fx && rows.some(r => r.some(isFx));
      const ms = tblMerges(el, nr, nc);
      const rules = tblRules(el).filter(u => u.bg || u.fg), tints = {}; let seen = null;
      // wygląd komórki razem z regułami; w edytorze komórka z formułą pokazuje wzór, ale kolor zależy od wyniku
      const cellSt = (r, c) => {
        const s = (el.cells || {})[r + ',' + c] || {}; if (!rules.length || r < (hr ? hEnd : 0) || r >= (el.footRow ? nr - 1 : nr)) return s;
        if (!seen) { const f = fx || tblCalc(el, rows); seen = rows.map((row, i) => row.map((_, j) => { const m = tblSpan(ms, i, j); return f[m.r][m.c] ?? rows[m.r][m.c]; })); }
        const k = r + ',' + c, t = tints[k] = tints[k] || pbTint(PBFX, rules, seen, r, c, tblSpan(ms, r, c).cs);
        return t.bg || t.fg ? { ...s, ...(t.bg ? { bg:t.bg } : {}), ...(t.fg ? { c:t.fg } : {}) } : s;
      };
      const cellBg = (r0, c0) => { const { r:ri, c:ci } = tblSpan(ms, r0, c0), s = cellSt(ri, ci); return s.bg ? safeColor(s.bg, 'transparent') : hr && ri === 0 ? hb : hc && ci === 0 ? cb : el.striped && (ri - (hr ? 1 : 0)) % 2 === 1 ? sb : 'transparent'; };
      /* o.seal (PDF i obraz w skali ułamkowej): komórki stykają się w ułamku piksela i prześwitywałoby między nimi tło, więc każda dostaje cień bez rozmycia,
         który zachodzi pod następną. Obie muszą być kryjące, inaczej cień byłoby widać. */
      const full = b => { const g = parseGradient(b); return g ? g.stops.every(s => clrHex(s.c)) : !!clrHex(b); };
      const seal = (ri, ci) => {
        const g = parseGradient(cellBg(ri, ci)), own = clrHex(cellBg(ri, ci)); if (!full(cellBg(ri, ci))) return '';
        const { rs, cs } = tblSpan(ms, ri, ci);
        const to = (r2, c2, ln, at) => {
          const b = cellBg(r2, c2); if (!Array.from({ length:at[0] === '2' ? rs : cs }, (_, i) => at[0] === '2' ? cellBg(r2 + i, c2) : cellBg(r2, c2 + i)).every(full)) return '';
          if (tblSpan(ms, r2, c2).r < ri && (ln || !own || own !== clrHex(b))) return '';   // sąsiadka scalona z wyższym wierszem jest rysowana wcześniej, więc cień leżałby na niej
          const col = (ln && !lg && clrHex(bc)) || own || clrHex(b) || (g && clrHex(g.stops[g.stops.length - 1].c)); return col ? `${at} 0 0 ${col}` : '';
        };
        const l = [ci + cs < nc ? to(ri, ci + cs, bw && mode === 'all', '2px 0') : '', ri + rs < nr ? to(ri + rs, ci, bw && mode !== 'none', '0 2px') : ''].filter(Boolean);
        return l.length ? `box-shadow:${l.join(',')};` : '';
      };
      // sortowanie i szukanie: tylko Podgląd i strona, nie obrazy ani druk
      const web = (exp || live) && !o.snap && !o.seal, sorts = web && el.sortable && hr, finds = web && el.searchBy && elements.some(x => x.aiId === el.searchBy && !isOut(x)), ruled = web && rules.length > 0 && (hasF || tblDayRules(el));
      let hEnd = 1; for (let r = 0; r < hEnd; r++) ms.forEach(m => { if (m.r === r) hEnd = Math.max(hEnd, r + m.rs); });   // nagłówek może mieć kilka wierszy
      const sortCell = (ri, ci) => { const m = tblSpan(ms, ri, ci); return sorts && m.cs === 1 && m.r + m.rs === hEnd; };
      const body = rows.map((r, ri) => {
        const isH = hr && ri === 0;
        return `<tr style="height:${rh[ri].toFixed(2)}px">` + r.map((txt, ci) => {
          const sp = tblSpan(ms, ri, ci); if (sp.r !== ri || sp.c !== ci) return '';   // zakryta przez scaloną komórkę
          const { rs, cs } = sp, isC = hc && ci === 0 && !isH, tag = isH ? 'th' : isC ? 'th' : 'td', st = cellSt(ri, ci);
          const ta = ['left','center','right'].includes(st.a) ? st.a : ['left','center','right'].includes((el.colAlign || [])[ci]) ? el.colAlign[ci] : (el.textAlign || 'left');
          let s = `padding:${pad}px ${pad + 2}px;text-align:${ta};vertical-align:${{ top:'top', bottom:'bottom' }[st.v] || 'middle'};overflow:hidden;word-break:break-word;white-space:pre-wrap;`;
          if (st.i) s += 'font-style:italic;';
          if (st.u) s += 'text-decoration:underline;';
          if (st.c) s += `color:${safeColor(st.c, 'inherit')};`;
          if (+st.fs) s += `font-size:${+st.fs}px;`;
          const stBg = st.bg ? `background:${safeColor(st.bg, 'transparent')};` : '';
          const selCell = rg && ri >= rg.r1 && ri <= rg.r2 && ci >= rg.c1 && ci <= rg.c2;
          if (bw && mode !== 'none' && !lg) {
            if (ri + rs < nr) s += `border-bottom:${line};`;
            if (mode === 'all' && ci + cs < nc) s += `border-right:${line};`;
          }
          if (isH) s += `background:${hb};color:${hcol};font-weight:700;`;
          else if (isC) s += `background:${cb};font-weight:700;`;
          else if (el.striped && (ri - (hr ? 1 : 0)) % 2 === 1) s += `background:${sb};`;
          s += stBg;
          if (st.b !== undefined) s += `font-weight:${st.b ? 700 : 400};`;
          if (selCell) s += 'outline:2px solid #3b82f6;outline-offset:-2px;';
          const lay = selCell ? [['linear-gradient(rgba(59,130,246,.16),rgba(59,130,246,.16))', '0 0/auto']] : [];
          if (lg) {
            const x = bw + sum(cw, ci) * iw, y = bw + sum(rh, ri) * ih, w = (sum(cw, ci + cs) - sum(cw, ci)) * iw, h = (sum(rh, ri + rs) - sum(rh, ri)) * ih, cut = b => gradPart(lg, el.w, el.h, b);
            if (ri + rs < nr) lay.push([cut({ x, y:y + h - bw, w, h:bw }), `0 100%/100% ${bw}px no-repeat`]);
            if (mode === 'all' && ci + cs < nc) lay.push([cut({ x:x + w - bw, y, w:bw, h }), `100% 0/${bw}px 100% no-repeat`]);
          }
          if (lay.length) {   // tło komórki idzie pod linie: gradient jako ostatnia warstwa, a jeden kolor na jej końcu
            s += `background:${lay.map(([g, at]) => g + ' ' + at).join(',')},${cellBg(ri, ci)};`;
          }
          if (o.seal) s += seal(ri, ci);
          let ui2 = '', arrow = '';
          if (sortCell(ri, ci)) {
            s += 'position:relative;cursor:pointer;user-select:none;-webkit-user-select:none;';
            ui2 = ` data-sortc="${ci}" tabindex="0" aria-sort="none"${tag === 'td' ? ' role="columnheader"' : ''}`;
            arrow = `<svg aria-hidden="true" width="7" height="12" viewBox="0 0 7 12" fill="currentColor" style="position:absolute;${ta === 'right' ? 'left' : 'right'}:2px;top:50%;margin-top:-6px;pointer-events:none"><path d="M3.5 0 7 5H0z" opacity=".45"/><path d="M3.5 12 0 7h7z" opacity=".45"/></svg>`;
          } else if ((sorts || finds || ruled) && ri >= (hr ? hEnd : 0)) {
            const base = hc && ci === 0 ? cb : el.striped && (ri - (hr ? 1 : 0)) % 2 === 1 ? sb : 'transparent';
            ui2 = ` data-l="${esc(lg ? lay.map(([g, at]) => g + ' ' + at).join(',') : '')}" data-b="${esc(base)}"${st.bg ? ` data-o="${esc(safeColor(st.bg, 'transparent'))}"` : ''}`;
            const own = (el.cells || {})[ri + ',' + ci] || {}; if (ruled) ui2 += (own.bg ? ` data-bo="${esc(safeColor(own.bg, 'transparent'))}"` : '') + (own.c ? ` data-co="${esc(safeColor(own.c, 'inherit'))}"` : '');
          }
          const nf = tblNf(el, ri, ci), fv = fx ? fx[ri][ci] : nf && !isFx(txt) ? tblPlain(txt, nf) : null;
          return `<${tag}${isH ? ` scope="col${cs > 1 ? 'group' : ''}"` : isC ? ` scope="row${rs > 1 ? 'group' : ''}"` : ''}${cs > 1 ? ` colspan="${cs}"` : ''}${rs > 1 ? ` rowspan="${rs}"` : ''}${fv !== null && !o.snap ? ` data-pbc="${esc(txt)}"${nf && isFx(txt) ? ` data-nf="${nf}"` : ''}` : ''}${ui2} style="${s}">${esc(fv !== null ? fv : txt)}${arrow}</${tag}>`;
        }).join('') + '</tr>';
      }).join('');
      let hdl = '';   // uchwyty do przeciągania granic (tylko w edytorze, dla zaznaczonej tabeli)
      if (!exp && !live && !o.snap && !isLock(el) && selIds.length === 1 && selIds[0] === el.id) {
        let acc = 0;
        cw.slice(0, -1).forEach((v, i) => { acc += v; hdl += `<div class="tblh" data-tcol="${i}" style="left:calc(${(acc / el.w * 100).toFixed(3)}% - calc(5px * var(--iz)));top:0;width:calc(10px * var(--iz));height:100%;cursor:col-resize"></div>`; });
        acc = 0;
        rh.slice(0, -1).forEach((v, i) => { acc += v; hdl += `<div class="tblh" data-trow="${i}" style="top:calc(${(acc / el.h * 100).toFixed(3)}% - calc(5px * var(--iz)));left:0;height:calc(10px * var(--iz));width:100%;cursor:row-resize"></div>`; });
      }
      const da = sorts || finds ? ` data-pbtu${hr ? ' data-head="1"' : ''}${el.footRow ? ' data-foot="1"' : ''}${finds ? ` data-q="${esc(el.searchBy)}" data-none="${esc(pxt('none'))}"` : ''}` : '';
      const dr = ruled ? ` data-pbrules="${esc(JSON.stringify(rules))}" data-rr="${hr ? hEnd : 0},${el.footRow ? nr - 1 : nr}"` : '';
      return `<div${attrs}${hasF && !o.snap ? ' data-pbtbl' : ''}${da}${dr} style="${common}${T}${frame}overflow:hidden;"><table style="width:100%;height:100%;border-collapse:${o.seal ? 'separate;border-spacing:0' : 'collapse'};table-layout:fixed;font:inherit;color:inherit;">${cg}${body}</table>${hdl}</div>`;
    }
  },
  inspector: (e) => tablePicker(e),
  /* pasek formatowania komórek nad zaznaczoną tabelą (null = zwykły pasek) */
  ftb(e, caseMenu) {
    const rgc = tcRange(e); if (!rgc) return null;
        const st = (e.cells || {})[rgc.r1 + ',' + rgc.c1] || {}, hd = (e.headerRow !== false && rgc.r1 === 0) || (e.headerCol && rgc.c1 === 0);
    const al = st.a || (e.colAlign || [])[rgc.c1] || e.textAlign || 'left', va = st.v || 'middle', nk = nfKind(tblNf(e, ...nfCell(e, rgc))), bold = st.b !== undefined ? st.b : hd;
    const cb = (act, icon, title, on) => `<button class="ib ${on ? 'on' : ''}" data-act="${act}" title="${title}">${ic(icon, 'w-4 h-4')}</button>`;
    const tb = (act, txt, title) => `<button class="btn btn-sm" data-act="${act}" title="${title}">${txt}</button>`;
    const n = tcSingle(e, rgc) ? 1 : (rgc.r2 - rgc.r1 + 1) * (rgc.c2 - rgc.c1 + 1);
    return (
      `<span class="px-1.5 text-[10px] font-semibold text-ink-300" title="Zaznaczone komórki (Shift+klik = zakres)">${n > 1 ? n + ' kom.' : 'Komórka ' + (rgc.r1 + 1) + '·' + (rgc.c1 + 1)}</span><div class="sep mx-1"></div>` +
      cb('tc:b', 'bold', 'Pogrubienie komórki', bold) + cb('tc:i', 'italic', 'Kursywa', st.i) + cb('tc:u', 'underline', 'Podkreślenie', st.u) + cb('case:menu', 'upper', 'Zmień wielkość liter w komórkach', ui.caseMenu) +
      `<input type="number" data-cellprop="fs" min="1" max="1920" value="${+st.fs || +e.fontSize || 14}" title="Rozmiar czcionki komórki" class="mx-0.5 h-7 w-11 rounded-md border border-ink-600 bg-ink-950 text-center text-[11px] text-ink-100 outline-none focus:border-brand">` +
      `<input type="color" data-cellprop="c" value="${toHex(st.c || e.textColor)}" title="Kolor tekstu komórki" class="clr-r h-7 w-7 cursor-pointer ${clrLinkOf({ dataset:{ cellprop:'c' } }) ? 'ring-2 ring-brand' : ''}">` +
      `<input type="color" data-cellprop="bg" value="${toHex(st.bg || (hd ? e.headBg : e.bgColor === 'transparent' ? '#ffffff' : e.bgColor))}" title="Kolor tła komórki" class="clr-r ml-1.5 h-7 w-7 cursor-pointer ${clrLinkOf({ dataset:{ cellprop:'bg' } }) ? 'ring-2 ring-brand' : ''}">` +
      `<div class="sep mx-1"></div>` +
      cb('tc:a:left', 'taL', 'Do lewej', al === 'left') + cb('tc:a:center', 'taC', 'Wyśrodkuj poziomo', al === 'center') + cb('tc:a:right', 'taR', 'Do prawej', al === 'right') +
      cb('tc:va:top', 'aT', 'Do góry komórki', va === 'top') + cb('tc:va:middle', 'aM', 'Środek komórki (pion)', va === 'middle') + cb('tc:va:bottom', 'aB', 'Do dołu komórki', va === 'bottom') +
      `<div class="sep mx-1"></div><span class="inline-flex items-center gap-0.5"><select data-cellnf class="mx-0.5 h-7 w-[86px] rounded-md border border-ink-600 bg-ink-950 px-1 text-[11px] text-ink-100 outline-none focus:border-brand" title="Format liczb w komórkach">${
        [['', 'Bez formatu'], ['num', 'Liczba'], ['int', 'Liczba bez odstępów'], ['pct', 'Procent']].map(([k, l]) => `<option value="${k}" ${nk === k ? 'selected' : ''}>${l}</option>`).join('')}<optgroup label="Kwota">${
        Object.entries(PBFX.cur).map(([k, l]) => `<option value="${k}" data-no-i18n ${nk === k ? 'selected' : ''}>${l === k ? k : `${l} (${k})`}</option>`).join('')}</optgroup></select>` +
      tb('tc:dec:-1', '−,0', 'Mniej miejsc po przecinku') + tb('tc:dec:1', '+,0', 'Więcej miejsc po przecinku') + '</span>' +
      `<div class="sep mx-1"></div>` +
      tb('tc:selrow', 'Wiersz', 'Zaznacz cały wiersz') + tb('tc:selcol', 'Kolumna', 'Zaznacz całą kolumnę') +
      (n > 1 ? tb('tc:merge', 'Scal', 'Scal zaznaczone komórki w jedną') : '') + (tcMerges(e, rgc).length ? tb('tc:split', 'Rozdziel', 'Rozdziel scalone komórki') : '') +
      `<div class="sep mx-1"></div>` +
      tb('tc:fill', '↓ Wypełnij', 'Kopiuje pierwszą zaznaczoną komórkę w dół. Numery wierszy w formule zmieniają się same') +
      tb('tc:insrow:above', '+W↑', 'Wstaw wiersz powyżej') + tb('tc:insrow:below', '+W↓', 'Wstaw wiersz poniżej') +
      tb('tc:inscol:left', '+K←', 'Wstaw kolumnę z lewej') + tb('tc:inscol:right', '+K→', 'Wstaw kolumnę z prawej') +
      `<button class="btn btn-sm hover:!bg-red-950 hover:!text-red-400" data-act="tc:delrow" title="Usuń zaznaczone wiersze">−W</button><button class="btn btn-sm hover:!bg-red-950 hover:!text-red-400" data-act="tc:delcol" title="Usuń zaznaczone kolumny">−K</button>` +
      `<div class="sep mx-1"></div>` + tb('tc:clear', 'Wyczyść', 'Usuń formatowanie komórek') + cb('tc:exit', 'x', 'Zakończ edycję komórek (Esc) – wróć do całej tabeli') + caseMenu);
  },
  acts: ['tbl', 'tc'],
  onAction(els, k, p, v) {
    if (k === 'tbl') {
      if (p === 'addsearch') { tblAddSearch(els[0]); return true; }
      if (/^rule/.test(p)) { tblRuleOp(els[0], p, +v); return true; }
      if (p === 'csv') { csvPick(els[0].id, csvToTable); return false; }
      if (p === 'csvout') { csvSave(els[0]); return false; }
      if (p === 'xlsx') { xlsxSave(els[0]); return false; }
      els.forEach(x => tblOp(x, p, +v));
      if (p === 'fith' && els.some(x => x.y + x.h > panel.height)) toast('Tabela sięga teraz poza dolną krawędź panelu');
      return true;
    }
    return !!(els[0] && tcAction(els[0], p, v));
  }
});
