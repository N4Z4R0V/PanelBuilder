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
  var col = function (i) { return mix ? MIX[i % MIX.length] : ac; };
  var op = function (i) { return round && !mix && n > 1 ? (1 - .6 * i / (n - 1)).toFixed(2) : '1'; };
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
  var L = 38, Rr = 10, T = 14, B = 24, pw = W - L - Rr, ph = H - T - B;
  var mx = Math.max.apply(null, v); if (!(mx > 0)) mx = 1;
  var p = Math.pow(10, Math.floor(Math.log(mx) / Math.LN10)), f = mx / p, nm = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  for (i = 0; i <= 4; i++) {
    var gy = T + ph - ph * i / 4;
    if (o.grid || i === 0) s += '<line x1="' + L + '" x2="' + (W - Rr) + '" y1="' + gy.toFixed(1) + '" y2="' + gy.toFixed(1) + '" stroke="currentColor" opacity="' + (i === 0 ? .35 : .13) + '"/>';
    s += '<text x="' + (L - 5) + '" y="' + (gy + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" fill="currentColor" opacity=".65">' + nf(nm * i / 4) + '</text>';
  }
  var band = pw / n, mc2 = Math.max(3, Math.floor(band / 6)), xs = [], ys = [];
  for (i = 0; i < n; i++) { xs.push(L + band * i + band / 2); ys.push(T + ph - v[i] / nm * ph); }
  if (type === 'line') {
    var pts = xs.map(function (x, k) { return x.toFixed(1) + ',' + ys[k].toFixed(1); }).join(' ');
    s += '<polygon points="' + xs[0].toFixed(1) + ',' + (T + ph) + ' ' + pts + ' ' + xs[n - 1].toFixed(1) + ',' + (T + ph) + '" fill="' + ac + '" fill-opacity=".12"/><polyline points="' + pts + '" fill="none" stroke="' + ac + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
    for (i = 0; i < n; i++) s += '<circle cx="' + xs[i].toFixed(1) + '" cy="' + ys[i].toFixed(1) + '" r="3.5" fill="#fff" stroke="' + ac + '" stroke-width="2"/>';
  } else {
    var bw = Math.min(band * .62, 64);
    for (i = 0; i < n; i++) s += '<rect x="' + (xs[i] - bw / 2).toFixed(1) + '" y="' + ys[i].toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0, T + ph - ys[i]).toFixed(1) + '" rx="3" fill="' + col(i) + '"/>';
  }
  for (i = 0; i < n; i++) {
    if (band >= 28) s += '<text x="' + xs[i].toFixed(1) + '" y="' + (ys[i] - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="600" fill="currentColor">' + nf(items[i].v) + '</text>';
    s += '<text x="' + xs[i].toFixed(1) + '" y="' + (H - B + 14) + '" text-anchor="middle" font-size="10" fill="currentColor" opacity=".8">' + e(items[i].l.length > mc2 ? items[i].l.slice(0, mc2 - 1) + '…' : items[i].l) + '</text>';
  }
  return s + '</svg>';
}
/* lines: [[etykieta, wyrażenie], …] → [{l, v}] (błąd / dzielenie przez zero = 0) */
function pbChartItems(L, lines, val) {
  return lines.map(function (r) { var v = L.eval(r[1], { v: val }); return { l: String(r[0]), v: isFinite(v) ? v : 0 }; });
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
    var lines; try { lines = JSON.parse(g(n, 'lines') || '[]'); } catch (e) { lines = []; }
    n.innerHTML = pbChartSvg(g(n, 'ct'), pbChartItems(L, lines, val), { w: +g(n, 'w'), h: +g(n, 'h'), grid: g(n, 'grid') === '1', leg: g(n, 'leg') === '1', pal: g(n, 'pal'), ac: g(n, 'ac') });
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

/* dane wykresu: „Etykieta: wartość” w liniach → [[etykieta, wyrażenie]] */
const chartLines = txt => String(txt || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 40).map(s => { const i = s.indexOf(':'); return i < 0 ? [s, '0'] : [s.slice(0, i).trim(), s.slice(i + 1).trim() || '0']; });

PB.register('chart', {
  name:'Wykres', pl:'Wykres (słupkowy, liniowy, kołowy)', group:'Dane i obliczenia',
  caps:{ text:1, frame:1, accent:1, editable:false, linkable:1 },
  defaults: { w:320, h:220, chartType:'bar', data:'Sty: 120\nLut: 180\nMar: 90\nKwi: 210\nMaj: 150', grid:true, legend:true, palette:'mix', fontSize:12, bgColor:'#ffffff', borderWidth:1, radius:10, accent:'#2563eb' },
  render(el, c) { const { attrs, common, T, frame, ac } = c;
    const ct = ['bar', 'line', 'pie', 'donut'].includes(el.chartType) ? el.chartType : 'bar', lines = chartLines(el.data), pal = el.palette === 'accent' ? 'accent' : 'mix';
    const svg = pbChartSvg(ct, pbChartItems(PBFX, lines, id => fxModelVal(id)), { w: el.w, h: el.h, grid: el.grid !== false, leg: el.legend !== false, pal, ac });
    return `<div${attrs} data-pbchart data-ct="${ct}" data-w="${el.w}" data-h="${el.h}" data-grid="${el.grid !== false ? 1 : 0}" data-leg="${el.legend !== false ? 1 : 0}" data-pal="${pal}" data-ac="${esc(ac)}" data-lines="${esc(JSON.stringify(lines))}" style="${common}${frame}${T}overflow:hidden;padding:4px;">${svg}</div>`;
  },
  inspector: (e, F) => F.select('Typ wykresu', 'chartType', e.chartType, [['bar', 'Słupkowy'], ['line', 'Liniowy'], ['pie', 'Kołowy'], ['donut', 'Pierścieniowy']]) +
    F.area('Dane (linie „Etykieta: wartość”)', 'data', e.data, { rows:6, ph:'Styczeń: 120\nLuty: {input_1} * 2' }) + fxChips(e, 'data') +
    F.check('Siatka (słupki i linie)', 'grid', e.grid !== false) + F.check('Legenda (kołowy i pierścieniowy)', 'legend', e.legend !== false) +
    F.select('Kolory', 'palette', e.palette, [['mix', 'Paleta wielokolorowa'], ['accent', 'Tylko kolor akcentu']]) +
    '<p class="text-[10px] leading-snug text-ink-500">Wartość może być liczbą, formułą lub {id} elementu. Wykres przelicza się w Podglądzie i w wyeksportowanym HTML. Wartości ujemne są traktowane jak 0.</p>'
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
