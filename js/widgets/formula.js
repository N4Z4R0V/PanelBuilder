'use strict';
/* =====================================================================
   FORMUŁY: bezpieczny parser wyrażeń (bez eval / new Function), widget „formula”, chipy w inspektorze,
   formuły „=…” w komórkach tabeli.
   pbFxLib trafia też do wyeksportowanego HTML (przez toString) – musi pozostać samodzielną funkcją globalną.
   Składnia: liczby, + - * / % ^, nawiasy, {id_elementu}, round(x[;n]) floor ceil abs sqrt min max sum avg count,
   w tabeli także B2, B2:B5. Dzielenie przez zero → „—”.
   ===================================================================== */
function pbFxLib() {
  var L = { hooks: [] };
  function num(s) { var x = parseFloat(String(s == null ? '' : s).replace(/[\s ]/g, '').replace(',', '.')); return isNaN(x) ? 0 : x; }
  function colIdx(s) { s = s.toUpperCase(); var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n - 1; }
  function lex(s) {
    var t = [], i = 0, m, rest;
    while (i < s.length) {
      var ch = s.charAt(i);
      if (/\s/.test(ch)) { i++; continue; }
      if (t.length > 400) throw 0;
      rest = s.slice(i);
      if ((m = /^(\d+(\.\d+)?|\.\d+)/.exec(rest))) { t.push({ k: 'n', v: parseFloat(m[1]) }); i += m[0].length; continue; }
      if ((m = /^\{([^\s{}()+\-*/%^,;]{1,60})\}/.exec(rest))) { t.push({ k: 'v', v: m[1] }); i += m[0].length; continue; }
      if ((m = /^[A-Za-z_][A-Za-z_0-9]*/.exec(rest))) {
        var w = m[0]; i += w.length; rest = s.slice(i);
        if (/^\s*\(/.test(rest)) { t.push({ k: 'f', v: w.toLowerCase() }); continue; }
        var lw = w.toLowerCase();   // stałe: pi, e (samo „e” – bez cyfr, więc nie myli się z komórką E2)
        if (lw === 'pi' || lw === 'e') { t.push({ k: 'n', v: lw === 'pi' ? Math.PI : Math.E }); continue; }
        var cm = /^([A-Za-z]{1,2})(\d+)$/.exec(w); if (!cm) throw 0;
        var a = { c: colIdx(cm[1]), r: +cm[2] - 1 }, rm = /^:([A-Za-z]{1,2})(\d+)(?![\w])/.exec(rest);
        if (rm) { i += rm[0].length; t.push({ k: 'g', a: a, b: { c: colIdx(rm[1]), r: +rm[2] - 1 } }); } else t.push({ k: 'c', a: a });
        continue;
      }
      if ('+-*/%^(),;'.indexOf(ch) >= 0) { t.push({ k: 'o', v: ch === ';' ? ',' : ch }); i++; continue; }
      throw 0;
    }
    return t;
  }
  /* cx = { v(id), c(kol, wiersz), r(k1, w1, k2, w2) → tablica }; zwraca liczbę lub NaN */
  L.eval = function (expr, cx) {
    var t, p = 0, depth = 0; cx = cx || {};
    try { t = lex(String(expr == null ? '' : expr)); } catch (e) { return NaN; }
    function isO(v) { var x = t[p]; return !!x && x.k === 'o' && x.v === v; }
    function sc(v) { if (Array.isArray(v)) { var s = 0; v.forEach(function (x) { s += x; }); return s; } return v; }
    function ex() { var v = sc(tm()); while (isO('+') || isO('-')) { var o = t[p++].v, r = sc(tm()); v = o === '+' ? v + r : v - r; } return v; }
    function tm() { var v = un(); while (isO('*') || isO('/') || isO('%')) { var o = t[p++].v, r = sc(un()); v = sc(v); v = o === '*' ? v * r : r === 0 ? NaN : o === '/' ? v / r : v % r; } return v; }
    function un() { if (isO('-')) { p++; return -sc(un()); } if (isO('+')) { p++; return sc(un()); } return pw(); }
    function pw() { var b = pr(); if (isO('^')) { p++; return Math.pow(sc(b), sc(un())); } return b; }
    function fn(n, a) {
      var f = []; a.forEach(function (x) { if (Array.isArray(x)) f = f.concat(x); else f.push(x); });
      var rz = function (x) { return Math.round(x * 1e12) / 1e12; };
      var sum = function () { var s = 0; f.forEach(function (x) { s += x; }); return s; };
      switch (n) {
        case 'round': var d = a.length > 1 ? Math.max(0, Math.min(10, Math.round(sc(a[1])))) : 0, k = Math.pow(10, d); return Math.round(sc(a[0]) * k) / k;
        case 'floor': return Math.floor(f[0]); case 'ceil': return Math.ceil(f[0]); case 'abs': return Math.abs(f[0]); case 'sqrt': return Math.sqrt(f[0]);
        case 'min': return f.length ? Math.min.apply(null, f) : 0; case 'max': return f.length ? Math.max.apply(null, f) : 0;
        /* trygonometria: radiany (sin…), stopnie (sind…); wynik zaokrąglony do 12 miejsc, by sind(30) = 0,5 a nie 0,49999… */
        case 'sin': return rz(Math.sin(f[0])); case 'cos': return rz(Math.cos(f[0])); case 'tan': case 'tg': return rz(Math.tan(f[0]));
        case 'asin': case 'arcsin': return rz(Math.asin(f[0])); case 'acos': case 'arccos': return rz(Math.acos(f[0]));
        case 'atan': case 'arctg': case 'atg': return rz(Math.atan(f[0])); case 'atan2': return rz(Math.atan2(f[0], f[1]));
        case 'sind': return rz(Math.sin(f[0] * Math.PI / 180)); case 'cosd': return rz(Math.cos(f[0] * Math.PI / 180)); case 'tand': return rz(Math.tan(f[0] * Math.PI / 180));
        case 'asind': return rz(Math.asin(f[0]) * 180 / Math.PI); case 'acosd': return rz(Math.acos(f[0]) * 180 / Math.PI); case 'atand': return rz(Math.atan(f[0]) * 180 / Math.PI);
        case 'rad': return rz(f[0] * Math.PI / 180); case 'deg': return rz(f[0] * 180 / Math.PI);
        case 'ln': return Math.log(f[0]); case 'log': return Math.log10(f[0]); case 'pow': return Math.pow(f[0], f[1]);
        case 'sum': return sum(); case 'count': return f.length; case 'avg': case 'average': return f.length ? sum() / f.length : 0;
      }
      throw 0;
    }
    function pr() {
      if (++depth > 60) throw 0;
      var x = t[p++], v; if (!x) throw 0;
      if (x.k === 'n') v = x.v;
      else if (x.k === 'v') v = cx.v ? cx.v(x.v) : 0;
      else if (x.k === 'c') v = cx.c ? cx.c(x.a.c, x.a.r) : 0;
      else if (x.k === 'g') v = cx.r ? cx.r(x.a.c, x.a.r, x.b.c, x.b.r) : [];
      else if (x.k === 'f') {
        p++; var a = [];
        if (!isO(')')) for (;;) {
          var q = t[p], q2 = t[p + 1];
          if (q && q.k === 'g' && q2 && q2.k === 'o' && (q2.v === ',' || q2.v === ')')) { p++; a.push(cx.r ? cx.r(q.a.c, q.a.r, q.b.c, q.b.r) : []); } else a.push(ex());
          if (isO(',')) { p++; continue; } break;
        }
        if (!isO(')')) throw 0; p++; v = fn(x.v, a);
      } else if (x.k === 'o' && x.v === '(') { v = ex(); if (!isO(')')) throw 0; p++; }
      else throw 0;
      depth--; return v;
    }
    try { var r = sc(ex()); if (p < t.length) return NaN; return typeof r === 'number' && isFinite(r) ? r : NaN; } catch (e) { return NaN; }
  };
  L.num = num;
  L.fmt = function (v, prec, pre, suf, grp) {
    if (typeof v !== 'number' || !isFinite(v)) return '—';
    var o = { useGrouping: !!grp };
    if (prec == null || prec === '') { o.minimumFractionDigits = 0; o.maximumFractionDigits = 2; }
    else { prec = Math.max(0, Math.min(8, Math.round(+prec) || 0)); o.minimumFractionDigits = o.maximumFractionDigits = prec; }
    var s; try { s = v.toLocaleString('pl-PL', o); } catch (e) { s = v.toFixed(o.maximumFractionDigits); }
    return (pre || '') + s + (suf || '');
  };
  /* tabela: grid = tablica wierszy z surowymi tekstami komórek; zwraca tablicę tekstów (null = zwykła komórka bez „=”) */
  L.calcTable = function (grid, val) {
    var memo = {}, busy = {}, cx;
    var isF = function (raw) { return String(raw).replace(/^\s+/, '').charAt(0) === '='; };
    function cv(c, r) {
      var row = grid[r], raw = row && row[c]; if (raw == null) return 0;
      if (!isF(raw)) return num(raw);
      var k = r + ',' + c; if (memo[k] !== undefined) return memo[k]; if (busy[k]) return NaN;
      busy[k] = 1; var v = L.eval(String(raw).replace(/^\s+/, '').slice(1), cx); busy[k] = 0; return (memo[k] = v);
    }
    cx = { v: val, c: cv, r: function (c1, r1, c2, r2) {
      var out = [], ra = Math.min(r1, r2), rb = Math.max(r1, r2), ca = Math.min(c1, c2), cb = Math.max(c1, c2);
      for (var r = ra; r <= rb; r++) for (var c = ca; c <= cb; c++) {
        var raw = grid[r] && grid[r][c]; if (raw == null) continue;
        if (isF(raw) || !isNaN(parseFloat(String(raw).replace(/[\s ]/g, '').replace(',', '.')))) out.push(cv(c, r));
      }
      return out;
    } };
    return grid.map(function (row, r) { return row.map(function (raw, c) { return isF(raw) ? L.fmt(cv(c, r), null) : null; }); });
  };
  /* ---- DOM: przeliczanie na żywo (Podgląd i wyeksportowany HTML) ---- */
  L.read = function (n) {
    if (!n) return 0;
    if (n.hasAttribute('data-pbf') || n.hasAttribute('data-pbv')) return parseFloat(n.getAttribute('data-pbv')) || 0;
    var t = n.type; if (t === 'checkbox' || t === 'radio') return n.checked ? 1 : 0;
    if (n.hasAttribute('data-value')) return parseFloat(n.getAttribute('data-value')) || 0;
    if (n.hasAttribute('data-from')) return parseFloat(n.getAttribute('data-from')) || 0;
    if (n.getAttribute('role') === 'progressbar') return parseFloat(n.getAttribute('aria-valuenow')) || 0;
    return num(n.value !== undefined ? n.value : n.textContent);
  };
  L.run = function () {
    var m = {}; Array.prototype.forEach.call(document.querySelectorAll('[data-pbid]'), function (n) { m[n.getAttribute('data-pbid')] = n; });
    var val = function (id) {
      if (!m[id] && /_do$/.test(id) && m[id.slice(0, -3)]) return parseFloat(m[id.slice(0, -3)].getAttribute('data-to')) || 0;
      return L.read(m[id]);
    };
    L.val = val;
    var fs = document.querySelectorAll('[data-pbf]');
    for (var pass = 0; pass <= Math.min(fs.length, 8); pass++) Array.prototype.forEach.call(fs, function (f) {
      var v = L.eval(f.getAttribute('data-pbf'), { v: val });
      f.setAttribute('data-pbv', isFinite(v) ? v : '');
      f.textContent = L.fmt(v, f.getAttribute('data-prec'), f.getAttribute('data-pre'), f.getAttribute('data-suf'), f.getAttribute('data-grp') === '1');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-pbtbl]'), function (tb) {
      var cells = [], grid = Array.prototype.map.call(tb.querySelectorAll('tr'), function (tr) {
        var cs = Array.prototype.slice.call(tr.children); cells.push(cs);
        return cs.map(function (td) { return td.hasAttribute('data-pbc') ? td.getAttribute('data-pbc') : td.textContent; });
      });
      var res = L.calcTable(grid, val);
      res.forEach(function (row, r) { row.forEach(function (txt, c) { if (txt !== null) cells[r][c].textContent = txt; }); });
    });
    L.hooks.forEach(function (h) { try { h(L, val); } catch (e) {} });
  };
  L.start = function () { document.addEventListener('input', L.run); document.addEventListener('change', L.run); L.run(); };
  return L;
}
const PBFX = pbFxLib();

/* wartość elementu wg modelu (stan początkowy – do renderu statycznego: edytor, PNG, PDF, start eksportu) */
function fxModelVal(id, depth = 0) {
  let e = elements.find(x => x.aiId === id), hi = false;
  if (!e && /_do$/.test(id)) { e = elements.find(x => x.aiId === id.slice(0, -3) && x.type === 'range'); hi = true; }
  if (!e || depth > 6) return 0;
  switch (e.type) {
    case 'range': return exRangeVals(e)[hi ? 1 : 0];
    case 'steps': { const n = String(e.label || '').split(/[,;\n]/).filter(s => s.trim()).length || 1; return clamp(Math.round(+e.value || 1), 1, n); }
    case 'checkbox': case 'radio': case 'switch': return e.checked ? 1 : 0;
    case 'slider': case 'progress': case 'ring': case 'rating': return +e.value || 0;
    case 'input': case 'textarea': return PBFX.num(e.label);
    case 'select': return PBFX.num(fxOptions(e.label)[0].v);
    case 'formula': return fxEval(e, depth + 1);
    case 'kpi': { const v = PBFX.eval(e.kpiValue, { v: i => fxModelVal(i, depth + 1) }); return isFinite(v) ? v : 0; }
  }
  return 0;
}
const fxOptions = label => String(label || 'Opcja 1').split(',').map(s => { s = s.trim(); const m = /^(.*?)\s*=\s*(-?[\d.,]+)$/.exec(s); return m ? { t: m[1], v: m[2] } : { t: s, v: s }; });
const fxEval = (e, depth = 0) => PBFX.eval(e.formula, { v: id => fxModelVal(id, depth) });
const fxFormat = (e, v) => PBFX.fmt(v, e.precision, e.prefix, e.suffix, e.group !== false);
/* czy eksport potrzebuje skryptu przeliczającego */
const fxNeeded = () => elements.some(e => !isHid(e) && inPanel(e) && (e.type === 'formula' || e.type === 'chart' || e.type === 'kpi' || (e.type === 'table' && tblRows(e).some(r => r.some(x => /^\s*=/.test(x))))));
const fxScript = () => `<script>\n${pbChartSvg}\n${pbChartItems}\n${pbKpiCalc}\n${pbVizHook}\nvar PBFX = (${pbFxLib})();\nPBFX.hooks.push(pbVizHook);\nPBFX.start();\n<\/script>\n`;

/* elementy, które można zliczać – chipy w inspektorze */
const FX_TYPES = ['input', 'slider', 'select', 'checkbox', 'radio', 'switch', 'progress', 'rating', 'ring', 'range', 'steps', 'formula', 'kpi'];
function fxChips(self, forProp, ops = true) {
  const list = elements.filter(x => x !== self && FX_TYPES.includes(x.type) && x.aiId);
  const chip = 'rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-ink-100 hover:bg-ink-700';
  const btn = (txt, ins, title) => `<button type="button" data-fx="${esc(ins)}" data-fx-for="${forProp}" title="${esc(title || ins)}" class="${chip}">${esc(txt)}</button>`;
  return `<div class="fld"><span class="lbl">Wstaw element (kliknij, by dodać do wzoru)</span><div class="flex flex-wrap gap-1">${list.length ? list.map(x => btn(x.aiId, '{' + x.aiId + '}', `${TYPES[x.type].name}${x.type === 'range' ? ' (od)' : x.label ? ': ' + x.label : ''}`) + (x.type === 'range' ? btn(x.aiId + '_do', '{' + x.aiId + '_do}', 'Zakres (do)') : '')).join('') : '<span class="text-[10px] text-ink-500">Brak pól, suwaków i przełączników do zliczania – dodaj je na płótnie.</span>'}</div></div>` +
    (ops ? `<div class="flex flex-wrap gap-1">${['+', '-', '*', '/', '(', ')'].map(o => btn(o, ' ' + o + ' ')).join('')}${['round(', 'min(', 'max(', 'sum(', 'avg('].map(o => btn(o, o)).join('')}</div>
      <details class="rounded border border-ink-700 px-2 py-1"><summary class="cursor-pointer text-[11px] text-ink-300">Trygonometria i stałe</summary><div class="mt-1.5 flex flex-wrap gap-1">${['sin(', 'cos(', 'tan(', 'asin(', 'acos(', 'atan(', 'sind(', 'cosd(', 'tand(', 'asind(', 'acosd(', 'atand(', 'rad(', 'deg(', 'ln(', 'log(', 'pi'].map(o => btn(o, o)).join('')}</div></details>` : '');
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-fx]'); if (!b) return;
  const ta = document.querySelector(`#inspector [data-prop="${b.dataset.fxFor}"]`); if (!ta) return;
  const s = ta.selectionStart ?? ta.value.length, en = ta.selectionEnd ?? s, ins = b.dataset.fx;
  ta.value = ta.value.slice(0, s) + ins + ta.value.slice(en); ta.focus(); ta.setSelectionRange(s + ins.length, s + ins.length);
  ta.dispatchEvent(new Event('input', { bubbles: true })); ta.dispatchEvent(new Event('change', { bubbles: true }));
});
/* tryb Podgląd: przeliczanie po każdej zmianie pola */
['input', 'change'].forEach(ev => document.addEventListener(ev, e => { if (ui.live && !e.target.closest('#inspector, #ftb')) PBFX.run(); }));

PB.register('formula', {
  name:'Formuła', pl:'Formuła (wynik obliczeń z pól)', group:'Dane i obliczenia',
  caps:{ text:1, frame:1, editable:false, linkable:1 },
  defaults: { w:180, h:44, formula:'{input_1} * 1.23', precision:2, prefix:'', suffix:' zł', group:true, fontSize:22, fontWeight:'700', bgColor:'#f1f5f9', radius:8, borderWidth:0 },
  render(el, c) { const { attrs, common, T, frame, flex } = c;
    const v = fxEval(el), pre = el.prefix || '', suf = el.suffix || '';
    return `<div${attrs} data-pbf="${esc(el.formula)}" data-prec="${el.precision ?? ''}" data-pre="${esc(pre)}" data-suf="${esc(suf)}" data-grp="${el.group !== false ? 1 : 0}" data-pbv="${isFinite(v) ? v : ''}" style="${common}${flex}${T}${frame}padding:0 12px;overflow:hidden;white-space:nowrap;">${esc(fxFormat(el, v))}</div>`;
  },
  inspector: (e, F) => F.area('Wzór', 'formula', e.formula, { rows:3, ph:'{input_1} + {input_2} * 1.23' }) + fxChips(e, 'formula') +
    `<div class="text-[11px] text-ink-300">Wynik (wartości początkowe): <b class="text-ink-50">${esc(fxFormat(e, fxEval(e)))}</b></div>` +
    `<div class="grid grid-cols-2 gap-2">${F.num('Miejsca po przecinku', 'precision', e.precision, { min:0, max:8 })}${F.text('Prefiks', 'prefix', e.prefix)}</div>` + F.text('Sufiks', 'suffix', e.suffix) +
    F.check('Separator tysięcy', 'group', e.group !== false) +
    '<p class="text-[10px] leading-snug text-ink-500">Działania: + − * / % ^ i nawiasy; funkcje round(x; n), floor, ceil, abs, sqrt, min, max, sum, avg, pow(a; b), ln, log; trygonometria w radianach (sin, cos, tan, asin, acos, atan, atan2) i stopniach (sind, cosd, tand, asind, acosd, atand), rad(°), deg(rad); stałe pi i e. Checkbox / przełącznik = 1 lub 0. Lista: opcje w formie „Nazwa=cena”. Dzielenie przez zero daje „—”. Wynik przelicza się w Podglądzie i w wyeksportowanym HTML.</p>'
});
