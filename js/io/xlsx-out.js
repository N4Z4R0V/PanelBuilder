'use strict';
/* =====================================================================
   ZAPIS TABELI DO EXCELA (.xlsx)
   Wygląd komórek bierzemy z narysowanej tabeli, więc nagłówek, paski, style komórek i kolory warunkowe są takie same jak na stronie.
   Liczby, kwoty, procenty i daty trafiają do pliku jako wartości z formatem. Formuła zostaje formułą tylko wtedy, gdy Excel policzy to samo:
   nasze tabele traktują np. „3 szt.” jak 3, a puste pole w średniej jak zero. W pozostałych przypadkach (i przy polach formularza) zapisujemy wynik.
   ===================================================================== */
const XO_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', XO_NO = new Error('formula');
const xoEsc = s => esc(String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, ''));
const xoRef = (r, c) => tblRefOut({ r, c, fc:'', fr:'' });

/* wpisany tekst → { k:'blank' | 'n' | 'd' | 'h' | 't', v, code }; code = format liczby w zapisie Excela */
function xoPlain(raw, nf) {
  const s = String(raw).replace(/[\u00a0\u202f]/g, ' ').replace(/\u2212/g, '-').trim(), pl = PBFX.num('1,5') === 1.5; if (!s) return { k:'blank' };
  const d = /^\d{1,4} ?[.\/-] ?\d{1,2} ?[.\/-] ?\d{1,4}(?!\d)/.test(s) ? pbCellDate(PBFX, s) : null;
  if (d !== null) {
    const n = Math.floor(d), day = Date.UTC(Math.floor(n / 1e4), Math.floor(n / 100) % 100 - 1, n % 100) / 864e5 + 25569, h = Math.round((d - n) * 86400) / 86400;
    if (day > 60) return { k:'d', v:day + h, code:xoDate(/^\d{4}/.test(s) ? '-' : (/[.\/-]/.exec(s) || ['.'])[0], /^\d{4}/.test(s)) + (/\d:\d/.test(s) ? ' hh:mm' + (/:\d\d:\d/.test(s) ? ':ss' : '') : '') };   // Excel nie zna dat sprzed 1900 roku
  }
  const h = PBFX.time(s); if (h && +h >= 0) return { k:'h', v:h / 24, code:/m\.?$/i.test(s) ? `h:mm${h.pbt > 1 ? ':ss' : ''} AM/PM` : /^0\d/.test(s) ? 'hh:mm' + (h.pbt > 1 ? ':ss' : '') : xoTime(h) };
  const m = /^(-?) ?([$€£₴]?) ?(-?)(\d[\d ., ]*?) ?([^\d\s.,+-][^\d]*)?$/.exec(s), u = m && (m[2] || m[5] || '').trim().toLowerCase(), code = u && Object.keys(PBFX.cur).find(k => [k.toLowerCase(), PBFX.cur[k].toLowerCase()].includes(u));
  const t = m && m[4].trim(), ok = m && !(m[2] && m[5]) && (!u || u === '%' || code) && (pl ? /^(\d+|\d{1,3}( \d{3})+|\d{1,3}(\.\d{3})+(?=,))(,\d+)?$|^\d+\.\d+$/ : /^(\d+|\d{1,3}([ ,]\d{3})+)(\.\d+)?$/).test(t);
  if (!ok || /^0\d/.test(t) || t.replace(/\D/g, '').length > 15) return { k:'t', v:String(raw) };   // „007” i długie numery kont straciłyby cyfry
  const v = (m[1] || m[3] ? -1 : 1) * PBFX.num(t) / (u === '%' ? 100 : 1), dec = (/[.,](\d+)$/.exec(pl || t.includes('.') ? t : '') || ['', ''])[1].length, grp = pl ? /[ ]|\..*,/.test(t) : /[ ,]/.test(t);
  return { k:'n', v:+v.toPrecision(15), code:nf && tblPlain(raw, nf) !== null ? xoCode(nf, v) : xoCode(`${u === '%' ? 'pct' : code ? 'cur' : 'num'},${dec},${grp ? 1 : 0},${code || ''}`) };
}
const xoTime = h => '[h]:mm' + (h.pbt > 1 ? ':ss' : '');   // nawias: suma godzin może przekroczyć dobę
function xoDate(sep, iso) { const s = sep === '/' ? '\\/' : sep; return iso ? 'yyyy-mm-dd' : (PBFX.loc === 'en-US' ? ['mm', 'dd', 'yyyy'] : ['dd', 'mm', 'yyyy']).join(s); }   // sam ukośnik Excel zamieniłby na separator dat z ustawień Windows
function xoCode(spec, v = 0) {
  const [k, d, g, code] = spec.split(','), n = (g === '1' ? '#,##0' : '0') + (+d ? '.' + '0'.repeat(+d) : ''), u = PBFX.cur[code]; if (k === 'pct') return n + '%';
  if (k === 'cur') return /^en/.test(PBFX.loc) && /^[$€£]$/.test(u) ? `"${u}"${n}` : `${n}"\u00a0${u}"`;
  return n === '0' && Number.isInteger(v) ? '' : n;   // pusty = ogólny; pokazałby jednak miejsca po przecinku, które tabela zaokrągla
}
/* Formuła tabeli → formuła Excela albo wyjątek. cell(k, w) = typ komórki, range(a, b) = co jest w zakresie.
   Typy: n liczba, b prawda/fałsz, s tekst, d data, h godzina (u nas w godzinach, w Excelu jako część doby), m różne. p = siła wiązania, żeby nawiasy stały tylko tam, gdzie trzeba. */
function xoFormula(src, cell, range) {
  const t = PBFX.lex(src); let i = 0;
  const no = () => { throw XO_NO; }, isO = v => !!t[i] && t[i].k === 'o' && t[i].v === v, N = (s, p, ty, more) => ({ s, p, t:ty, ...more }), f = (n, ...a) => N(`${n}(${a.join(',')})`, 9, 'n');
  const wrap = (x, p) => x.p < p ? `(${x.s})` : x.s, num = x => x.t === 'n' ? x : x.t === 'h' ? N(wrap(x, 4) + '*24', 4, 'n') : x.t === 'b' ? f('N', x.s) : no(), val = x => x.t === 'b' ? num(x) : x, cond = x => 'nb'.includes(x.t) ? x : no();
  const hour = x => x.t === 'h' ? x : x.lit !== undefined && PBFX.time(x.lit) ? clock(x.lit) : x.s === '0' || x.blank ? { ...x, t:'h' } : N(wrap(num(x), 4) + '/24', 4, 'h'), clock = s => { const q = Math.round(PBFX.time(s) * 3600); return q < 0 ? no() : N(`${q}/86400`, 4, 'h'); }, sec = x => f('ROUND', x.s, 9);   // porównania: ułamki doby różnią się na dalekich miejscach
  const lit = s => { const d = pbCellDate(PBFX, s); if (d === null) no(); const n = Math.floor(d); return N(`DATE(${Math.floor(n / 1e4)},${Math.floor(n / 100) % 100},${n % 100})`, 9, 'd'); }, date = x => x.t === 'd' ? x : x.lit !== undefined ? lit(x.lit) : no();
  const bin = (a, o, b, p, ty) => N(wrap(a, p) + o + wrap(b, p + 1), p, ty);
  const cm = () => {
    let a = cc();
    while (t[i] && t[i].k === 'o' && /^(<|>|<=|>=|=|==|!=|<>)$/.test(t[i].v)) {
      const o = { '==':'=', '!=':'<>' }[t[i].v] || t[i].v; i++; let b = cc(); a = val(a); b = val(b);
      if ((a.t === 'h' && b.lit === '') || (b.t === 'h' && a.lit === '')) { if (!/^(=|<>)$/.test(o)) no(); } else if (a.t === 'h' || b.t === 'h') { if ('dm'.includes(a.t) || 'dm'.includes(b.t) || a.blank || b.blank) no(); a = sec(hour(a)); b = sec(hour(b)); } else if (a.t === 'd' || b.t === 'd') { a = date(a); b = date(b); } else if (a.t !== b.t || a.t === 'm' || (a.t === 's' && !/^(=|<>)$/.test(o))) no();   // nasza tabela uzna "5" i 5 za równe, Excel nie
      a = bin(a, o, b, 1, 'b');
    }
    return a;
  };
  const txt = x => { x = val(x); return 'ns'.includes(x.t) ? x : no(); };   // data w tekście byłaby w Excelu numerem dnia
  const cc = () => { let a = ex(); while (isO('&')) { i++; a = bin(txt(a), '&', txt(ex()), 2, 's'); } return a; };
  const ex = () => {
    let a = tm();
    while (isO('+') || isO('-')) {
      const o = t[i++].v; let b = tm(); if (a.t === 'h' || b.t === 'h') { if (a.t === 'd' || b.t === 'd') no(); a = bin(hour(a), o, hour(b), 3, 'h'); continue; } if (a.t !== 'd') a = num(a); if (b.t !== 'd') b = num(b); const d = (a.t === 'd') + 2 * (b.t === 'd'); if ((d === 3 && o === '+') || (d === 2 && o === '-')) no();
      a = bin(a, o, b, 3, d === 1 || d === 2 ? 'd' : 'n');
    }
    return a;
  };
  const tm = () => { let a = un(); while (isO('*') || isO('/') || isO('%')) { const o = t[i++].v; a = num(a); const b = num(un()); a = o === '%' ? N(`${wrap(a, 3)}-${wrap(b, 5)}*TRUNC(${wrap(a, 4)}/${wrap(b, 5)})`, 3, 'n') : bin(a, o, b, 4, 'n'); } return a; };
  const un = () => { if (isO('-')) { i++; const u = un(); return u.t === 'h' ? N('-' + wrap(u, 6), 6, 'h') : N('-' + wrap(num(u), 6), 6, 'n'); } if (isO('+')) { i++; const u = un(); return u.t === 'h' ? u : num(u); } return pw(); };
  const pc = () => { let a = pr(), q; while (isO('%') && (!(q = t[i + 1]) || (q.k === 'o' && q.v !== '('))) { i++; a = N(wrap(num(a), 6) + '%', 6, 'n'); } return a; };
  const pw = () => { const a = pc(); if (!isO('^')) return a; i++; return bin(num(a), '^', num(un()), 5, 'n'); };
  const pr = () => {
    const x = t[i++]; if (!x) no();
    if (x.k === 'n') return N(String(x.v).toUpperCase(), 9, 'n');
    if (x.k === 'h') return clock(x.v);
    if (x.k === 's') return x.v.length > 255 ? no() : N('"' + x.v.replace(/"/g, '""') + '"', 9, 's', { lit:x.v });
    if (x.k === 'c') { const k = cell(x.a.c, x.a.r); return N(x.w.toUpperCase(), 9, k === 'blank' ? 'n' : k, { blank:k === 'blank' }); }
    if (x.k === 'o' && x.v === '(') { const a = cm(); if (!isO(')')) no(); i++; return a; }
    if (x.k !== 'f') no();   // pola formularza {id} i zakres poza funkcją
    i++; const a = [];
    if (!isO(')')) for (;;) {
      const q = t[i], q2 = t[i + 1];
      if (q && q.k === 'g' && q2 && q2.k === 'o' && (q2.v === ',' || q2.v === ')')) { i++; a.push({ ...range(q.a, q.b), s:q.w.toUpperCase(), rg:true }); } else a.push(cm());
      if (isO(',')) { i++; continue; } break;
    }
    if (!isO(')')) no(); i++; return fn(x.v, a);
  };
  const fn = (n, a) => {
    if (!/^(if|and|or|not)$/.test(n)) a = a.map(x => x.rg ? x : val(x));   // porównanie jako liczba: u nas 1 i 0, w Excelu PRAWDA i FAŁSZ
    const S = a.map(x => x.s), one = () => a.length === 1 ? num(a[0]) : no(), MATH = { abs:'ABS', sqrt:'SQRT', sin:'SIN', cos:'COS', tan:'TAN', tg:'TAN', asin:'ASIN', arcsin:'ASIN', acos:'ACOS', arccos:'ACOS', atan:'ATAN', arctg:'ATAN', atg:'ATAN', rad:'RADIANS', deg:'DEGREES', ln:'LN', log:'LOG10' };
    if (/^(sum|avg|average|min|max|count)$/.test(n)) {
      if (!a.length) no(); const days = a.some(x => x.rg ? x.d : x.t === 'd'), many = a.reduce((k, x) => k + (x.rg ? x.n + x.d + x.h : 1), 0), hrs = a.some(x => x.rg ? x.h : x.t === 'h');
      if (hrs && n !== 'count' && a.some(x => x.rg ? x.n + x.d : x.t !== 'h')) no();   // liczba 2 obok godzin to u nas 2 godziny, a w Excelu 2 doby
      a.forEach(x => { if (!x.rg && !'dh'.includes(x.t)) num(x); if (x.blank && n !== 'sum') no(); if (n === 'count' && !x.rg) no(); });
      if (days && !/^(min|max|count)$/.test(n)) no(); if (days && n !== 'count' && a.some(x => x.rg ? x.n : x.t !== 'd')) no(); if (/^av/.test(n) && !many) no();   // średnia z niczego to u nas 0, a w Excelu błąd
      return { ...f({ avg:'AVERAGE', average:'AVERAGE' }[n] || n.toUpperCase(), ...S), t:n === 'count' ? 'n' : days ? 'd' : hrs ? 'h' : 'n' };
    }
    if (a.some(x => x.rg)) no();
    if (n === 'abs' && a.length === 1 && a[0].t === 'h') return { ...f('ABS', S[0]), t:'h' };
    if (MATH[n]) return f(MATH[n], one().s);
    if (/^(sin|cos|tan)d$/.test(n)) return f('ROUND', `${n.slice(0, 3).toUpperCase()}(RADIANS(${one().s}))`, 12); if (/^a(sin|cos|tan)d$/.test(n)) return f('DEGREES', `${n.slice(0, 4).toUpperCase()}(${one().s})`);
    const want = k => a.length === k || no(), int = k => /^\d+$/.test(S[k]) && +S[k] < 11;
    switch (n) {
      case 'if': { if (a.length < 2 || a.length > 3) no(); const y = val(a[1]), z = a[2] ? val(a[2]) : N('0', 9, 'n'); if ((y.t === 'h' || z.t === 'h') && y.t !== z.t) { if ([y, z].some(q => !'hs'.includes(q.t) && q.s !== '0')) no(); if (y.t !== 's' && z.t !== 's') y.t = z.t = 'h'; } return { ...f('IF', cond(a[0]).s, y.s, z.s), t:y.t === z.t ? y.t : 'm' }; }
      case 'and': case 'or': if (!a.length) no(); a.forEach(cond); return { ...f(n.toUpperCase(), ...S), t:'b' };
      case 'not': want(1); cond(a[0]); return { ...f('NOT', S[0]), t:'b' };
      case 'round': if (a.length === 1) return f('ROUND', one().s, 0); want(2); num(a[0]); return int(1) ? f('ROUND', S[0], S[1]) : no();
      case 'floor': return f('INT', one().s); case 'ceil': return N('-INT(-' + wrap(one(), 6) + ')', 6, 'n');
      case 'atan2': want(2); a.forEach(num); return f('ATAN2', S[1], S[0]); case 'pow': want(2); a.forEach(num); return f('POWER', ...S);
      case 'len': want(1); txt(a[0]); return f('LEN', S[0]); case 'upper': case 'lower': want(1); txt(a[0]); return { ...f(n.toUpperCase(), S[0]), t:'s' };
      case 'left': case 'right': want(2); txt(a[0]); return int(1) ? { ...f(n.toUpperCase(), ...S), t:'s' } : no();
      case 'concat': case 'join': if (a.length < 2) no(); return a.map(txt).reduce((x, y) => bin(x, '&', y, 2, 's'));
      case 'contains': want(2); txt(a[0]); return a[1].lit && !/[?*~]/.test(a[1].lit) ? { ...f('ISNUMBER', `SEARCH(${S[1]},${S[0]})`), t:'b' } : no();
      case 'hours': want(1); return num(a[0]);
      case 'time': if (a.length === 1) return hour(a[0]); if (a.length > 3) no(); a = a.map(num); return N(`(${wrap(a[0], 3)}+${wrap(a[1], 5)}/60${a[2] ? `+${wrap(a[2], 5)}/3600` : ''})/24`, 4, 'h');
      case 'timediff': want(2); a = a.map(hour); return { ...f('MOD', `ROUND(${wrap(a[0], 3)}-${wrap(a[1], 4)},12)`, 1), t:'h' };
      case 'today': want(0); return { ...f('TODAY'), t:'d' };
      case 'date': if (a.length === 1) return date(a[0]); want(3); a.forEach(num); return { ...f('DATE', ...S), t:'d' };
      case 'days': { if (a.length > 1) want(2); const y = a.length > 1 ? date(a[1]) : f('TODAY'); return bin(date(a[0] || no()), '-', y, 3, 'n'); }
      case 'addmonths': case 'edate': want(2); num(a[1]); return { ...f('EDATE', date(a[0]).s, S[1]), t:'d' };
      case 'year': case 'month': case 'day': want(1); return f(n.toUpperCase(), date(a[0]).s); case 'weekday': want(1); return f('WEEKDAY', date(a[0]).s, 2);
    }
    return no();
  };
  const r = val(cm()); return i < t.length || r.s.length > 8000 ? no() : r.s;
}
/* wartości komórek: [{ k, v, code, f }] w układzie tabeli; stay = ile formuł zapisano jako wyniki */
function xoCells(x) {
  const rows = tblRows(x), nf = (r, c) => tblNf(x, r, c), raw = PBFX.calcTable(rows, id => fxModelVal(id), null, true), shown = tblCalc(x, rows); let stay = 0;
  const hasN = PBFX.hasNum;   // takie komórki liczy sum() w tabeli
  const base = rows.map((row, r) => row.map((s, c) => {
    const e = raw[r][c].v; if (!isFx(s)) return xoPlain(s, nf(r, c));
    if (typeof e === 'string') return { k:'s', v:e }; if (e && e.pbt) return +e >= 0 ? { k:'h', v:e / 24, code:xoTime(e) } : { k:'t', v:String(e) };   // ujemnej godziny Excel nie pokaże
    if (e && e.pbd) return +e + 25569 > 60 ? { k:'d', v:+e + 25569, code:xoDate('.') } : { k:'t', v:String(e) };
    if (typeof e !== 'number' || !isFinite(e)) return { k:'t', v:'—' };
    const dec = (/[.,](\d+)%?$/.exec(shown[r][c] || '') || ['', ''])[1].length, sp = nf(r, c); return { k:'n', v:e, code:xoCode(sp || `${raw[r][c].p ? 'pct' : 'num'},${dec},0,`, e) };
  }));
  // czy Excel zobaczy w komórce to samo, co nasza tabela
  const same = (r, c) => { const b = base[r][c], e = raw[r][c].v; return isFx(rows[r][c]) ? b.k !== 't' : b.k === 'n' ? Math.abs(b.v - e) <= 1e-9 * Math.max(1, Math.abs(e)) : b.k === 'h' ? !!(e && e.pbt) : b.k === 'd' ? !!(e && e.pbd) && +e + 25569 === b.v : b.k === 'blank'; };
  const cell = (c, r) => { if (!base[r] || !base[r][c]) return 'blank'; if (!same(r, c)) throw XO_NO; return base[r][c].k; };
  const range = (a, b) => {
    const o = { n:0, d:0, h:0 };
    for (let r = Math.min(a.r, b.r); r <= Math.max(a.r, b.r) && r < rows.length; r++) for (let c = Math.min(a.c, b.c); c <= Math.max(a.c, b.c) && c < rows[r].length; c++) {
      const s = rows[r][c], k = base[r][c].k; if (k === 'blank' || (k === 't' && !isFx(s) && !hasN(s))) continue;   // zwykły tekst pomijamy my i Excel
      if (!same(r, c) || !'ndh'.includes(k)) throw XO_NO; o[k]++;
    }
    return o;
  };
  const cells = base.map((row, r) => row.map((b, c) => {
    const s = rows[r][c]; if (!isFx(s)) return b;
    if (b.k !== 't') try { return { ...b, f:xoFormula(s.replace(/^\s*=/, ''), cell, range) }; } catch (err) { if (err !== XO_NO && err !== 0) console.error(err); }
    stay++; return b;
  }));
  return { cells, stay };
}
/* kolor CSS → „RRGGBB” na podanym tle; '' = przezroczysty. Gradientu komórka z pliku nie pokaże tak samo, więc bierzemy jego pierwszy kolor */
function xoColor(css, back = 'FFFFFF') {
  const m = /rgba?\(([\d.]+),? ([\d.]+),? ([\d.]+)(?:[,/ ]+([\d.]+))?\)/.exec(css || ''); if (!m) return ''; const a = m[4] === undefined ? 1 : +m[4]; if (!a) return '';
  return [1, 2, 3].map(i => Math.round(+m[i] * a + parseInt(back.slice(i * 2 - 2, i * 2), 16) * (1 - a)).toString(16).padStart(2, '0')).join('').toUpperCase();
}
const xoBack = (cs, back) => { const g = cs.backgroundImage !== 'none' ? cs.backgroundImage : ''; return xoColor(g ? g.slice(g.lastIndexOf('gradient(')) : cs.backgroundColor, back); };

// tables: jedna tabela albo lista [{ x, use }] z kilku kart (use podstawia kartę); każda dostaje własny arkusz, a style są wspólne dla całego pliku
function xlsxFiles(tables) {
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', M = `xmlns="${NS}spreadsheetml/2006/main"`, R = `${NS}officeDocument/2006/relationships`;
  const list = a => { const m = new Map(a.map((s, i) => [s, i])); return { m, id:s => { if (!m.has(s)) m.set(s, m.size); return m.get(s); }, out:() => [...m.keys()].join('') }; };
  const font = (s, col, n, more = '') => `<font>${more}<sz val="${s}"/>${col ? `<color rgb="FF${col}"/>` : '<color theme="1"/>'}<name val="${xoEsc(n)}"/><family val="2"/></font>`;
  const fonts = list([font(11, '', 'Calibri').replace('<color theme="1"/>', '<color rgb="FF000000"/>')]), fills = list(['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']), borders = list(['<border><left/><right/><top/><bottom/><diagonal/></border>']), codes = list([]), xfs = list(['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']), sheets = [], names = []; let stay = 0;
  const add = x => {
    const C = xoCells(x), cells = C.cells, nr = cells.length, nc = cells[0].length, ms = tblMergesOf(x), { cw, rh } = tblDims(x); stay += C.stay;
    const host = document.createElement('div'), out = document.createElement('div'); out.style.cssText = 'all:initial'; host.style.cssText = `position:fixed;left:-99999px;top:0;font-family:'Segoe UI',Arial,sans-serif`; out.attachShadow({ mode:'open' }).append(host); document.body.append(out);   // shadow root: style programu nie zmieniają kolorów
    let body = '';
    try {
      host.innerHTML = PB.renderEl(x, { exp:true, snap:true, animT:null, pos:`position:absolute;left:0;top:0;width:${x.w}px;height:${x.h}px;` });
      const box = host.firstElementChild, back = xoBack(getComputedStyle(box)), at = PBFX.grid(box), bw = Math.max(0, +x.borderWidth || 0), mode = x.gridMode || 'all', pad = Math.max(0, +x.cellPad ?? 8), size = bw >= 3 ? 'thick' : bw >= 2 ? 'medium' : 'thin';
      const g = parseGradient(x.borderColor); host.append(Object.assign(document.createElement('i'), { style:`color:${g ? g.stops[0].c : safeColor(x.borderColor, '#cbd5e1')}` })); const lc = xoColor(getComputedStyle(host.lastElementChild).color) || 'CBD5E1', side = (n, on) => on && bw ? `<${n} style="${size}"><color rgb="FF${lc}"/></${n}>` : `<${n}/>`;
      for (let r = 0; r < nr; r++) {
        body += `<row r="${r + 1}" ht="${(rh[r] * .75).toFixed(2)}" customHeight="1">`;
        for (let c = 0; c < nc; c++) {
          const o = at[r][c], cs = getComputedStyle(o.td), b = o.r === r && o.c === c ? cells[r][c] : { k:'blank' }, bg = xoBack(cs, back || 'FFFFFF') || (back === 'FFFFFF' ? '' : back), all = mode === 'all', row = mode !== 'none';
          const fo = fonts.id(font(+(parseFloat(cs.fontSize) * .75).toFixed(1), xoColor(cs.color, bg || 'FFFFFF') || '000000', cs.fontFamily.split(',')[0].replace(/["']/g, '').trim() || 'Calibri', (+cs.fontWeight >= 600 ? '<b/>' : '') + (cs.fontStyle === 'italic' ? '<i/>' : '') + (/underline/.test(cs.textDecorationLine) ? '<u/>' : '')));
          const fi = bg ? fills.id(`<fill><patternFill patternType="solid"><fgColor rgb="FF${bg}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
          const bo = borders.id(`<border>${side('left', !c || (all && c === o.c))}${side('right', c === nc - 1 || (all && c === o.c + o.cs - 1))}${side('top', !r || (row && r === o.r))}${side('bottom', r === nr - 1 || (row && r === o.r + o.rs - 1))}<diagonal/></border>`);
          const nf = b.code ? 164 + codes.id(b.code) : 0, ta = { center:'center', right:'right', end:'right' }[cs.textAlign] || 'left', va = { top:'top', bottom:'bottom' }[cs.verticalAlign] || 'center';
          const s = xfs.id(`<xf numFmtId="${nf}" fontId="${fo}" fillId="${fi}" borderId="${bo}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${ta}" vertical="${va}"${ta !== 'center' && pad >= 4 ? ' indent="1"' : ''}${'ts'.includes(b.k) ? ' wrapText="1"' : 'ndh'.includes(b.k) ? ' shrinkToFit="1"' : ''}/></xf>`), a = `<c r="${xoRef(r, c)}" s="${s}"`, f = b.f ? `<f>${xoEsc(b.f)}</f>` : '', v = String(b.v ?? '').slice(0, 32000);
          body += b.k === 'blank' ? a + '/>' : 'ndh'.includes(b.k) ? `${a}>${f}<v>${b.v}</v></c>` : f ? `${a} t="str">${f}<v>${xoEsc(v)}</v></c>` : `${a} t="inlineStr"><is><t xml:space="preserve">${xoEsc(v)}</t></is></c>`;
        }
        body += '</row>';
      }
    } finally { out.remove(); }
    const ref = `A1:${xoRef(nr - 1, nc - 1)}`, hr = x.headerRow !== false && nr > 1;
    const name = (String(panel.title || '').replace(/[\\/*?:\[\]\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').slice(0, 31).replace(/^[' ]+|[' ]+$/g, '')) || PB.i18n.t('Tabela'), last = nr - (x.footRow ? 1 : 0), top = Math.max(1, ...ms.filter(m => !m.r).map(m => m.rs));   // nagłówek scalony w pionie zajmuje kilka wierszy
    let nm = name; for (let i = 2; names.some(n => n.toLowerCase() === nm.toLowerCase()); i++) nm = name.slice(0, 30 - String(i).length).trimEnd() + ' ' + i;   // Excel nie otworzy pliku z dwoma arkuszami o tej samej nazwie
    names.push(nm);
    sheets.push(`<worksheet ${M}><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="${ref}"/><sheetViews><sheetView workbookViewId="0">${hr && top < nr ? `<pane ySplit="${top}" topLeftCell="A${top + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft"/>` : ''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>` +
      `<cols>${cw.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(1, w / 7).toFixed(2)}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData>${x.sortable && hr && !ms.length && last > 1 ? `<autoFilter ref="A1:${xoRef(last - 1, nc - 1)}"/>` : ''}` +
      `${ms.length ? `<mergeCells count="${ms.length}">${ms.map(m => `<mergeCell ref="${xoRef(m.r, m.c)}:${xoRef(m.r + m.rs - 1, m.c + m.cs - 1)}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${x.w > x.h * 1.3 ? 'landscape' : 'portrait'}" fitToHeight="0"/></worksheet>`);
  };
  if (Array.isArray(tables)) tables.forEach(t => t.use(() => add(t.x))); else add(tables);
  const many = (tag, l) => `<${tag} count="${l.m.size}">${l.out()}</${tag}>`, styles = `<styleSheet ${M}>${codes.m.size ? `<numFmts count="${codes.m.size}">${[...codes.m].map(([k, i]) => `<numFmt numFmtId="${164 + i}" formatCode="${xoEsc(k)}"/>`).join('')}</numFmts>` : ''}${many('fonts', fonts)}${many('fills', fills)}${many('borders', borders)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${many('cellXfs', xfs)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.', rel = (id, k, to) => `<Relationship Id="${id}" Type="${R}/${k}" Target="${to}"/>`, rels = s => `<Relationships xmlns="${NS}package/2006/relationships">${s}</Relationships>`;
  const files = [['[Content_Types].xml', `<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${ct}worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="${ct}styles+xml"/></Types>`],
    ['_rels/.rels', rels(rel('rId1', 'officeDocument', 'xl/workbook.xml'))], ['xl/workbook.xml', `<workbook ${M} xmlns:r="${R}"><sheets>${names.map((n, i) => `<sheet name="${xoEsc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', rels(sheets.map((_, i) => rel('rId' + (i + 1), 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('') + rel('rId' + (sheets.length + 1), 'styles', 'styles.xml'))], ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, s]), ['xl/styles.xml', styles]];
  return { files:files.map(([n, s]) => ({ name:n, blob:new Blob([head + s]) })), stay };
}
// tabele ze wszystkich kart: kolejność kart, a na karcie od góry; tabela wspólna dla wielu kart tylko raz
function xlsxTables() {
  const seen = new Set(); stashTab();
  return tabs.flatMap(t => {
    const swap = redUse(t), use = fn => swap(() => { PBFX.setLoc(panelLoc()); return fn(); });   // liczby i daty czytamy w języku tej karty
    return t.elements.filter(e => e.type === 'table' && swap(() => !isOut(e) && inPanel(e)) && !(e.shared && seen.has(e.shared)) && (seen.add(e.shared), true)).sort((a, b) => a.y - b.y || a.x - b.x).map(x => ({ x, use }));
  });
}
async function xlsxSaveAll() {
  const l = xlsxTables(); if (!l.length) return toast('Na kartach nie ma żadnej tabeli');
  try {
    let F; try { F = xlsxFiles(l); } finally { PBFX.setLoc(panelLoc()); }
    if (await saveBlob(new Blob([await zipFile(F.files)], { type:XO_MIME }), fileBase() + '-' + PB.i18n.t('tabele') + '.xlsx')) toast(`Tabele zapisane w pliku Excela: ${l.length}` + (F.stay ? `. Formuły zapisane jako wyniki: ${F.stay}` : ''));
  } catch (err) { console.error(err); toast('Nie udało się zapisać pliku'); }
}
async function xlsxSave(x) {
  try {
    if (PBFX.loc !== panelLoc()) PBFX.setLoc(panelLoc()); const { files, stay } = xlsxFiles(x), zip = await zipFile(files);
    if (await saveBlob(new Blob([zip], { type:XO_MIME }), fileBase() + '-' + PB.i18n.t('tabela') + '.xlsx')) toast(stay ? 'Zapisano plik Excela. Formuły zapisane jako wyniki: ' + stay : 'Zapisano tabelę do pliku Excela');
  } catch (err) { console.error(err); toast('Nie udało się zapisać pliku'); }
}
