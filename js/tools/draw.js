'use strict';
/* =====================================================================
   RYSOWANIE ADNOTACJI, wiaderko (fillAt), zakraplacz (pickScreenColor), szybkie style
   ===================================================================== */
function setDrawColor(c) {
  ui.draw.color = toHex(c); ui.draw.grad = null; syncToolbar(); renderInspector();
  toast('Kolor ' + ui.draw.color.toUpperCase());
  const back = ui.prevTool && ui.prevTool !== 'pick' ? ui.prevTool : 'select'; ui.prevTool = null; setTool(back);
}
async function pickScreenColor() {
  if (!window.EyeDropper) { toast('Kliknij element na płótnie, aby pobrać jego kolor'); return; }
  try { const r = await new window.EyeDropper().open(); setDrawColor(r.sRGBHex); }
  catch { const back = ui.prevTool && ui.prevTool !== 'pick' ? ui.prevTool : 'select'; ui.prevTool = null; if (ui.tool === 'pick') setTool(back); }
}
// pobranie koloru z elementu (gdy brak EyeDropper API)
function pickFromBoard(e) {
  const n = pointAt(e), el = n && byId(n.dataset.id);
  let c = panel.bgColor === 'transparent' ? '#ffffff' : panel.bgColor;
  if (el) {
    const solid = v => v && v !== 'transparent' && v !== 'rgba(0,0,0,0)';
    c = isLine(el) || el.type === 'pen' ? el.stroke : solid(el.bgColor) ? el.bgColor : el.stroke && el.strokeWidth > 0 ? el.stroke : el.textColor;
  }
  setDrawColor(c);
}
function fillAt(e) {
  const n = pointAt(e), el = n && byId(n.dataset.id), c = ui.draw.color;
  if (el && !isLock(el)) {
    if (isLine(el) || el.type === 'pen') { el.stroke = c; if (el.sgOn) el.sgOn = false; dg(el); }
    else if (el.type === 'blur') return toast('Rozmycia nie można wypełnić');
    else { el.bgColor = dcg(); if (['callout', 'step'].includes(el.type)) { el.stroke = c; el.textColor = contrast(c); } if (el.type === 'shape' && el.strokeWidth === 0) el.stroke = c; }
    commit(); setSel([]); toast('Wypełniono: ' + TYPES[el.type].name);
  } else { panel.bgColor = dcg(); commit(); refresh(); toast('Zmieniono kolor tła panelu'); }
}

function qsColor(c, final) {
  ui.draw.color = c; ui.draw.grad = null;
  const els = selected().filter(e => ANN.includes(e.type) && e.type !== 'blur');
  els.forEach(e => applyMainColor(e, c));
  if (final) { if (els.length) commit(); refresh(); } else renderBoard();
}
function qsWidth(v) {
  ui.draw.width = v;
  const els = selected().filter(e => ['arrow', 'line', 'dim', 'dimang', 'dimrad', 'pen', 'shape', 'callout'].includes(e.type));
  els.forEach(e => setStrokeWidth(e, v));
  if (els.length) commit();
  refresh();
}
document.addEventListener('input', e => { if (e.target.matches('[data-qs]')) qsColor(e.target.value, false); });
document.addEventListener('change', e => {
  if (e.target.matches('[data-qs]')) qsColor(e.target.value, true);
  else if (e.target.matches('[data-qsw]')) qsWidth(+e.target.value);
});

/* --- rysowanie myszą --- */
function startDraw(e) {
  e.preventDefault();
  if (ui.tool === 'poly' || ui.tool === 'spline') { polyClick(e); return; }
  const p = toPanel(e);
  let a0 = null;
  if (SNAP_TOOLS.includes(ui.tool) && !e.altKey) { const s = snapPt(ui.tool, p.x, p.y); [p.x, p.y] = s.p; a0 = s.a; }   // początek przyciąga się do punktów elementów (Alt = bez); kotwica = ruch elementu przesuwa i to
  drag = { mode:'draw', tool:ui.tool, sx:e.clientX, sy:e.clientY, ox:p.x, oy:p.y, el:null, pts:[[p.x, p.y]], moved:false, a0, a1:null };
}
function fitPen(el, pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.floor(Math.min(...xs)), y0 = Math.floor(Math.min(...ys));
  const w = Math.max(1, Math.ceil(Math.max(...xs)) - x0), h = Math.max(1, Math.ceil(Math.max(...ys)) - y0);
  el.x = x0; el.y = y0; el.w = w; el.h = h;
  el.pts = pts.map(([x, y]) => [+((x - x0) / w).toFixed(4), +((y - y0) / h).toFixed(4)]);
}
/* --- edycja pojedynczych punktów linii łamanej i splajnu (pióro z el.poly) ---
   Punkty liczymy w układzie planszy „bez obrotu elementu” (U); po zmianie fitPen przelicza ramkę, a penSet koryguje położenie,
   żeby przy obróconym elemencie pozostałe punkty nie przeskakiwały (obrót jest wokół środka ramki, który się przy tym przesuwa). */
const isPoly = el => !!el && el.type === 'pen' && !!el.poly;
const penClosed = el => !!el.splClosed && (el.pts || []).length > 2;
const penAbs = el => (el.pts || []).map(([a, b]) => [el.x + a * el.w, el.y + b * el.h]);
function penSet(el, U, c0) {
  const T = (el.tn || []).map(q => q && [q[0] * el.w, q[1] * el.h]), TI = (el.ti || []).map(q => q && [q[0] * el.w, q[1] * el.h]);   // ręczne styczne zostają takie same w px mimo zmiany ramki
  fitPen(el, U);
  if (el.tn) el.tn = T.map(q => q && [+(q[0] / el.w).toFixed(4), +(q[1] / el.h).toFixed(4)]);
  if (el.ti) el.ti = TI.map(q => q && [+(q[0] / el.w).toFixed(4), +(q[1] / el.h).toFixed(4)]);
  if (el.rot) {
    const t = el.rot * Math.PI / 180, cs = Math.cos(t), sn = Math.sin(t), dx = c0[0] - (el.x + el.w / 2), dy = c0[1] - (el.y + el.h / 2);
    el.x += Math.round(dx - (dx * cs - dy * sn)); el.y += Math.round(dy - (dx * sn + dy * cs));
  }
}
// środki odcinków (na krzywej dla splajnu) w pikselach względem ramki elementu: [indeks odcinka, x, y]
function penMids(el) {
  const P = (el.pts || []).map(([a, b]) => [a * el.w, b * el.h]), closed = penClosed(el);
  if (P.length < 2) return [];
  if (el.spline) return splineSegs(P, closed, fxNum(el.splT, 0, 200, 100) / 100, splineTn(el, el.w, el.h)).map(([p1, c1, c2, p2], i) => [i, (p1[0] + 3 * c1[0] + 3 * c2[0] + p2[0]) / 8, (p1[1] + 3 * c1[1] + 3 * c2[1] + p2[1]) / 8]);
  return P.slice(0, closed ? P.length : P.length - 1).map((p, i) => { const q = P[(i + 1) % P.length]; return [i, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
}
// uchwyty punktów (kółka) i środków odcinków (małe kropki – przeciągnięcie dodaje nowy punkt)
function penHandles(el) {
  const at = (x, y) => `style="left:calc(${+x.toFixed(1)}px + var(--o));top:calc(${+y.toFixed(1)}px + var(--o))"`;
  return penMids(el).map(([i, x, y]) => `<i class="hdl pt mid" data-h="m${i}" title="Przeciągnij, aby dodać punkt" ${at(x, y)}></i>`).join('') +
    (el.pts || []).map(([a, b], i) => `<i class="hdl pt vtx" data-h="v${i}" title="Przeciągnij punkt; dwuklik usuwa go" ${at(a * el.w, b * el.h)}></i>`).join('') + tanHandles(el);
}
// uchwyty styczne (fioletowe kwadraty) wybranego punktu splajnu: wyjściowy i lustrzany wejściowy; przeciągnięcie wygina krzywą przy tym punkcie
function tanHandles(el) {
  const pv = ui.pv, n = (el.pts || []).length;
  if (!el.spline || !pv || pv.id !== el.id || pv.i >= n) return '';
  if ((el.tm || [])[pv.i] === 'c') return '';   // punkt ostry nie ma stycznych do przeciągania
  const P = el.pts.map(([a, b]) => [a * el.w, b * el.h]), k = fxNum(el.splT, 0, 200, 100) / 100, T = splineTn(el, el.w, el.h), t = splineTan(P, penClosed(el), k, pv.i, T), ti = splineIn(P, penClosed(el), k, pv.i, T), [x, y] = P[pv.i];
  const at = (a, b) => `style="left:calc(${+a.toFixed(1)}px + var(--o));top:calc(${+b.toFixed(1)}px + var(--o))"`;
  return `<svg class="tgl" width="1" height="1"><path d="M${x - ti[0]} ${y - ti[1]}L${x + t[0]} ${y + t[1]}"/></svg>` +
    `<i class="hdl tg" data-h="t${pv.i}o" title="Przeciągnij, aby wygiąć krzywą; dwuklik przywraca automatyczną krzywiznę" ${at(x + t[0], y + t[1])}></i>` +
    `<i class="hdl tg" data-h="t${pv.i}i" title="Przeciągnij, aby wygiąć krzywą; dwuklik przywraca automatyczną krzywiznę" ${at(x - ti[0], y - ti[1])}></i>`;
}
// wybór punktu, którego styczne są widoczne (bez przebudowy uchwytu pod kursorem – dwuklik usuwania punktu musi dalej działać)
function showTan(el, i) {
  ui.pv = el.spline ? { id:el.id, i } : null;
  const n = board.querySelector(`.el[data-id="${el.id}"]`); if (!n) return;
  n.querySelectorAll('.tg, .tgl').forEach(x => x.remove());
  const h = tanHandles(el); if (h) n.insertAdjacentHTML('beforeend', h);
  renderInspector();
}
function dragTan(e, el, dx, dy) {
  const g = drag.tg, t = (el.rot || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), ux = dx * c + dy * s, uy = -dx * s + dy * c, k = g.side === 'o' ? 1 : -1;
  const T = [Math.round((g.T0[0] + k * ux) * 10) / 10, Math.round((g.T0[1] + k * uy) * 10) / 10];
  // tryb niezależny: uchwyt wejściowy ma własną styczną (ti); w gładkim obie strony są lustrzane i wspólne (tn)
  const own = g.side === 'i' && (el.tm || [])[g.i] === 'f', key = own ? 'ti' : 'tn';
  el[key] = el[key] || []; while (el[key].length < el.pts.length) el[key].push(null);
  el[key][g.i] = [+(T[0] / el.w).toFixed(4), +(T[1] / el.h).toFixed(4)];
  refreshEl(el);
}
// uproszczenie odręcznego rysunku (Ramer–Douglas–Peucker): zostają punkty, bez których kształt odbiegałby o więcej niż eps px
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy);
  let dm = 0, im = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = L ? Math.abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / L : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]);
    if (d > dm) { dm = d; im = i; }
  }
  if (dm <= eps) return [a, b];
  return rdp(pts.slice(0, im + 1), eps).slice(0, -1).concat(rdp(pts.slice(im), eps));
}
function simplifyPen(el) {   // bazgroły → splajn; zwraca false, gdy nie ma czego upraszczać
  const U = penAbs(el); if (U.length < 3) return false;
  const c0 = [el.x + el.w / 2, el.y + el.h / 2], S = rdp(U, Math.max(2, Math.max(el.w, el.h) * .03));
  el.poly = true; el.spline = true; delete el.tn; delete el.ti; delete el.tm;
  penSet(el, S, c0);
  return true;
}
function insertVertex(el, i) {   // nowy punkt na środku odcinka i → zwraca jego indeks
  const m = penMids(el).find(x => x[0] === i); if (!m) return i;
  const c0 = [el.x + el.w / 2, el.y + el.h / 2], U = penAbs(el);
  U.splice(i + 1, 0, [el.x + m[1], el.y + m[2]]); ['tn', 'ti', 'tm'].forEach(k => { if (el[k]) el[k].splice(i + 1, 0, null); }); ui.pv = null;
  penSet(el, U, c0); commit(); refreshEl(el);
  return i + 1;
}
function removeVertex(el, i) {
  const min = penClosed(el) ? 3 : 2;
  if (!isPoly(el) || (el.pts || []).length <= min) return toast(penClosed(el) ? 'Zamknięty kształt musi mieć co najmniej 3 punkty' : 'Linia musi mieć co najmniej 2 punkty');
  const c0 = [el.x + el.w / 2, el.y + el.h / 2], U = penAbs(el); U.splice(i, 1); ['tn', 'ti', 'tm'].forEach(k => { if (el[k]) el[k].splice(i, 1); }); ui.pv = null;
  penSet(el, U, c0); commit(); refresh();
}
// punkt p (układ elementu bez obrotu, środek c0, cos/sin obrotu) → po przyciągnięciu w układzie ekranu z powrotem do układu elementu; null, gdy nic w pobliżu
function snapRot(p, c0, c, s, el) {
  const X = p[0] - c0[0], Y = p[1] - c0[1], sx = c0[0] + X * c - Y * s, sy = c0[1] + X * s + Y * c;
  if (!dimNearPoint(sx, sy, el)) return null;
  const q = snapPt('poly', sx, sy, el).p, a = q[0] - c0[0], b = q[1] - c0[1];
  return [c0[0] + a * c + b * s, c0[1] - a * s + b * c];
}
function dragVertex(e, el, dx, dy) {
  const v = drag.v, t = (el.rot || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  let p = [v.U[v.i][0] + dx * c + dy * s, v.U[v.i][1] - dx * s + dy * c];   // przesunięcie na ekranie → układ elementu bez obrotu
  const nb = v.U[v.i > 0 ? v.i - 1 : v.i + 1];
  if (e.shiftKey && nb) p = snap45(p[0], p[1], nb[0], nb[1]);   // Shift = kąt co 45° względem sąsiedniego punktu
  else if (!e.altKey && snapRot(p, v.c0, c, s, el)) p = snapRot(p, v.c0, c, s, el);   // przyciąganie do punktów innych elementów (przez układ ekranu, więc działa też po obrocie)
  else if (ui.grid && !e.altKey) p = p.map(a => Math.round(a / GRID) * GRID);
  p = p.map(a => Math.round(a));
  penSet(el, v.U.map((q, k) => k === v.i ? p : q), v.c0);
  applyPos(el); refreshEl(el);
}
function snap45(px, py, ax, ay) {
  const a = Math.round(Math.atan2(py - ay, px - ax) / (Math.PI / 4)) * Math.PI / 4, L = Math.hypot(px - ax, py - ay);
  return [ax + L * Math.cos(a), ay + L * Math.sin(a)];
}
function drawMove(e) {
  const p = toPanel(e), t = TOOLS[drag.tool], ox = drag.ox, oy = drag.oy;
  let px = p.x, py = p.y, el = drag.el, fresh = false;
  if (!el) { el = drag.el = PB.i18n.el(mk(t.type, t.make())); elements.push(el); fresh = true; }
  if (isLine(el)) {
    drag.a1 = null;
    if (e.shiftKey) [px, py] = snap45(px, py, ox, oy);
    else if (SNAP_TOOLS.includes(drag.tool) && !e.altKey) {   // przyciąganie do punktów elementów (kotwica), wymiary także do osi oraz do poziomu / pionu
      const s = snapPt(drag.tool, px, py, el); [px, py] = s.p; drag.a1 = s.a;
      if (!s.a && DIM_TOOLS.includes(drag.tool)) { if (Math.abs(py - oy) < 5 / ui.zoom) py = oy; else if (Math.abs(px - ox) < 5 / ui.zoom) px = ox; }
    }
    setLineEnds(el, ox, oy, px, py);
  } else if (el.type === 'pen') {
    const last = drag.pts[drag.pts.length - 1];
    if (Math.hypot(px - last[0], py - last[1]) > 1.5 / ui.zoom) drag.pts.push([px, py]);
    fitPen(el, drag.pts);
  } else {
    drag.a1 = null;
    if (e.shiftKey) { const s = Math.max(Math.abs(px - ox), Math.abs(py - oy)); px = ox + (px < ox ? -s : s); py = oy + (py < oy ? -s : s); }
    else if (SNAP_TOOLS.includes(drag.tool) && !e.altKey) [px, py] = snapPt(drag.tool, px, py, el).p;   // narożnik figury przyciąga się do punktów innych elementów
    el.x = Math.round(Math.min(ox, px)); el.y = Math.round(Math.min(oy, py));
    el.w = Math.max(1, Math.round(Math.abs(px - ox))); el.h = Math.max(1, Math.round(Math.abs(py - oy)));
    if (el.type === 'callout') { el.tx = Math.round(el.w * .3); el.ty = el.h + Math.max(22, Math.round(el.h * .5)); }
  }
  if (fresh) renderBoard(); else refreshEl(el);
}
function finishDraw(d) {
  let el = d.el;
  const bad = el && (isLine(el) ? Math.hypot(el.w - 2 * lp(el), el.h - 2 * lp(el)) < 6
    : el.type === 'pen' ? el.pts.length < 2 : (el.w < 6 || el.h < 6));
  if (bad) { elements.splice(elements.indexOf(el), 1); el = null; }
  if (!el) {
    if (d.tool === 'pen') { renderBoard(); return; }
    el = addEl(d.tool, d.ox, d.oy);          // zwykłe kliknięcie = domyślny kształt
  } else { afterDrawDim(d, el); commit(); setSel([el.id]); }
  if (!ui.sticky) ui.tool = 'select';
  refresh();
  if (['annText', 'callout'].includes(d.tool) && el.type !== 'html') setTimeout(() => { if (byId(el.id)) editEl(el); }, 0);
}
// żółte uchwyty parametrów kształtu: rad – zaokrąglenie narożników, sri – głębokość gwiazdy (przesunięcie liczone w układzie obróconego elementu)
function dragParam(o, d, dx, dy) {
  const el = o.el, t = -(o.rot || 0) * Math.PI / 180, ux = dx * Math.cos(t) - dy * Math.sin(t), uy = dx * Math.sin(t) + dy * Math.cos(t);
  if (d === 'rad') {
    const M = Math.floor(el.type === 'shape' ? shapeMaxStroke(el) : Math.min(el.w, el.h) / 2);
    el.radius = Math.min(Math.max(0, Math.round((+o.rad || 0) + ux)), M);
  } else if (d === 'sri') {
    const S = starOf(el), a = Math.PI / S.n - Math.PI / 2, k = o.sri / 100;
    const px = el.w / 2 + el.w / 2 * k * Math.cos(a) + ux, py = el.h / 2 + el.h / 2 * k * Math.sin(a) + uy;
    el.starRi = Math.min(95, Math.max(10, Math.round(Math.hypot((px - el.w / 2) / (el.w / 2), (py - el.h / 2) / (el.h / 2)) * 100)));
  }
  refreshEl(el);
}
function dragPoint(e, o, d, dx, dy) {
  const el = o.el;
  if (d === 'bend') {
    let bx = Math.round((o.ox || 0) + dx), by = Math.round((o.oy || 0) + dy);
    if (Math.abs(bx) + Math.abs(by) < 6) { bx = 0; by = 0; }   // blisko środka = prosta
    el.ox = bx; el.oy = by; refreshEl(el); return;
  }
  if (d === 'tail') { el.tx = Math.round(o.tx + dx); el.ty = Math.round(o.ty + dy); refreshEl(el); return; }
  if (d === 'p3') {   // trzeci punkt kąta
    const s = snapPt('dimang', el.x + o.q3[0] + dx, el.y + o.q3[1] + dy, el);
    if (e.altKey) setP3(el, [el.x + o.q3[0] + dx, el.y + o.q3[1] + dy], null); else setP3(el, s.p, s.a);
    refreshEl(el); return;
  }
  const [x1, y1, x2, y2] = o.ends, mv = d === 'p1';
  let px = (mv ? x1 : x2) + dx, py = (mv ? y1 : y2) + dy, an = null;
  if (e.shiftKey) [px, py] = snap45(px, py, mv ? x2 : x1, mv ? y2 : y1);
  else if (!e.altKey) { const s = snapPt(el.type, px, py, el); [px, py] = s.p; an = s.a; }   // koniec przyciąga się do punktów elementów i się do nich kotwiczy
  if (mv) { setLineEnds(el, px, py, x2, y2); delete el.fromId; } else { setLineEnds(el, x1, y1, px, py); delete el.toId; }   // przeciągnięty koniec odpina się
  setAnchor(el, mv ? 0 : 1, an);
  refreshEl(el);
}


/* --- linia łamana i splajn: kolejne kliknięcia dodają wierzchołki, podwójne kliknięcie / Enter kończy, Esc = zostaje to, co narysowano --- */
function polyUpdate(cur) {
  const P = ui.poly; if (!P) return;
  fitPen(P.el, cur ? [...P.pts, cur] : P.pts);
  if (P.fresh) { P.fresh = false; renderBoard(); } else refreshEl(P.el);
}
function polyClick(e) {
  e.preventDefault();
  let p = toPanel(e), pt = [p.x, p.y];
  const P = ui.poly;
  if (P && e.shiftKey) pt = snap45(pt[0], pt[1], ...P.pts[P.pts.length - 1]);
  else if (!e.altKey) pt = snapPt('poly', pt[0], pt[1], P && P.el).p;   // punkt przyciąga się do narożników i końców innych elementów (Alt = bez)
  if (!P) {
    const t = TOOLS[ui.tool], el = PB.i18n.el(mk(t.type, t.make()));   // linia łamana albo splajn – ten sam sposób rysowania
    elements.push(el); ui.poly = { el, pts:[pt], fresh:true, tool:ui.tool }; polyUpdate(pt);
    toast('Klikaj kolejne punkty; podwójne kliknięcie lub Enter kończy');
    return;
  }
  const last = P.pts[P.pts.length - 1];
  if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 2 / ui.zoom) P.pts.push(pt);
  if (e.detail >= 2) polyFinish(); else polyUpdate(pt);
}
function polyFinish() {
  const P = ui.poly; if (!P) return; ui.poly = null;
  const at = elements.indexOf(P.el); if (at < 0) return;   // panel zmienił się w trakcie rysowania
  if (P.pts.length < 2) { elements.splice(at, 1); renderBoard(); return; }
  fitPen(P.el, P.pts); commit();
  if (!ui.sticky) ui.tool = 'select';
  setSel([P.el.id]); refresh();
}
document.addEventListener('pointermove', e => {
  if (!ui.poly) return;
  const p = toPanel(e), last = ui.poly.pts[ui.poly.pts.length - 1];
  polyUpdate(e.shiftKey ? snap45(p.x, p.y, ...last) : e.altKey ? [p.x, p.y] : snapPt('poly', p.x, p.y, ui.poly.el).p);
});
document.addEventListener('keydown', e => { if (ui.poly && e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); polyFinish(); } }, true);
