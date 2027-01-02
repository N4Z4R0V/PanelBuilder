'use strict';
/* =====================================================================
   FORMUŁY: bezpieczny parser wyrażeń (bez eval / new Function), widget „formula”, chipy w inspektorze,
   formuły „=…” w komórkach tabeli.
   pbFxLib trafia też do wyeksportowanego HTML (przez toString) – musi pozostać samodzielną funkcją globalną.
   Składnia: liczby, + - * / % ^, nawiasy, {id_elementu}, round(x[;n]) floor ceil abs sqrt min max sum avg count,
   w tabeli także B2, B2:B5. Dzielenie przez zero → „—”.
   Argumenty oddziela średnik lub przecinek; w językach z przecinkiem dziesiętnym „3,5” bez spacji to ułamek. 23% = 0,23, a „a % b” = reszta z dzielenia.
   Warunki: if(w; a; b) and or not, porównania < > <= >= = <>; tekst: "..", & (łączenie), len upper lower trim concat left right contains text value,
   Daty: today() date(r; m; d) days(do; od) addmonths(d; n) year month day weekday, data ± liczba dni, data − data = liczba dni.
   Godziny: 8:30 to 8,5 godziny; godzina ± godzina i godzina ± liczba godzin dają godzinę, mnożenie i dzielenie – liczbę godzin (czas × stawka = kwota).
   hours(czas) = liczba godzin, time(h; min) = godzina, timediff(do; od) = czas między godzinami, także przez północ.
   {id$} = tekst z pola (np. {imie$}). Wynik tekstowy jest wyświetlany bez przedrostka/przyrostka.
   ===================================================================== */
function pbFxLib() {

  var L = { hooks: [], loc: 'pl-PL', yes: 'tak', no: 'nie' }, dec = ',';
  function num(s) {
    s = String(s == null ? '' : s).replace(/[\s ]/g, '');
    s = s.replace(/^\u2212/, '-').replace(/^([-+]?)(?:[$\u20ac\u00a3\u20b4\u00a5]|(?:PLN|EUR|USD|GBP|CHF|CZK|UAH)(?=[-+\d.]))/i, '$1');   // minus drukarski, np. wklejony z Worda, i waluta z przodu („$5”)
    if (dec === '.') s = s.replace(/,/g, ''); else { if (s.indexOf(',') >= 0) s = s.replace(/\./g, ''); s = s.replace(',', '.'); }
    var x = parseFloat(s); return isNaN(x) ? 0 : x;
  }
  // czy tekst zaczyna się liczbą, także po znaku waluty: takie komórki liczą się do sumy
  L.hasNum = function (s) { return /^[-+\u2212]?(?:[$\u20ac\u00a3\u20b4\u00a5]|(?:PLN|EUR|USD|GBP|CHF|CZK|UAH)(?=[-+\d.,]))?[-+]?[.,]?\d/i.test(String(s).replace(/\s/g, '')); };
  /* język i format panelu: separator dziesiętny, zapis liczb oraz słowa tak / nie dla pól zaznaczanych (np. {zgoda$}) */
  L.setLoc = function (loc) {
    L.loc = loc || 'pl-PL';
    try { dec = (1.1).toLocaleString(L.loc).replace(/\d/g, '').charAt(0) || ','; } catch (e) { dec = ','; }
    var yn = { pl: ['tak', 'nie'], de: ['ja', 'nein'], fr: ['oui', 'non'], es: ['sí', 'no'], it: ['sì', 'no'], cs: ['ano', 'ne'], ru: ['да', 'нет'], uk: ['так', 'ні'] }[String(L.loc).slice(0, 2)] || ['yes', 'no'];
    L.yes = yn[0]; L.no = yn[1];
  };
  /* data w formule: obiekt z numerem dnia (od 1970), więc daty porównuje się i odejmuje jak liczby; NaN = puste pole daty */
  function D(n) { return { pbd: 1, valueOf: function () { return n; }, toString: function () { return isNaN(n) ? '—' : new Date(n * 864e5).toLocaleDateString(L.loc, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }); } }; }
  function ymd(y, m, d) { return D(Math.floor(Date.UTC(y, m - 1, d) / 864e5)); }
  function dt(v) {   // data z tekstu komórki albo pola; null = to nie data
    if (v && v.pbd) return v; if (typeof v !== 'string' || !/\d/.test(v)) return null;
    var c = pbCellDate(L, v); return c === null ? null : (c = Math.floor(c), ymd(Math.floor(c / 1e4), Math.floor(c / 100) % 100, c % 100));
  }
  L.date = function (s) { return dt(String(s)) || D(NaN); };
  /* godzina albo czas trwania: liczba godzin zaokrąglona do sekundy (żeby 8:20 + 0:10 było równe 8:30); s = pokazuj sekundy */
  function H(n, s) { n = Math.round(n * 3600) / 3600; return { pbt: s ? 2 : 1, valueOf: function () { return n; }, toString: function () {
    if (isNaN(n)) return '—'; var q = Math.round(Math.abs(n) * 3600), two = function (x) { return (x < 10 ? '0' : '') + x; }, m = Math.floor(q / 60);
    return (n < 0 && (s ? q : m) ? '-' : '') + Math.floor(m / 60) + ':' + two(m % 60) + (s ? ':' + two(q % 60) : '');
  } }; }
  // tekst albo pusta komórka tabeli: w rachunkach zero, a w porównaniach i łączeniu napis
  function P(s) { return { pbs: 1, valueOf: function () { return 0; }, toString: function () { return s; } }; }
  L.noTime = H(NaN);   // puste pole godziny
  L.time = function (v) {   // „8:30”, „41:30”, „8:30:15”, „8:30 PM”; null = to nie godzina
    if (v && v.pbt) return v; var m = typeof v === 'string' && /^\s*([-+\u2212]?)(\d{1,5}):([0-5]\d)(?::([0-5]\d))?(?:\s?([ap])\.?m\.?)?\s*$/i.exec(v); if (!m) return null;
    var h = +m[2]; if (m[5]) { if (h < 1 || h > 12) return null; h = h % 12 + (/p/i.test(m[5]) ? 12 : 0); }
    h += m[3] / 60 + (+m[4] || 0) / 3600; return H(m[1] && m[1] !== '+' ? -h : h, !!m[4]);
  };
  function colIdx(s) { s = s.toUpperCase(); var n = 0; for (var i = 0; i < s.length; i++) n = n * 26 + s.charCodeAt(i) - 64; return n - 1; }
  function lex(s) {
    var t = [], i = 0, m, rest;
    while (i < s.length) {
      var ch = s.charAt(i);
      if (/\s/.test(ch)) { i++; continue; }
      if (t.length > 400) throw 0;
      rest = s.slice(i);
      if ((m = /^\d{1,5}:[0-5]\d(:[0-5]\d)?(?![\d:])/.exec(rest))) { t.push({ k: 'h', v: m[0] }); i += m[0].length; continue; }
      /* przecinek dziesiętny; ciąg „1,2,3” to nadal osobne argumenty */
      if (dec === ',' && s.charAt(i - 1) !== ',' && (m = /^(\d+),(\d+)(?![\d.]|,\d)/.exec(rest))) { t.push({ k: 'n', v: parseFloat(m[1] + '.' + m[2]) }); i += m[0].length; continue; }
      if ((m = /^(\d+(\.\d+)?|\.\d+)/.exec(rest))) { t.push({ k: 'n', v: parseFloat(m[1]) }); i += m[0].length; continue; }
      if ((m = /^\{([^\s{}()+\-*/%^,;]{1,60})\}/.exec(rest))) { t.push({ k: 'v', v: m[1] }); i += m[0].length; continue; }
      if ((m = /^(\$?[A-Za-z]{1,2}\$?\d+(?!\w)|[A-Za-z_][A-Za-z_0-9]*)/.exec(rest))) {   // $B$2 = B2; znak $ liczy się tylko przy wypełnianiu w dół
        i += m[0].length; rest = s.slice(i); var w = m[0].replace(/\$/g, '');
        if (/^\s*\(/.test(rest)) { t.push({ k: 'f', v: w.toLowerCase() }); continue; }
        var lw = w.toLowerCase();   // stałe: pi, e (samo „e” – bez cyfr, więc nie myli się z komórką E2)
        if (lw === 'pi' || lw === 'e') { t.push({ k: 'n', v: lw === 'pi' ? Math.PI : Math.E }); continue; }
        var cm = /^([A-Za-z]{1,2})(\d+)$/.exec(w); if (!cm) throw 0;
        var a = { c: colIdx(cm[1]), r: +cm[2] - 1 }, rm = /^:\$?([A-Za-z]{1,2})\$?(\d+)(?![\w])/.exec(rest);
        if (rm) { i += rm[0].length; t.push({ k: 'g', a: a, b: { c: colIdx(rm[1]), r: +rm[2] - 1 }, w: m[0] + rm[0] }); } else t.push({ k: 'c', a: a, w: m[0] });   // w: odwołanie tak, jak je wpisano (zapis do Excela)
        continue;
      }
      if ((m = /^"([^"]*)"|^'([^']*)'/.exec(rest))) { t.push({ k: 's', v: m[1] != null ? m[1] : m[2] }); i += m[0].length; continue; }
      if ((m = /^(<=|>=|<>|!=|==|<|>|=|&)/.exec(rest))) { t.push({ k: 'o', v: m[1] }); i += m[0].length; continue; }
      if ('+-*/%^(),;'.indexOf(ch) >= 0) { t.push({ k: 'o', v: ch === ';' ? ',' : ch }); i++; continue; }
      throw 0;
    }
    return t;
  }
  L.lex = lex;
  /* cx = { v(id), c(kol, wiersz), r(k1, w1, k2, w2) → tablica }; zwraca liczbę lub NaN */
  L.eval = function (expr, cx) { var r = L.evalAny(expr, cx); return typeof r === 'number' ? r : r && r.pbt ? +r : NaN; };
  L.evalAny = function (expr, cx) {
    var t, p = 0, depth = 0; cx = cx || {};
    try { t = lex(String(expr == null ? '' : expr)); } catch (e) { return NaN; }
    function isO(v) { var x = t[p]; return !!x && x.k === 'o' && x.v === v; }
    function N(v) { if (typeof v === 'string') { var w = L.time(v); if (w) return +w; var q = v.replace(/[\s\u00a0\u202f]/g, ''), pc; q = dec === '.' ? q.replace(/,/g, '') : q.replace(',', '.'); pc = /\d%$/.test(q); if (pc) q = q.slice(0, -1); return q !== '' && isFinite(+q) ? +q / (pc ? 100 : 1) : NaN; } return v && (v.pbd || v.pbt || v.pbs) ? +v : v; }
    function ref(id) {   // .d (strona) i L.md (edytor) znają pola i wyniki, które są datą; null = zwykła wartość
      var d = cx.v && cx.v.d ? cx.v.d(id) : L.md ? L.md(id) : null; return d !== null ? d : cx.v ? cx.v(id) : 0;
    }
    function dz(v) { return dt(v) || D(NaN); }
    function ad(a, o, b) {
      var x = dt(a), y = dt(b), g = L.time(a), z = L.time(b); if ((g || z) && (x || y)) return NaN;   // data nie ma godziny, więc nie zgadujemy
      if (g || z) return H(o === '+' ? sc(a) + sc(b) : sc(a) - sc(b), (g && g.pbt > 1) || (z && z.pbt > 1));
      if (!x && !y) { a = sc(a); b = sc(b); return o === '+' ? a + b : a - b; }
      if (x && y) return o === '-' ? x - y : NaN;
      return x ? D(o === '+' ? +x + Math.round(sc(b)) : x - Math.round(sc(b))) : o === '+' ? D(+y + Math.round(sc(a))) : NaN;
    }
    function S(v) { if (Array.isArray(v)) v = sc(v); return typeof v === 'number' ? String(Math.round(v * 1e12) / 1e12).replace('.', dec) : String(v); }
    function sc(v) { if (Array.isArray(v)) { var s = 0; v.forEach(function (x) { s += N(x); }); return s; } return N(v); }
    function T(x) { return typeof x === 'string' ? x !== '' : Array.isArray(x) ? sc(x) !== 0 : x && x.pbs ? String(x) !== '' : x && x.pbt ? +x !== 0 && !isNaN(x) : !!x && !isNaN(x); }
    function ex() { var v = tm(); if (!(isO('+') || isO('-'))) return Array.isArray(v) ? sc(v) : v; while (isO('+') || isO('-')) { var o = t[p++].v; v = ad(v, o, tm()); } return v; }
    function tm() { var v = un(); if (!(isO('*') || isO('/') || isO('%'))) return v; v = sc(v); while (isO('*') || isO('/') || isO('%')) { var o = t[p++].v, r = sc(un()); v = sc(v); v = o === '*' ? v * r : r === 0 ? NaN : o === '/' ? v / r : v % r; } return v; }
    function cc() { var v = ex(); while (isO('&')) { p++; var r = ex(); v = S(v) + S(r); } return v; }
    function cmp(a, o, b) {
      var x, y; if (typeof a === 'number' && typeof b === 'number') { x = a; y = b; }
      else if ((a && a.pbd) || (b && b.pbd)) { x = dt(a); y = dt(b); x = x ? +x : NaN; y = y ? +y : NaN; }
      // pusta komórka jest równa zeru, a tekst przy porównaniu z liczbą „większe / mniejsze” liczy się jak zero
      else if (((a && a.pbs) || (b && b.pbs)) && (typeof a === 'number' || typeof b === 'number') && (/^[<>]=?$/.test(o) || S(a) === '' || S(b) === '')) { x = sc(a); y = sc(b); }
      else { x = S(a).toLowerCase(); y = S(b).toLowerCase(); var nx = N(x), ny = N(y); if (!isNaN(nx) && !isNaN(ny)) { x = nx; y = ny; } }
      switch (o) { case '<': return x < y; case '>': return x > y; case '<=': return x <= y; case '>=': return x >= y; case '=': case '==': return x === y; default: return x !== y; }
    }
    function cm() { var v = cc(); while (t[p] && t[p].k === 'o' && /^(<|>|<=|>=|=|==|!=|<>)$/.test(t[p].v)) { var o = t[p++].v, r = cc(); v = cmp(v, o, r) ? 1 : 0; } return v; }
    function un() { var u; if (isO('-')) { p++; u = un(); return u && u.pbt ? H(-u, u.pbt > 1) : -sc(u); } if (isO('+')) { p++; u = un(); return u && u.pbt ? u : sc(u); } return pw(); }
    function pc() {   // znak % na końcu liczby to procent, a przed kolejną wartością – reszta z dzielenia
      var v = pr(), q; while (isO('%') && (!(q = t[p + 1]) || (q.k === 'o' && q.v !== '('))) { p++; v = sc(v) / 100; } return v;
    }
    function pw() { var b = pc(); if (isO('^')) { p++; return Math.pow(sc(b), sc(un())); } return b; }
    function fn(n, a) {
      var f = []; a.forEach(function (x) { if (Array.isArray(x)) f = f.concat(x); else f.push(x); });
      var rz = function (x) { return Math.round(x * 1e12) / 1e12; };
      var sum = function () { var s = 0; f.forEach(function (x) { s += N(x); }); return s; };
      var tm1 = f.some(function (x) { return x && x.pbt; }), HR = function (v) { return tm1 ? H(v, f.some(function (x) { return x && x.pbt > 1; })) : v; };   // wynik z godzin też jest godziną
      var S0 = function (i) { return a[i] === undefined ? '' : S(a[i]); }, n1 = function () { return Math.max(0, Math.round(sc(a[1]) || 0)); };
      switch (n) {
        case 'if': { var rr = T(a[0]) ? (a.length > 1 ? a[1] : 0) : (a.length > 2 ? a[2] : 0); return Array.isArray(rr) ? sc(rr) : rr; }
        case 'and': return a.every(T) ? 1 : 0; case 'or': return a.some(T) ? 1 : 0; case 'not': return T(a[0]) ? 0 : 1;
        case 'len': return S0(0).length; case 'upper': return S0(0).toUpperCase(); case 'lower': return S0(0).toLowerCase(); case 'trim': return S0(0).replace(/^\s+|\s+$/g, '');
        case 'concat': case 'join': return a.map(function (x, i) { return S0(i); }).join('');
        case 'left': return S0(0).slice(0, n1()); case 'right': return n1() ? S0(0).slice(-n1()) : '';
        case 'contains': return S0(0).toLowerCase().indexOf(S0(1).toLowerCase()) >= 0 ? 1 : 0;
        case 'value': return N(S0(0));
        case 'today': { var z = new Date(); return ymd(z.getFullYear(), z.getMonth() + 1, z.getDate()); }   // wg zegara odwiedzającego
        case 'date': return a.length > 1 ? ymd(sc(a[0]), sc(a[1]), sc(a[2])) : dz(a[0]);
        case 'days': return dz(a[0]) - (a.length > 1 ? dz(a[1]) : fn('today', []));
        case 'addmonths': case 'edate': { var u = new Date(dz(a[0]) * 864e5), y0 = u.getUTCFullYear(), m0 = u.getUTCMonth() + Math.round(sc(a[1])); return ymd(y0, m0 + 1, Math.min(u.getUTCDate(), new Date(Date.UTC(y0, m0 + 1, 0)).getUTCDate())); }   // 31.01 + 1 miesiąc = ostatni dzień lutego
        case 'year': case 'month': case 'day': case 'weekday': { var q0 = new Date(dz(a[0]) * 864e5); return n === 'year' ? q0.getUTCFullYear() : n === 'month' ? q0.getUTCMonth() + 1 : n === 'day' ? q0.getUTCDate() : (q0.getUTCDay() + 6) % 7 + 1; }
        case 'hours': return sc(a[0]);
        case 'time': return a.length > 1 ? H(sc(a[0]) + sc(a[1]) / 60 + (a.length > 2 ? sc(a[2]) / 3600 : 0), a.length > 2) : (typeof a[0] === 'string' && L.time(a[0])) || (a[0] && a[0].pbt ? a[0] : H(sc(a[0])));
        case 'timediff': { var k0 = (sc(a[0]) - sc(a[1])) % 24, w0 = L.time(a[0]), w1 = L.time(a[1]); return H(k0 < -1e-6 ? k0 + 24 : Math.max(0, k0), (w0 && w0.pbt > 1) || (w1 && w1.pbt > 1)); }   // zmiana nocna: 22:00–6:00 to 8 godzin
        case 'text': if (a[0] && a[0].pbs) return S(a[0]); if (a.length < 2 && L.time(a[0])) return S(L.time(a[0])); if (dt(a[0])) return S(dt(a[0])); return L.fmt(sc(a[0]), a.length > 1 ? Math.max(0, Math.round(sc(a[1]) || 0)) : null, '', '', false);
        case 'round': var d = a.length > 1 ? Math.max(0, Math.min(10, Math.round(sc(a[1])))) : 0, k = Math.pow(10, d), rv = sc(a[0]), rs = Math.abs(rv) * k; if (rs < 1e15) rs = Math.floor(+rs.toPrecision(15) + .5); return (rv < 0 ? -rs : rs) / k;   // jak w Excelu: połówki od zera, a 0,035 × 100 to w zapisie dwójkowym 3,4999…
        case 'floor': return Math.floor(f[0]); case 'ceil': return Math.ceil(f[0]); case 'abs': return HR(Math.abs(f[0])); case 'sqrt': return Math.sqrt(f[0]);
        case 'min': case 'max': if (f.length && f.every(function (x) { return x && x.pbd; })) return D(Math[n].apply(null, f)); return f.length ? HR(Math[n].apply(null, f)) : 0;

        /* trygonometria: radiany (sin…), stopnie (sind…); wynik zaokrąglony do 12 miejsc, by sind(30) = 0,5 a nie 0,49999… */
        case 'sin': return rz(Math.sin(f[0])); case 'cos': return rz(Math.cos(f[0])); case 'tan': case 'tg': return rz(Math.tan(f[0]));
        case 'asin': case 'arcsin': return rz(Math.asin(f[0])); case 'acos': case 'arccos': return rz(Math.acos(f[0]));
        case 'atan': case 'arctg': case 'atg': return rz(Math.atan(f[0])); case 'atan2': return rz(Math.atan2(f[0], f[1]));
        case 'sind': return rz(Math.sin(f[0] * Math.PI / 180)); case 'cosd': return rz(Math.cos(f[0] * Math.PI / 180)); case 'tand': return rz(Math.tan(f[0] * Math.PI / 180));
        case 'asind': return rz(Math.asin(f[0]) * 180 / Math.PI); case 'acosd': return rz(Math.acos(f[0]) * 180 / Math.PI); case 'atand': return rz(Math.atan(f[0]) * 180 / Math.PI);
        case 'rad': return rz(f[0] * Math.PI / 180); case 'deg': return rz(f[0] * 180 / Math.PI);
        case 'ln': return Math.log(f[0]); case 'log': return Math.log10(f[0]); case 'pow': return Math.pow(f[0], f[1]);
        case 'sum': return HR(sum()); case 'count': return f.length; case 'avg': case 'average': return f.length ? HR(sum() / f.length) : 0;
      }
      throw 0;
    }
    function pr() {
      if (++depth > 60) throw 0;
      var x = t[p++], v; if (!x) throw 0;
      if (x.k === 'n') v = x.v;
      else if (x.k === 's') v = x.v;
      else if (x.k === 'h') v = L.time(x.v);
      else if (x.k === 'v') v = /\$$/.test(x.v) ? (cx.t ? cx.t(x.v.slice(0, -1)) : '') : ref(x.v);
      else if (x.k === 'c') v = cx.c ? cx.c(x.a.c, x.a.r) : 0;
      else if (x.k === 'g') v = cx.r ? cx.r(x.a.c, x.a.r, x.b.c, x.b.r) : [];
      else if (x.k === 'f') {
        p++; var a = [];
        if (!isO(')')) for (;;) {
          var q = t[p], q2 = t[p + 1];
          if (q && q.k === 'g' && q2 && q2.k === 'o' && (q2.v === ',' || q2.v === ')')) { p++; a.push(cx.r ? cx.r(q.a.c, q.a.r, q.b.c, q.b.r) : []); } else a.push(cm());
          if (isO(',')) { p++; continue; } break;
        }
        if (!isO(')')) throw 0; p++; v = fn(x.v, a);
      } else if (x.k === 'o' && x.v === '(') { v = cm(); if (!isO(')')) throw 0; p++; }
      else throw 0;
      depth--; return v;
    }
    try { var r = cm(); if (Array.isArray(r)) r = sc(r); if (p < t.length) return NaN; if (r && r.pbs) return String(r) || 0; if (typeof r === 'string') return r; if (r && (r.pbd || r.pbt)) return isFinite(r) ? r : NaN; return typeof r === 'number' && isFinite(r) ? r + 0 : NaN; } catch (e) { return NaN; }   // + 0: bez „-0”
  };
  L.num = num; L.sep = function () { return dec; };
  // wyrażenie albo gotowa kwota, np. „1 234,50 zł” wstawiona z arkusza, której nie da się policzyć jak formuły
  L.amt = function (x, cx) { var v = L.evalAny(x, cx), s = String(x == null ? '' : x).trim(); return typeof v === 'number' && isNaN(v) && /^[-+\u2212]?\s*\D{0,3}\s*\d[\d\s.,\u00a0\u202f]*(%|[^\d\s()+*\/^&<>={}"']{1,4})?$/.test(s) && L.hasNum(s) ? num(s) : v; };
  L.fmt = function (v, prec, pre, suf, grp) {
    if (typeof v === 'string') return v; if (v && (v.pbd || v.pbt)) return String(v);
    if (typeof v !== 'number' || !isFinite(v)) return '—';
    var o = { useGrouping: grp ? 'always' : false };   // tak jak w tabeli: „4 820”, a nie „4820” obok „12 000”
    if (prec == null || prec === '') { o.minimumFractionDigits = 0; o.maximumFractionDigits = 2; }
    else { prec = Math.max(0, Math.min(8, Math.round(+prec) || 0)); o.minimumFractionDigits = o.maximumFractionDigits = prec; }
    if (Math.abs(v) < .5 * Math.pow(10, -o.maximumFractionDigits)) v = 0;   // bez „-0,00”
    var s; try { s = v.toLocaleString(L.loc, o); } catch (e) { s = v.toFixed(o.maximumFractionDigits); }
    return (pre || '') + s + (suf || '');
  };
  /* format liczby w komórce tabeli: „rodzaj,miejsca,odstęp,waluta”, np. „cur,2,1,PLN”, „pct,0,1,”, „num,2,0,” */
  L.cur = { PLN: 'zł', EUR: '€', USD: '$', GBP: '£', CHF: 'CHF', CZK: 'Kč', UAH: '₴' };
  L.nf = function (v, spec) {
    var p = String(spec).split(','), d = Math.max(0, Math.min(6, +p[1] || 0)), u = p[0] === 'cur' ? L.cur[p[3]] || p[3] || '' : '', s;
    if (typeof v !== 'number' || !isFinite(v)) return L.fmt(v, null);
    if (p[0] === 'pct') v = +(v * 100).toPrecision(14);   // 0,145 × 100 to w zapisie dwójkowym 14,4999…
    if (Math.abs(v) < .5 * Math.pow(10, -d)) v = 0;       // bez „-0,00”
    var o = { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: p[2] === '1' ? 'always' : false };   // „always”: po polsku odstęp jest domyślnie dopiero od 10 000
    try { s = v.toLocaleString(L.loc, o); } catch (e) { o.useGrouping = p[2] === '1'; try { s = v.toLocaleString(L.loc, o); } catch (e2) { s = v.toFixed(d); } }
    if (p[0] === 'pct') return s + '%';
    if (!u) return s;
    return /^en/.test(L.loc) && /^[$€£]$/.test(u) ? s.replace(/^(\D?)/, function (m) { return m + u; }) : s + '\u00a0' + u;
  };
  /* tabela: grid = tablica wierszy z surowymi tekstami komórek, nf(wiersz, kolumna) = format liczby; zwraca tablicę tekstów (null = zwykła komórka bez „=”); raw = zamiast tekstów same wartości: { v, p } (p = procent) */
  L.calcTable = function (grid, val, nf, raw, txt) {
    var plain = raw;
    var memo = {}, busy = {}, pm = {}, cx;
    var isF = function (raw) { return String(raw).replace(/^\s+/, '').charAt(0) === '='; };
    var isP = function (raw) { return /^[+\-\u2212]?[\d\s.,]*\d\s*%$/.test(String(raw).trim()); };
    var isN = function (raw) { return isF(raw) || L.hasNum(raw); };
    /* czy wynik pokazać jako procent: formuła tylko dodaje, uśrednia lub wybiera komórki z procentami */
    function pct(c, r) {
      var raw = grid[r] && grid[r][c]; if (raw == null) return false; if (!isF(raw)) return isP(raw);
      var k = r + ',' + c, t, n = 0, ok; if (pm[k] !== undefined) return pm[k]; pm[k] = false;
      try { t = lex(String(raw).replace(/^\s+/, '').slice(1)); } catch (e) { return false; }
      var one = function (c1, r1) { var x = grid[r1] && grid[r1][c1]; if (x == null || !isN(x)) return true; n++; return pct(c1, r1); };
      ok = t.every(function (x) {
        if (x.k === 'f') return /^(sum|avg|average|min|max)$/.test(x.v);
        if (x.k === 'o') return '+-(),'.indexOf(x.v) >= 0;
        if (x.k === 'c') return one(x.a.c, x.a.r);
        if (x.k !== 'g') return false;
        for (var i = Math.min(x.a.r, x.b.r); i <= Math.max(x.a.r, x.b.r) && i < grid.length; i++) for (var j = Math.min(x.a.c, x.b.c); j <= Math.max(x.a.c, x.b.c); j++) if (!one(j, i)) return false;
        return true;
      });
      return (pm[k] = ok && n > 0);
    }
    function cv(c, r) {
      var row = grid[r], raw = row && row[c]; if (raw == null) return P('');
      if (!isF(raw)) return dt(String(raw)) || L.time(String(raw)) || (!L.hasNum(raw) && P(String(raw).trim())) || (isP(raw) ? num(raw) / 100 : num(raw));
      var k = r + ',' + c; if (memo[k] !== undefined) return memo[k]; if (busy[k]) return NaN;
      busy[k] = 1; var v = L.evalAny(String(raw).replace(/^\s+/, '').slice(1), cx); busy[k] = 0; return (memo[k] = v);
    }
    cx = { v: val, t: txt || L.mt, c: cv, r: function (c1, r1, c2, r2) {
      var out = [], ra = Math.min(r1, r2), rb = Math.max(r1, r2), ca = Math.min(c1, c2), cb = Math.max(c1, c2);
      for (var r = ra; r <= rb; r++) for (var c = ca; c <= cb; c++) {
        var raw = grid[r] && grid[r][c]; if (raw == null) continue;
        if (!isN(raw)) continue; var x = cv(c, r); if (typeof x !== 'string' || L.hasNum(x)) out.push(x);   // napis z formuły pomija się tak samo jak zwykły tekst
      }
      return out;
    } };
    return grid.map(function (row, r) { return row.map(function (raw, c) {
      if (plain) return { v: cv(c, r), p: pct(c, r) };
      if (!isF(raw)) return null; var v = cv(c, r), s = nf && nf(r, c);
      if (s && typeof v === 'number') return L.nf(v, s);
      return typeof v === 'number' && pct(c, r) ? L.fmt(v * 100, null, '', '%') : L.fmt(v, null);
    }); });
  };
  // komórki tabeli na swoich miejscach w siatce: scalona zajmuje kilka pól, więc numer komórki w wierszu nie wystarcza
  L.grid = function (tb) {
    var at = [], t = tb.tagName === 'TABLE' ? tb : tb.querySelector('table');
    Array.prototype.forEach.call((t && t.pbRows) || tb.querySelectorAll('tr'), function (tr, r) {   // pbRows: kolejność sprzed sortowania, bo formuły odwołują się do numerów wierszy
      var c = 0; at[r] = at[r] || [];
      Array.prototype.forEach.call(tr.children, function (td) {
        while (at[r][c]) c++;
        var o = { td: td, r: r, c: c, rs: td.rowSpan || 1, cs: td.colSpan || 1 };
        for (var i = r; i < r + o.rs; i++) { at[i] = at[i] || []; for (var j = c; j < c + o.cs; j++) at[i][j] = o; }
      });
    });
    return at;
  };
  /* ---- DOM: przeliczanie na żywo (Podgląd i wyeksportowany HTML) ---- */
  L.read = function (n) {
    if (!n) return 0;
    if (n.hasAttribute('data-pbf') || n.hasAttribute('data-pbv')) return parseFloat(n.getAttribute('data-pbv')) || 0;
    if (n.hasAttribute('data-sig')) return n.getAttribute('data-sig') ? 1 : 0;
    var t = n.type; if (t === 'checkbox' || t === 'radio') return n.checked ? 1 : 0;
    if (n.hasAttribute('data-value')) return parseFloat(n.getAttribute('data-value')) || 0;
    if (n.hasAttribute('data-from')) return parseFloat(n.getAttribute('data-from')) || 0;
    if (n.getAttribute('role') === 'progressbar') return parseFloat(n.getAttribute('aria-valuenow')) || 0;
    var s = String(n.value !== undefined ? n.value : n.textContent), h = L.time(s); return h ? +h : num(s);
  };
  L.run = function () {
    var m = {}; Array.prototype.forEach.call(document.querySelectorAll('[data-pbid]'), function (n) { m[n.getAttribute('data-pbid')] = n; });
    var val = function (id) {
      if (!m[id] && /_do$/.test(id) && m[id.slice(0, -3)]) return parseFloat(m[id.slice(0, -3)].getAttribute('data-to')) || 0;
      return L.read(m[id]);
    };
    val.d = function (id) {
      var n = m[id]; if (!n) return null; if (n.type === 'date') return L.date(n.value);
      if (n.type === 'time') return L.time(n.value) || H(NaN);
      if (n.hasAttribute('data-pbt')) return H(+n.getAttribute('data-pbv'), n.getAttribute('data-pbt') === '2');
      if (n.hasAttribute('data-pbd')) return D(+n.getAttribute('data-pbd'));
      return n.value !== undefined && !n.hasAttribute('data-value') ? L.time(String(n.value)) : null;   // godzina wpisana w zwykłe pole albo wybrana z listy
    };
    L.val = val;
    var txt = function (id) {
      var n = m[id]; if (!n) return '';
      if (n.type === 'checkbox' || n.type === 'radio') return n.checked ? L.yes : L.no;
      if (n.hasAttribute('data-sig')) return n.getAttribute('data-sig') ? '✓' : '';
      if (n.hasAttribute('data-pbquiz')) return n.hasAttribute('data-done') ? n.getAttribute('data-value') : '';
      if (n.options && n.selectedIndex >= 0) return n.options[n.selectedIndex].text;
      if (/^(radiogroup|group)$/.test(n.getAttribute('role')) && n.hasAttribute('data-value')) {   // grupa opcji i lista pól: nazwy zaznaczonych
        var on = []; Array.prototype.forEach.call(n.querySelectorAll('input'), function (i) { if (i.checked) on.push(i.nextElementSibling.textContent); }); return on.join(', ');
      }
      return String(n.value !== undefined && (n.value !== '' || /^(TEXTAREA|INPUT)$/.test(n.tagName)) ? n.value : n.textContent || '');
    };
    L.txt = txt;
    var fs = document.querySelectorAll('[data-pbf]'), ks = document.querySelectorAll('[data-pbkpi]');
    for (var pass = 0; pass <= Math.min(fs.length + ks.length, 8); pass++) { Array.prototype.forEach.call(ks, function (k) {   // formuła może liczyć z karty KPI, więc jej wartość musi być aktualna już tutaj
      var v = L.amt(k.getAttribute('data-v'), { v: val }); v = typeof v === 'number' || (v && v.pbt) ? +v : NaN; k.setAttribute('data-pbv', isFinite(v) ? v : '');
    }); Array.prototype.forEach.call(fs, function (f) {
      var v = L.evalAny(f.getAttribute('data-pbf'), { v: val, t: txt });
      var isD = v && v.pbd; if (isD) f.setAttribute('data-pbd', +v); else f.removeAttribute('data-pbd'); if (v && v.pbt) f.setAttribute('data-pbt', v.pbt); else f.removeAttribute('data-pbt');
      f.setAttribute('data-pbv', !isD && isFinite(v) ? +v : '');
      f.textContent = L.fmt(v, f.getAttribute('data-prec'), f.getAttribute('data-pre'), f.getAttribute('data-suf'), f.getAttribute('data-grp') === '1');
    }); }
    Array.prototype.forEach.call(document.querySelectorAll('[data-pbtbl]'), function (tb) {
      var cells = L.grid(tb), grid = cells.map(function (row, r) {
        return row.map(function (o, c) { return o.r !== r || o.c !== c ? '' : o.td.hasAttribute('data-pbc') ? o.td.getAttribute('data-pbc') : o.td.textContent; });
      });
      var res = L.calcTable(grid, val, function (r, c) { return cells[r][c].td.getAttribute('data-nf'); }, false, txt);
      res.forEach(function (row, r) { row.forEach(function (txt, c) { if (txt !== null) cells[r][c].td.textContent = txt; }); });
    });
    L.hooks.forEach(function (h) { try { h(L, val); } catch (e) { if (window.console) console.warn('[PanelBuilder] hak formuły', e); } });
  };
  L.start = function () { document.addEventListener('input', L.run); document.addEventListener('change', L.run); L.run(); };
  return L;
}
const PBFX = pbFxLib();

const fxBusy = new Set();   // formuły właśnie liczone: odwołanie do siebie, także przez inną formułę, daje 0 zamiast zawieszenia programu
/* wartość elementu wg modelu (stan początkowy – do renderu statycznego: edytor, PNG, PDF, start eksportu) */
function fxModelVal(id, depth = 0) {
  let e = elements.find(x => x.aiId === id), hi = false;
  if (!e && /_do$/.test(id)) { e = elements.find(x => x.aiId === id.slice(0, -3) && x.type === 'range'); hi = true; }
  if (!e || depth > 6) return 0;
  switch (e.type) {
    case 'range': return exRangeVals(e)[hi ? 1 : 0];
    case 'checklist': case 'radiogroup': return exGroupVal(e);
    case 'steps': { const n = String(e.label || '').split(/[,;\n]/).filter(s => s.trim()).length || 1; return clamp(Math.round(+e.value || 1), 1, n); }
    case 'checkbox': case 'radio': case 'switch': return e.checked ? 1 : 0;
    case 'slider': case 'progress': case 'ring': case 'rating': return +e.value || 0;
    case 'input': case 'textarea': return +(PBFX.time(e.label) ?? PBFX.num(e.label));
    case 'select': { const v = fxOptions(e.label)[0].v; return +(PBFX.time(v) ?? PBFX.num(v)); }
    case 'time': return +(PBFX.time(e.value) ?? 0);
    case 'formula': { if (fxBusy.has(e) || fxBusy.size > 12) return 0; const v = fxEval(e, depth + 1); return typeof v === 'number' || (v && v.pbt) ? +v : PBFX.num(v); }
    case 'kpi': { const v = PBFX.amt(e.kpiValue, { v: i => fxModelVal(i, depth + 1) }); return (typeof v === 'number' || (v && v.pbt)) && isFinite(v) ? +v : 0; }
  }
  return 0;
}
const fxOptions = label => String(label || 'Opcja 1').split(',').map(s => { s = s.trim(); const m = /^(.*?)\s*=\s*(-?[\d.,]+)$/.exec(s); return m ? { t: m[1], v: m[2] } : { t: s, v: s }; });
const fxModelText = id => {
  const e = elements.find(x => x.aiId === id); if (!e) return '';
  switch (e.type) {
    case 'checkbox': case 'radio': case 'switch': return e.checked ? PBFX.yes : PBFX.no;
    case 'input': case 'textarea': return String(e.label == null ? '' : e.label);
    case 'select': return fxOptions(e.label)[0].t;
    case 'date': case 'time': return String(e.value || '');
    case 'signature': case 'quiz': return '';
    case 'search': return String(e.label || '');
    case 'radiogroup': case 'checklist': { const o = exOpts(e.label, 'Opcja', e.type === 'radiogroup'), on = [...exSet(e.value, o.length)]; return (e.type === 'radiogroup' ? on.slice(0, 1) : on.sort((a, b) => a - b)).map(k => o[k - 1].t).join(', '); }
  }
  return String(fxModelVal(id));
};
PBFX.mt = fxModelText;
const fxEval = (e, depth = 0) => { fxBusy.add(e); try { return PBFX.evalAny(e.formula, { v: id => fxModelVal(id, depth), t: fxModelText }); } finally { fxBusy.delete(e); } };
const fxFormat = (e, v) => PBFX.fmt(v, e.precision, e.prefix, e.suffix, e.group !== false);
/* pole daty albo wynik innej formuły (wg modelu), bo może być datą */
PBFX.md = id => {
  const e = elements.find(x => x.aiId === id); if (!e) return null; if (e.type === 'date') return PBFX.date(e.value || '');
  if (e.type === 'time') return PBFX.time(e.value) || PBFX.noTime; if (e.type === 'input' || e.type === 'textarea') return PBFX.time(e.label); if (e.type === 'select') return PBFX.time(fxOptions(e.label)[0].v);
  if (e.type !== 'formula') return null; if (fxBusy.has(e) || fxBusy.size > 12) return 0;
  const v = fxEval(e); return typeof v === 'string' ? PBFX.num(v) : v;
};
/* czy eksport potrzebuje skryptu przeliczającego */
const fxNeeded = () => condNeeded() || elements.some(e => !isOut(e) && inPanel(e) && (e.type === 'formula' || e.type === 'chart' || e.type === 'kpi' || (e.type === 'table' && (e.sortable || e.searchBy || tblDayRules(e))) || (e.type === 'table' && tblRows(e).some(r => r.some(x => /^\s*=/.test(x))))));
const fxInner = () => `${pbChartSvg}\n${pbChartItems}\n${pbKpiCalc}\n${pbChartTip}\n${pbVizHook}\n${pbCellDate}\n${pbCellVal}\n${pbTint}\n${pbRuleHook}\n${pbTableUi}\nvar PBFX = (${pbFxLib})();\nPBFX.setLoc(${JSON.stringify(panelLoc())});\nPBFX.hooks.push(pbVizHook, pbRuleHook);\nPBFX.start();\npbTableUi(PBFX);\n`;
const fxScript = () => `<script>\n${fxInner()}<\/script>\n`;

/* elementy, które można zliczać – chipy w inspektorze */
const FX_TYPES = ['input', 'slider', 'select', 'checkbox', 'radio', 'switch', 'progress', 'rating', 'ring', 'range', 'steps', 'checklist', 'radiogroup', 'date', 'time', 'formula', 'kpi', 'quiz'];
function fxChips(self, forProp, ops = true) {
  const list = elements.filter(x => x !== self && FX_TYPES.includes(x.type) && x.aiId);
  const chip = 'rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-ink-100 hover:bg-ink-700';
  const btn = (txt, ins, title) => `<button type="button" data-fx="${esc(ins)}" data-fx-for="${forProp}" title="${esc(title || ins)}" class="${chip}">${esc(txt)}</button>`;
  return `<div class="fld"><span class="lbl">Wstaw element (kliknij, by dodać do wzoru)</span><div class="flex flex-wrap gap-1">${list.length ? list.map(x => btn(x.aiId, '{' + x.aiId + '}', `${TYPES[x.type].name}${x.type === 'range' ? ' (od)' : x.label ? ': ' + x.label : ''}`) + (x.type === 'range' ? btn(x.aiId + '_do', '{' + x.aiId + '_do}', 'Zakres (do)') : '') + (['input', 'textarea', 'select'].includes(x.type) ? btn(x.aiId + '$', '{' + x.aiId + '$}', 'Tekst z pola (do funkcji tekstowych i warunków)') : '')).join('') : '<span class="text-[10px] text-ink-500">Brak pól, suwaków i przełączników do zliczania – dodaj je na płótnie.</span>'}</div></div>` +
    (ops ? `<div class="flex flex-wrap gap-1">${['+', '-', '*', '/', '(', ')'].map(o => btn(o, ' ' + o + ' ')).join('')}${['round(', 'min(', 'max(', 'sum(', 'avg('].map(o => btn(o, o)).join('')}</div>
      <details class="rounded border border-ink-700 px-2 py-1"><summary class="cursor-pointer text-[11px] text-ink-300">Warunki i tekst</summary><div class="mt-1.5 flex flex-wrap gap-1">${[['if(', 'if(warunek; gdy_prawda; gdy_fałsz)'], ['and(', 'and(a; b) – oba prawdziwe'], ['or(', 'or(a; b) – któryś prawdziwy'], ['not(', 'not(a)'], ['>', 'większe'], ['<', 'mniejsze'], ['>=', 'większe lub równe'], ['<=', 'mniejsze lub równe'], ['=', 'równe'], ['<>', 'różne'], ['&', 'łączenie tekstów'], ['""', 'tekst w cudzysłowie'], ['len(', 'długość tekstu'], ['upper(', 'WIELKIE litery'], ['lower(', 'małe litery'], ['trim(', 'bez spacji z brzegów'], ['concat(', 'połącz teksty'], ['left(', 'left(tekst; n)'], ['right(', 'right(tekst; n)'], ['contains(', 'contains(tekst; fragment)'], ['text(', 'text(liczba; miejsca)'], ['value(', 'tekst na liczbę']].map(([o, ti]) => btn(o, o === '>' || o === '<' || o === '>=' || o === '<=' || o === '=' || o === '<>' || o === '&' ? ' ' + o + ' ' : o === '""' ? '""' : o, ti)).join('')}</div></details>
      <details class="rounded border border-ink-700 px-2 py-1"><summary class="cursor-pointer text-[11px] text-ink-300">Daty</summary><div class="mt-1.5 flex flex-wrap gap-1">${[['today()', 'dzisiejsza data (w dniu otwarcia strony)'], ['days(', 'days(data) – ile dni zostało; days(do; od) – dni między datami'], ['addmonths(', 'addmonths(data; miesiące)'], ['date(', 'date(rok; miesiąc; dzień)'], ['year(', 'rok z daty'], ['month(', 'miesiąc z daty (1–12)'], ['day(', 'dzień miesiąca'], ['weekday(', 'dzień tygodnia (1 = poniedziałek)']].map(([o, ti]) => btn(o, o, ti)).join('')}</div><p class="mt-1.5 text-[10px] leading-snug text-ink-500">Do daty można dodać dni: today() + 14. Różnica dwóch dat to liczba dni. Gdy wynikiem jest data, prefiks i sufiks się nie pokazują.</p></details>
      <details class="rounded border border-ink-700 px-2 py-1"><summary class="cursor-pointer text-[11px] text-ink-300">Godziny</summary><div class="mt-1.5 flex flex-wrap gap-1">${[['timediff(', 'timediff(do; od) – czas między godzinami, także przez północ'], ['hours(', 'hours(czas) – liczba godzin, np. 8:30 to 8,5'], ['time(', 'time(godziny; minuty) – zamienia liczby na godzinę']].map(([o, ti]) => btn(o, o, ti)).join('')}</div><p class="mt-1.5 text-[10px] leading-snug text-ink-500">Godziny można dodawać i odejmować: {do} - {od} - 0:30. Pomnożone przez stawkę dają kwotę: 8:30 * 30 = 255. Gdy wynikiem jest godzina, prefiks i sufiks się nie pokazują.</p></details>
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
    return `<div${attrs} data-pbf="${esc(el.formula)}" data-prec="${el.precision ?? ''}" data-pre="${esc(pre)}" data-suf="${esc(suf)}" data-grp="${el.group !== false ? 1 : 0}" data-pbv="${!v.pbd && isFinite(v) ? +v : ''}"${v.pbt ? ` data-pbt="${v.pbt}"` : ''} style="${common}${flex}${T}${frame}padding:0 12px;overflow:hidden;white-space:nowrap;">${esc(fxFormat(el, v))}</div>`;
  },
  inspector: (e, F) => F.area('Wzór', 'formula', e.formula, { rows:3, ph:'{input_1} + {input_2} * 1.23' }) + fxChips(e, 'formula') +
    `<div class="text-[11px] text-ink-300">Wynik (wartości początkowe): <b class="text-ink-50">${esc(fxFormat(e, fxEval(e)))}</b></div>` +
    `<div class="grid grid-cols-2 gap-2">${F.num('Miejsca po przecinku', 'precision', e.precision, { min:0, max:8 })}${F.text('Prefiks', 'prefix', e.prefix)}</div>` + F.text('Sufiks', 'suffix', e.suffix) +
    F.check('Separator tysięcy', 'group', e.group !== false) +
    '<p class="text-[10px] leading-snug text-ink-500">Działania: + − * / % ^ i nawiasy; funkcje round(x; n), floor, ceil, abs, sqrt, min, max, sum, avg, pow(a; b), ln, log; trygonometria w radianach (sin, cos, tan, asin, acos, atan, atan2) i stopniach (sind, cosd, tand, asind, acosd, atand), rad(°), deg(rad); stałe pi i e. Checkbox / przełącznik = 1 lub 0. Lista: opcje w formie „Nazwa=cena”. Procent: 23% to 0,23. Argumenty oddzielaj średnikiem, bo 3,5 to ułamek. Dzielenie przez zero daje „—”. Wynik przelicza się w Podglądzie i w wyeksportowanym HTML.</p>'
});
