'use strict';
/* =====================================================================
   WYKRES (słupkowy, liniowy, kołowy, pierścieniowy – czysty SVG) i KARTA KPI
   Dane wykresu: linie „Etykieta: wartość”, gdzie wartość to liczba, formuła albo {id_elementu}.
   pbChartSvg / pbChartItems / pbKpiCalc / pbVizHook trafiają też do wyeksportowanego HTML (toString) –
   muszą zostać samodzielnymi funkcjami globalnymi (bez odwołań do edytora).
   ===================================================================== */
function pbChartSvg(type, items, o) {
  var W = o.w || 300, H = o.h || 200, n = items.length;
  var e = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var nf = function (v) { return String(Math.round(v * 100) / 100).replace('.', ','); };
  var MIX = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];
  var ac = o.ac || '#2563eb', mix = o.pal !== 'accent', round = type === 'pie' || type === 'donut';
  var cols = o.cols || [], col = function (i) { return cols[i] || (mix ? MIX[i % MIX.length] : ac); };   // cols: gotowe kolory serii policzone w edytorze (paleta motywu, własne)
  var ns = 1; if (!round) items.forEach(function (x) { if (x.vs) ns = Math.max(ns, x.vs.length); });   // ns: liczba serii (kołowe pokazują tylko pierwszą)
  var serN = function (i) { return (o.ser || [])[i] || String(i + 1); };
  var op = function (i) { var c = ns > 1 ? ns : n; return (round || ns > 1) && !mix && !cols[i] && c > 1 ? (1 - .6 * i / (c - 1)).toFixed(2) : '1'; };
  var head = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="display:block" role="img">';
  if (!n) return head + '<text x="' + W / 2 + '" y="' + H / 2 + '" text-anchor="middle" font-size="12" fill="currentColor" opacity=".5">Brak danych</text></svg>';
  var s = head, i, v = items.map(function (x) { return Math.max(0, x.v); });
  if (round) {
    var lw = o.leg ? Math.min(W * .42, 140) : 0, cx = (W - lw) / 2, cy = H / 2, r = Math.max(10, Math.min(W - lw, H) / 2 - 8), ri = type === 'donut' ? r * .58 : 0;
    var tot = v.reduce(function (a, b) { return a + b; }, 0), a0 = -Math.PI / 2;
    var pt = function (rr, a) { return (cx + rr * Math.cos(a)).toFixed(2) + ' ' + (cy + rr * Math.sin(a)).toFixed(2); };
    if (tot <= 0) s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="currentColor" opacity=".2"/>';
    else for (i = 0; i < n; i++) {
      var fr = v[i] / tot; if (fr <= 0) continue;
      var a1 = a0 + fr * Math.PI * 2;
      if (fr >= .9999) s += ri ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + ri) / 2 + '" fill="none" stroke="' + col(i) + '" stroke-opacity="' + op(i) + '" stroke-width="' + (r - ri) + '"/>' : '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + col(i) + '" fill-opacity="' + op(i) + '"/>';
      else {
        var big = fr > .5 ? 1 : 0, d = 'M' + pt(r, a0) + ' A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + pt(r, a1) + (ri ? ' L' + pt(ri, a1) + ' A' + ri + ' ' + ri + ' 0 ' + big + ' 0 ' + pt(ri, a0) + ' Z' : ' L' + cx + ' ' + cy + ' Z');
        s += '<path d="' + d + '" fill="' + col(i) + '" fill-opacity="' + op(i) + '" stroke="#fff" stroke-width="1.5"/>';
      }
      if (fr >= .07) { var am = (a0 + a1) / 2, rm = ri ? (r + ri) / 2 : r * .62; s += '<text x="' + (cx + rm * Math.cos(am)).toFixed(1) + '" y="' + (cy + rm * Math.sin(am) + 3.5).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#fff" style="paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:2px">' + Math.round(fr * 100) + '%</text>'; }
      a0 = a1;
    }
    if (ri && tot > 0) s += '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">' + nf(tot) + '</text>';
    if (o.leg) {
      var rowH = Math.min(18, (H - 16) / n), y0 = H / 2 - rowH * n / 2, lx = W - lw + 4, mc = Math.max(4, Math.floor((lw - 20) / 6));
      for (i = 0; i < n; i++) s += '<rect x="' + lx + '" y="' + (y0 + i * rowH + 2) + '" width="10" height="10" rx="2" fill="' + col(i) + '" fill-opacity="' + op(i) + '"/><text x="' + (lx + 15) + '" y="' + (y0 + i * rowH + 11) + '" font-size="10" fill="currentColor">' + e(items[i].l.length > mc ? items[i].l.slice(0, mc - 1) + '…' : items[i].l) + '</text>';
    }
    return s + '</svg>';
  }
  /* ---------- wykresy z osią: słupki (pionowe / poziome, obok siebie / skumulowane) i linie, jedna lub kilka serii ---------- */
  var hor = type === 'barh' || type === 'stackh', stack = type === 'stack' || type === 'stackh', line = type === 'line', k, y;
  var val = function (it, q) { return ns > 1 ? (it.vs && isFinite(it.vs[q]) ? it.vs[q] : 0) : it.v; };
  var tw = function (t) { return String(t).length * 5.8; }, cut = function (t, m) { return t.length > m ? t.slice(0, Math.max(1, m - 1)) + '…' : t; };
  var mx = 0, mn = 0, tot2 = [];
  for (i = 0; i < n; i++) {
    var up = 0, dn = 0;
    for (k = 0; k < ns; k++) { y = val(items[i], k); if (stack) { if (y > 0) up += y; else dn += y; } else { up = Math.max(up, y); dn = Math.min(dn, y); } }
    tot2.push({ up: up, dn: dn }); mx = Math.max(mx, up); mn = Math.min(mn, dn);
  }
  if (!(mx > mn)) mx = 1;
  var nice = function (x, top) { var p = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : top && f > 2.5 && f <= 4 ? 4 : f <= 5 ? 5 : 10) * p; };   // 4 dzieli się na cztery równe kroki, więc nadaje się tylko na koniec osi
  var st = mn < 0 ? nice((mx - mn) / 4) : nice(mx, true) / 4, lo = Math.floor(mn / st + 1e-9) * st, nt = mn < 0 ? Math.max(1, Math.ceil(mx / st - 1e-9) - Math.round(lo / st)) : 4, hi = lo + st * nt;
  var tickW = 0, labW = 0, endW = 0;
  for (i = 0; i <= nt; i++) tickW = Math.max(tickW, tw(nf(lo + st * i)));
  for (i = 0; i < n; i++) { labW = Math.max(labW, tw(items[i].l)); for (k = 0; k < ns; k++) endW = Math.max(endW, tw(nf(stack ? tot2[i].up + tot2[i].dn : val(items[i], k)))); }
  var legH = ns > 1 && o.leg ? 18 : 0, B = mn < 0 && !hor ? 34 : 24,   // pod słupkiem w dół mieści się jeszcze jego wartość
    T = (hor ? 6 : 14) + legH;
  var catW = hor ? Math.min(labW + 10, W * .35) : 0, L = hor ? catW + (mn < 0 ? endW + 4 : 0) : Math.max(38, Math.min(tickW + 9, W * .4)), Rr = hor ? Math.max(12, endW + 8) : 10;
  var pw = Math.max(10, W - L - Rr), ph = Math.max(10, H - T - B);
  var pos = function (x) { var r = (x - lo) / (hi - lo); return hor ? L + r * pw : T + ph - r * ph; }, p0 = pos(0), F = function (x) { return x.toFixed(1); };
  for (i = 0; i <= nt; i++) {
    var tv = lo + st * i, zero = Math.abs(tv) < st / 1e6, g = pos(tv);
    if (o.grid || zero) s += '<line ' + (hor ? 'x1="' + F(g) + '" x2="' + F(g) + '" y1="' + F(T) + '" y2="' + F(T + ph) : 'x1="' + F(L) + '" x2="' + F(W - Rr) + '" y1="' + F(g) + '" y2="' + F(g)) + '" stroke="currentColor" opacity="' + (zero ? .35 : .13) + '"/>';
    s += '<text x="' + F(hor ? g : L - 5) + '" y="' + F(hor ? H - 8 : g + 3.5) + '" text-anchor="' + (hor ? 'middle' : 'end') + '" font-size="10" fill="currentColor" opacity=".65">' + nf(tv) + '</text>';
  }
  if (legH) {
    var slot = (W - 16) / ns, lx2 = 8;
    for (k = 0; k < ns; k++) {
      var nm = cut(serN(k), Math.max(2, Math.floor((slot - 20) / 5.8)));
      s += '<rect x="' + F(lx2) + '" y="4" width="10" height="10" rx="2" fill="' + col(k) + '" fill-opacity="' + op(k) + '"/><text x="' + F(lx2 + 14) + '" y="13" font-size="10" fill="currentColor">' + e(nm) + '</text>';
      lx2 += Math.min(slot, 14 + tw(nm) + 12);
    }
  }
  var band = (hor ? ph : pw) / n, mid = [];
  for (i = 0; i < n; i++) mid.push((hor ? T : L) + band * i + band / 2);
  // podpis wartości przy końcu słupka: za końcem po stronie, w którą słupek rośnie
  var tag = function (at, x, neg) {
    var c = pos(x);
    return '<text x="' + F(hor ? c + (neg ? -4 : 4) : at) + '" y="' + F(hor ? at + 3.5 : c + (neg ? 12 : -6)) + '" text-anchor="' + (hor ? (neg ? 'end' : 'start') : 'middle') + '" font-size="10" font-weight="600" fill="currentColor">';
  };
  if (line) {
    for (k = 0; k < ns; k++) {
      var lc = ns > 1 ? col(k) : ac, lo2 = ns > 1 ? ' stroke-opacity="' + op(k) + '"' : '', pts = [];
      for (i = 0; i < n; i++) pts.push(F(mid[i]) + ',' + F(pos(val(items[i], k))));
      if (ns < 2) s += '<polygon points="' + F(mid[0]) + ',' + F(p0) + ' ' + pts.join(' ') + ' ' + F(mid[n - 1]) + ',' + F(p0) + '" fill="' + lc + '" fill-opacity=".12"/>';
      s += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + lc + '"' + lo2 + ' stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
      for (i = 0; i < n; i++) s += '<circle cx="' + F(mid[i]) + '" cy="' + F(pos(val(items[i], k))) + '" r="' + (ns > 1 ? 3 : 3.5) + '" fill="#fff" stroke="' + lc + '"' + lo2 + ' stroke-width="2"/>';
      if (ns < 2 && band >= 28) for (i = 0; i < n; i++) s += tag(mid[i], items[i].v, false) + nf(items[i].v) + '</text>';
    }
  } else {
    var gw = ns > 1 && !stack ? Math.min(band * .8, 40 * ns) : Math.min(band * .62, 64), one = ns > 1 && !stack ? gw / ns : gw, bw = ns > 1 && !stack ? one * .92 : gw;
    for (i = 0; i < n; i++) {
      var a = 0, z = 0;
      for (k = 0; k < ns; k++) {
        y = val(items[i], k); var from = 0;
        if (stack) { if (y < 0) { from = z; z += y; } else { from = a; a += y; } }
        var q1 = pos(from), q2 = pos(from + y), c0 = mid[i] - gw / 2 + (stack ? 0 : one * k) + (one - bw) / 2, w = Math.abs(q2 - q1), q = Math.min(q1, q2), ci = ns > 1 ? k : i;
        s += '<rect x="' + F(hor ? q : c0) + '" y="' + F(hor ? c0 : q) + '" width="' + F(hor ? w : bw) + '" height="' + F(hor ? bw : w) + '" rx="' + (stack ? 0 : Math.min(3, F(bw / 4))) + '" fill="' + col(ci) + '"' + (ns > 1 && op(ci) !== '1' ? ' fill-opacity="' + op(ci) + '"' : '') + '/>';
        if (!stack && (hor ? bw >= 9 : one >= (ns > 1 ? 22 : 17) && band >= 28)) s += tag(c0 + bw / 2, y, y < 0) + nf(y) + '</text>';
      }
      if (stack && band >= (hor ? 11 : 28)) { var sum = a + z, neg = !a && z < 0; s += tag(mid[i], neg ? z : a, neg) + nf(sum) + '</text>'; }
    }
  }
  var every = hor ? Math.max(1, Math.ceil(11 / band)) : 1, mc2 = hor ? Math.max(2, Math.floor((catW - 8) / 5.8)) : Math.max(3, Math.floor(band / 6));
  for (i = 0; i < n; i += every) s += '<text x="' + F(hor ? catW - 5 : mid[i]) + '" y="' + F(hor ? mid[i] + 3.5 : H - 10) + '" text-anchor="' + (hor ? 'end' : 'middle') + '" font-size="10" fill="currentColor" opacity=".8">' + e(cut(items[i].l, mc2)) + '</text>';
  return s + '</svg>';
}
/* lines: [[etykieta, wyrażenie, wyrażenie 2. serii, …], …] → [{ l, v, vs }] (błąd / dzielenie przez zero = 0); v = pierwsza seria */
function pbChartItems(L, lines, val) {
  return lines.map(function (r) {
    var vs = r.slice(1).map(function (x) { var v = L.eval(x, { v: val }); return isFinite(v) ? v : 0; });
    return { l: String(r[0]), v: vs[0] || 0, vs: vs };
  });
}
/* karta KPI: o = { v, t, prec, pre, suf, grp, tsuf } → { v, vt (tekst wartości), t, tt (tekst trendu), up } */
function pbKpiCalc(L, o, val) {
  var cx = { v: val }, v = L.eval(o.v, cx), r = { v: v, vt: L.fmt(v, o.prec, o.pre, o.suf, o.grp), t: null, tt: '', up: true };
  if (String(o.t || '').replace(/\s/g, '')) {
    var t = L.eval(o.t, cx); r.t = t; r.up = !(isFinite(t) && t < 0);
    r.tt = isFinite(t) ? (t < 0 ? '▼ ' : '▲ ') + L.fmt(Math.abs(t), null, '', o.tsuf, 0) : '—';
  }
  return r;
}
/* przeliczanie wykresów i KPI w DOM (Podgląd i wyeksportowany HTML) – podpinane do PBFX.hooks */
function pbVizHook(L, val) {
  var all = function (sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }, g = function (n, k) { return n.getAttribute('data-' + k); };
  all('[data-pbchart]', function (n) {
    var lines, cols, ser; try { lines = JSON.parse(g(n, 'lines') || '[]'); } catch (e) { lines = []; }
    try { cols = JSON.parse(g(n, 'cols') || '[]'); } catch (e) { cols = []; }
    try { ser = JSON.parse(g(n, 'ser') || '[]'); } catch (e) { ser = []; }
    n.innerHTML = pbChartSvg(g(n, 'ct'), pbChartItems(L, lines, val), { w: +g(n, 'w'), h: +g(n, 'h'), grid: g(n, 'grid') === '1', leg: g(n, 'leg') === '1', pal: g(n, 'pal'), ac: g(n, 'ac'), cols: cols, ser: ser });
  });
  all('[data-pbkpi]', function (n) {
    var r = pbKpiCalc(L, { v: g(n, 'v'), t: g(n, 't'), prec: g(n, 'prec'), pre: g(n, 'pre'), suf: g(n, 'suf'), grp: g(n, 'grp') === '1', tsuf: g(n, 'tsuf') }, val);
    n.setAttribute('data-pbv', isFinite(r.v) ? r.v : '');
    var ve = n.querySelector('[data-k="v"]'), te = n.querySelector('[data-k="t"]');
    if (ve) ve.textContent = r.vt;
    if (te) { te.textContent = r.tt; te.style.color = r.up ? '#15803d' : '#b91c1c'; te.style.background = r.up ? 'rgba(22,163,74,.12)' : 'rgba(220,38,38,.12)'; }
  });
}
PBFX.hooks.push(pbVizHook);

/* dane wykresu: „Etykieta: wartość; wartość 2. serii” w liniach → [[etykieta, wyrażenie, …]] */
const chartLines = txt => String(txt || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, CHART_ROWS).map(s => { const i = s.indexOf(':'); return i < 0 ? [s, '0'] : [s.slice(0, i).trim(), ...chartVals(s.slice(i + 1))]; });
const CHART_NS = 8, CHART_ROWS = 40;
// średnik w nawiasie lub w cudzysłowie należy do formuły, np. if(a; b; c), więc serie dzieli tylko średnik poza nimi
function chartVals(s) {
  const out = ['']; let d = 0, q = '';
  for (const ch of s) {
    if (q) { if (ch === q) q = ''; } else if (ch === '"' || ch === '\'') q = ch; else if (ch === '(') d++; else if (ch === ')') d--;
    if (ch === ';' && !q && d <= 0) out.push(''); else out[out.length - 1] += ch;
  }
  while (out.length > 1 && !out[out.length - 1].trim()) out.pop();
  return out.slice(0, CHART_NS).map(x => x.trim() || '0');
}
const CHART_TYPES = [['bar', 'Słupkowy'], ['barh', 'Słupkowy poziomy'], ['stack', 'Skumulowany'], ['stackh', 'Skumulowany poziomy'], ['line', 'Liniowy'], ['pie', 'Kołowy'], ['donut', 'Pierścieniowy']];
const chartRound = e => e.chartType === 'pie' || e.chartType === 'donut';
const chartNs = (e, lines) => chartRound(e) ? 1 : Math.max(1, ...lines.map(r => r.length - 1));
const chartSer = e => String(e.chartSeries || '').split(';').map(s => s.trim());

/* odcienie jednego koloru: na przemian jaśniejsze i ciemniejsze oraz lekko przesunięte w barwie, żeby sąsiednie słupki się różniły; pierwszy to sam akcent */
function chartShades(accent) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(toHex(accent).slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = !d ? 0 : mx === r ? ((g - b) / d + 6) % 6 * 60 : mx === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
  const hex = (H, L) => { const a = Math.min(s, .72) * Math.min(L, 1 - L);   /* bez jaskrawych barw obok spokojnego akcentu */ return '#' + [0, 8, 4].map(n => { const k = (n + H / 30) % 12; return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join(''); };
  const way = l > .6 ? -1 : 1;   // jasny akcent (ciemne motywy) ma ciemniejsze odcienie, ciemny – jaśniejsze
  const grey = d < .12, steps = grey ? [0, .34, .17, .42, .08, .26, .38, .12].map(x => [0, x]) : [[0, 0], [0, .2], [24, .05], [-24, .16], [24, .27], [-24, .02], [44, .13], [-44, .22]];
  return steps.map(([dh, dl], i) => i ? hex((h + dh + 360) % 360, Math.max(way < 0 ? .42 : .2, Math.min(.85, l + way * dl))) : toHex(accent));
}
const CHART_SER = 12;   // tyle pierwszych pozycji może mieć własny kolor (cechy serC1…serC12, wiązane z kolorami projektu jak każda inna)
const chartPal = e => ['theme', 'accent'].includes(e.palette) ? e.palette : 'mix';
// kolory pozycji: własny albo z palety; puste miejsce = kolor liczy sam wykres
function chartCols(e, n) {
  const sh = chartPal(e) === 'theme' ? chartShades(e.accent) : null, out = [];
  for (let i = 0; i < n; i++) out.push((i < CHART_SER && clrHex(e['serC' + (i + 1)])) || (sh ? sh[i % sh.length] : ''));
  return out.some(Boolean) ? out : [];
}
function chartColFields(e, F) {
  const all = chartLines(e.data), ns = chartNs(e, all); if (!all.length) return '';
  if (e.chartType === 'line' && ns < 2) return '<p class="text-[10px] leading-snug text-ink-500">Wykres liniowy z jedną serią ma kolor akcentu.</p>';
  const names = chartSer(e), L = ns > 1 ? Array.from({ length:ns }, (_, i) => [names[i]]) : all.slice(0, CHART_SER);   // przy kilku seriach kolor należy do serii
  const MIX = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'], cols = chartCols(e, L.length), pal = chartPal(e);
  return `<details class="space-y-1.5" ${ui.chartCols ? 'open' : ''} data-chart-cols><summary class="cursor-pointer text-[11px] text-ink-300">${ns > 1 ? 'Własne kolory serii' : 'Własne kolory pozycji'}</summary>${L.map(([l], i) => {
    const p = 'serC' + (i + 1), own = !!clrHex(e[p]);
    return F.color(`<span data-no-i18n>${esc(l || String(i + 1))}</span>`, p, cols[i] || (pal === 'accent' ? toHex(e.accent) : MIX[i % MIX.length]), { before: own ? `<button type="button" class="ib ib-sm" data-act="chartcol:${p}" title="Wróć do koloru z palety">${ic('x', 'w-3.5 h-3.5')}</button>` : '' });
  }).join('')}</details>`;
}
document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-chart-cols]')) ui.chartCols = e.target.open; }, true);   // lista zostaje rozwinięta po odświeżeniu inspektora

PB.register('chart', {
  name:'Wykres', pl:'Wykres (słupkowy, liniowy, kołowy)',   // jedna lub kilka serii group:'Dane i obliczenia',
  caps:{ text:1, frame:1, accent:1, editable:false, linkable:1 },
  defaults: { w:320, h:220, chartType:'bar', data:'Sty: 120\nLut: 180\nMar: 90\nKwi: 210\nMaj: 150', grid:true, legend:true, palette:'mix', fontSize:12, bgColor:'#ffffff', borderWidth:1, radius:10, accent:'#2563eb' },
  render(el, c) { const { attrs, common, T, frame, ac } = c;
    const ct = CHART_TYPES.some(t => t[0] === el.chartType) ? el.chartType : 'bar', lines = chartLines(el.data), pal = chartPal(el) === 'accent' ? 'accent' : 'mix', ns = chartNs(el, lines), cols = chartCols(el, ns > 1 ? ns : lines.length), ser = ns > 1 ? chartSer(el).slice(0, ns) : [];
    const svg = pbChartSvg(ct, pbChartItems(PBFX, lines, id => fxModelVal(id)), { w: el.w, h: el.h, grid: el.grid !== false, leg: el.legend !== false, pal, ac, cols, ser });
    return `<div${attrs} data-pbchart data-ct="${ct}" data-w="${el.w}" data-h="${el.h}" data-grid="${el.grid !== false ? 1 : 0}" data-leg="${el.legend !== false ? 1 : 0}" data-pal="${pal}" data-ac="${esc(ac)}"${cols.length ? ` data-cols="${esc(JSON.stringify(cols))}"` : ''}${ser.some(Boolean) ? ` data-ser="${esc(JSON.stringify(ser))}"` : ''} data-lines="${esc(JSON.stringify(lines))}" style="${common}${frame}${T}overflow:hidden;padding:4px;">${svg}</div>`;
  },
  inspector: (e, F) => F.select('Typ wykresu', 'chartType', e.chartType, CHART_TYPES) +
    F.area('Dane (linie „Etykieta: wartość”)', 'data', e.data, { rows:6, ph:'Styczeń: 120\nLuty: {input_1} * 2' }) +
    '<p class="text-[10px] leading-snug text-ink-500">Kilka serii: oddziel wartości średnikiem, np. „Sty: 120; 80”.</p>' +
    `<button class="btn w-full justify-center" data-act="chartcsv" title="Pierwsza kolumna pliku to etykiety, a kolumny z liczbami to serie">${ic('upload')} Wczytaj CSV</button>` +
    (chartRound(e) ? '' : F.text('Nazwy serii (oddziel średnikiem)', 'chartSeries', e.chartSeries || '', { ph:'Przychód; Koszty' })) + fxChips(e, 'data') +
    F.check('Siatka (słupki i linie)', 'grid', e.grid !== false) + F.check('Legenda (kołowe i kilka serii)', 'legend', e.legend !== false) +
    F.select('Kolory', 'palette', e.palette, [['mix', 'Paleta wielokolorowa'], ['theme', 'Odcienie motywu (od koloru akcentu)'], ['accent', 'Tylko kolor akcentu']]) + chartColFields(e, F) +
    '<p class="text-[10px] leading-snug text-ink-500">Wartość może być liczbą, formułą lub {id} elementu. Wykres przelicza się w Podglądzie i w wyeksportowanym HTML. Wykresy kołowe pokazują tylko pierwszą serię, a wartości ujemne traktują jak 0.</p>',
  acts:['chartcol', 'chartcsv'],
  onAction(els, k, p) { if (k === 'chartcsv') { csvPick(els[0].id, csvToChart); return false; } els.forEach(x => { delete x[p]; }); return true; }
});

PB.register('kpi', {
  name:'KPI', pl:'Karta KPI (wartość i trend)', group:'Dane i obliczenia',
  caps:{ text:1, frame:1, accent:1, editable:true, linkable:1 },
  defaults: { w:200, h:100, label:'Przychód', kpiValue:'1280', trend:'12.5', trendSuffix:'%', precision:'', prefix:'', suffix:' zł', group:true, fontSize:13, bgColor:'#ffffff', borderWidth:1, radius:10, accent:'#2563eb' },
  render(el, c) { const { attrs, common, T, frame, ac, lab } = c;
    const o = { v: el.kpiValue, t: el.trend, prec: el.precision, pre: el.prefix, suf: el.suffix, grp: el.group !== false, tsuf: el.trendSuffix }, r = pbKpiCalc(PBFX, o, id => fxModelVal(id));
    const trend = r.tt ? `<div data-k="t" style="align-self:flex-start;font-size:.85em;font-weight:700;padding:1px 8px;border-radius:999px;color:${r.up ? '#15803d' : '#b91c1c'};background:${r.up ? 'rgba(22,163,74,.12)' : 'rgba(220,38,38,.12)'};">${esc(r.tt)}</div>` : '';
    const da = (k, v) => ` data-${k}="${esc(v ?? '')}"`;
    return `<div${attrs} data-pbkpi data-pbv="${isFinite(r.v) ? r.v : ''}"${da('v', el.kpiValue)}${da('t', el.trend)}${da('prec', el.precision)}${da('pre', el.prefix)}${da('suf', el.suffix)}${da('tsuf', el.trendSuffix)}${da('grp', el.group !== false ? 1 : 0)} style="${common}${frame}${T}${/position:/.test(common) ? '' : 'position:relative;'}overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:8px 14px 8px 18px;"><div style="position:absolute;left:0;top:0;bottom:0;width:5px;background:${ac};"></div><div style="opacity:.65;font-size:.92em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${lab}</div><div data-k="v" style="font-size:2em;font-weight:700;line-height:1.1;white-space:nowrap;">${esc(r.vt)}</div>${trend}</div>`;
  },
  inspector: (e, F) => F.text('Tytuł', 'label', e.label) + F.text('Wartość (liczba, formuła lub {id})', 'kpiValue', e.kpiValue, { ph:'{total} * 2' }) + fxChips(e, 'kpiValue') +
    F.text('Trend (liczba lub formuła; puste = bez trendu)', 'trend', e.trend) +
    `<div class="grid grid-cols-2 gap-2">${F.text('Jednostka trendu', 'trendSuffix', e.trendSuffix)}${F.num('Miejsca po przecinku', 'precision', e.precision, { min:0, max:12 })}${F.text('Prefiks', 'prefix', e.prefix)}${F.text('Sufiks', 'suffix', e.suffix)}</div>` +
    F.check('Separator tysięcy', 'group', e.group !== false)
});
