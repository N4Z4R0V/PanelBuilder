'use strict';
/* =====================================================================
   ADNOTACJE (narzędzia rysowania w stylu Snagit): strzałka, linia, kształt, dymek, krok, pióro, „Ukryj” (blur)
   + geometria linii (lineSvg, frameFlow – animowane ramki) i inteligentne połączenia (syncLinks)
   ===================================================================== */
/* ---------- Adnotacje: geometria linii i SVG ---------- */
const lp = el => Math.max(10, Math.ceil((+el.strokeWidth || 0) * 2) + 2);   // margines ramki wokół linii
function lineEnds(el) {
  const P = lp(el);
  return [el.x + (el.fx ? el.w - P : P), el.y + (el.fy ? el.h - P : P), el.x + (el.fx ? P : el.w - P), el.y + (el.fy ? P : el.h - P)];
}
function setLineEnds(el, x1, y1, x2, y2) {
  const P = lp(el), q3 = el.q3x !== undefined ? [el.x + el.q3x, el.y + el.q3y] : null;   // trzeci punkt kąta (bezwzględny) zostaje w miejscu przy zmianie końców
  el.x = Math.round(Math.min(x1, x2) - P); el.y = Math.round(Math.min(y1, y2) - P);
  el.w = Math.round(Math.abs(x2 - x1)) + 2 * P; el.h = Math.round(Math.abs(y2 - y1)) + 2 * P;
  el.fx = x1 > x2; el.fy = y1 > y2;
  if (q3) { el.q3x = q3[0] - el.x; el.q3y = q3[1] - el.y; }
}
function setStrokeWidth(el, v) {
  const E = isLine(el) ? lineEnds(el) : null;
  el.strokeWidth = v;
  if (E) setLineEnds(el, ...E);
}
/* ---------- Kształty wielokątne: obrys zawsze wewnątrz ramki elementu ---------- */
// wielokąt kształtu dotykający krawędzi ramki w × h
function shapePoly(kind, w, h) {
  if (kind === 'triangle') return [[w / 2, 0], [w, h], [0, h]];
  if (kind === 'diamond') return [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]];
  return [[0, 0], [w, 0], [w, h], [0, h]];
}
const polyArea = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
/* wielokąt wypukły z krawędziami przesuniętymi równolegle do środka o d (ostre narożniki zostają ostre i nie wychodzą poza kształt);
   null, gdy kształt „zapada się” (d ≥ promień okręgu wpisanego) */
function insetPoly(P, d) {
  const n = P.length, s = Math.sign(polyArea(P)); if (!s) return null;
  const L = P.map((p, i) => { const q = P[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return { p:[p[0] - s * dy / l * d, p[1] + s * dx / l * d], v:[dx, dy] }; });
  const Q = L.map((b, i) => {
    const a = L[(i + n - 1) % n], cr = a.v[0] * b.v[1] - a.v[1] * b.v[0]; if (Math.abs(cr) < 1e-9) return b.p;
    const t = ((b.p[0] - a.p[0]) * b.v[1] - (b.p[1] - a.p[1]) * b.v[0]) / cr; return [a.p[0] + a.v[0] * t, a.p[1] + a.v[1] * t];
  });
  const ok = Q.every((q, i) => { const r = Q[(i + 1) % n], e = L[i].v; return (r[0] - q[0]) * e[0] + (r[1] - q[1]) * e[1] > 1e-6; });
  return ok && Math.sign(polyArea(Q)) === s ? Q : null;
}
const polyD = P => 'M' + P.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';
/* wielokąt wypukły z narożnikami zaokrąglonymi łukiem o promieniu r (jak promień narożnika w CSS / Figmie);
   r nie może przekroczyć promienia okręgu wpisanego (wtedy łuki stykają się na krawędziach) */
function roundPolyD(P, r) {
  if (!(r > .01)) return polyD(P);
  const n = P.length, f = v => v.toFixed(2), sweep = polyArea(P) > 0 ? 1 : 0; let d = '';
  P.forEach((V, i) => {
    const A = P[(i + n - 1) % n], B = P[(i + 1) % n], la = Math.hypot(A[0] - V[0], A[1] - V[1]) || 1, lb = Math.hypot(B[0] - V[0], B[1] - V[1]) || 1;
    const ua = [(A[0] - V[0]) / la, (A[1] - V[1]) / la], ub = [(B[0] - V[0]) / lb, (B[1] - V[1]) / lb];
    const th = Math.acos(clamp(ua[0] * ub[0] + ua[1] * ub[1], -1, 1)), t = Math.min(r / Math.tan(th / 2), la / 2 + .001, lb / 2 + .001), rr = t * Math.tan(th / 2);
    d += `${i ? 'L' : 'M'}${f(V[0] + ua[0] * t)} ${f(V[1] + ua[1] * t)}A${f(rr)} ${f(rr)} 0 0 ${sweep} ${f(V[0] + ub[0] * t)} ${f(V[1] + ub[1] * t)}`;
  });
  return d + 'Z';
}
/* geometria kształtu wielokątnego (prostokąt, trójkąt, romb) przy obrysie sw i zaokrągleniu r (zewnętrzny promień narożnika):
   outer – obrys zewnętrzny, inner – krawędź wewnętrzna obrysu (null = obrys wypełnia cały kształt), mid – linia środkowa obrysu (dla kresek i animacji) */
function polyShapeGeom(el, w, h, sw) {
  const P = shapePoly(el.shape, w, h), M = shapeMaxStroke({ ...el, w, h }), R = Math.min(Math.max(0, +el.radius || 0), M), s = Math.min(Math.max(0, sw), M);
  const I = s > 0 && s < M ? insetPoly(P, s) : s > 0 ? null : P;
  return { R, s, outer:roundPolyD(P, R), inner:I ? roundPolyD(I, Math.max(0, R - s)) : null, mid:polyPathAt(el, w, h, s / 2) };
}
/* obrys kształtu wielokątnego przesunięty równolegle o t od krawędzi zewnętrznej (t > 0 do środka, t < 0 na zewnątrz) – dokładna linia dla animacji;
   ostre narożniki zostają ostre, zaokrąglone mają promień zmieniony o t (jak przesunięcie ścieżki w programach graficznych) */
function polyPathAt(el, w, h, t) {
  const P = shapePoly(el.shape, w, h), M = shapeMaxStroke({ ...el, w, h }), R = Math.min(Math.max(0, +el.radius || 0), M);
  const C = t ? insetPoly(P, t) || (t > 0 ? insetPoly(P, M / 2 * .999) : null) || P : P;
  return roundPolyD(C, R > 0 ? Math.max(0, R - t) : 0);
}
// największa sensowna grubość obrysu kształtu: przy niej cały kształt jest wypełniony kolorem obrysu
function shapeMaxStroke(el) {
  const w = +el.w || 0, h = +el.h || 0;
  if (el.shape === 'triangle' || el.shape === 'diamond') {   // wielokąty opisane na okręgu: promień wpisany = 2·pole / obwód
    const P = shapePoly(el.shape, w, h), per = P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
    return per ? 2 * Math.abs(polyArea(P)) / per : 0;
  }
  return Math.min(w, h) / 2;
}
function bubblePath(w, h, r, tx, ty, tw) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  const inside = tx >= 0 && tx <= w && ty >= 0 && ty <= h;
  const dx = (tx - w / 2) / (w / 2), dy = (ty - h / 2) / (h / 2);
  const side = inside ? '' : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'b' : 't');
  const hwH = Math.max(2, Math.min(tw, (w - 2 * r) / 2)), hwV = Math.max(2, Math.min(tw, (h - 2 * r) / 2));
  const bx = clamp(tx, r + hwH, w - r - hwH), by = clamp(ty, r + hwV, h - r - hwV);
  let d = `M${r} 0`;
  if (side === 't') d += `H${bx - hwH}L${tx} ${ty}L${bx + hwH} 0`;
  d += `H${w - r}A${r} ${r} 0 0 1 ${w} ${r}`;
  if (side === 'r') d += `V${by - hwV}L${tx} ${ty}L${w} ${by + hwV}`;
  d += `V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}`;
  if (side === 'b') d += `H${bx + hwH}L${tx} ${ty}L${bx - hwH} ${h}`;
  d += `H${r}A${r} ${r} 0 0 1 0 ${h - r}`;
  if (side === 'l') d += `V${by + hwV}L${tx} ${ty}L0 ${by - hwV}`;
  d += `V${r}A${r} ${r} 0 0 1 ${r} 0Z`;
  return d;
}
/* ---------- Inteligentne połączenia: strzałka/linia zaczepiona do elementów (fromId / toId) ---------- */
const linkable = e => PB.linkable(e);
function edgePoint(el, tx, ty) {   // punkt na krawędzi elementu leżący na prostej środek → cel
  const cx = el.x + el.w / 2, cy = el.y + el.h / 2, dx = tx - cx, dy = ty - cy, hw = Math.max(1, el.w / 2), hh = Math.max(1, el.h / 2);
  const k = el.type === 'shape' && el.shape === 'ellipse' ? Math.hypot(dx / hw, dy / hh) : Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh);
  return k < 1 ? [cx, cy] : [cx + dx / k, cy + dy / k];
}
/* Kotwice punktowe (l.an): koniec linii / wymiaru (k = 0 początek, 1 koniec, 2 trzeci punkt kąta) albo narożnik figury przyklejony do punktu innego elementu
   (u, v = położenie w ramce elementu 0…1; bu, bv = punkt własnej ramki przy przyklejonej figurze). Ruch elementu przesuwa wszystko, co do niego przyczepione. */
function syncAnchors(l) {
  if (!l.an || !l.an.length) return false;
  l.an = l.an.filter(a => byId(a.id)); if (!l.an.length) { delete l.an; return false; }
  const o = [l.x, l.y, l.w, l.h, l.fx, l.fy, l.q3x, l.q3y].join();
  if (isLine(l)) {
    let [x1, y1, x2, y2] = lineEnds(l), p3 = l.q3x !== undefined ? [l.x + l.q3x, l.y + l.q3y] : null;
    l.an.forEach(a => { const t = byId(a.id), x = t.x + t.w * a.u, y = t.y + t.h * a.v; if (a.k === 0) { x1 = x; y1 = y; } else if (a.k === 1) { x2 = x; y2 = y; } else if (a.k === 2) p3 = [x, y]; });
    setLineEnds(l, x1, y1, x2, y2);
    if (p3) { l.q3x = p3[0] - l.x; l.q3y = p3[1] - l.y; }
  } else l.an.forEach(a => { const t = byId(a.id); l.x = Math.round(t.x + t.w * a.u - l.w * a.bu); l.y = Math.round(t.y + t.h * a.v - l.h * a.bv); });
  return o !== [l.x, l.y, l.w, l.h, l.fx, l.fy, l.q3x, l.q3y].join();
}
function syncLink(l) {
  const ch = syncAnchors(l);
  if (l.fromId && !byId(l.fromId)) delete l.fromId;
  if (l.toId && !byId(l.toId)) delete l.toId;
  if (!l.fromId && !l.toId) return ch;
  const a = l.fromId ? byId(l.fromId) : null, b = l.toId ? byId(l.toId) : null;
  let [x1, y1, x2, y2] = lineEnds(l);
  const A = a ? [a.x + a.w / 2, a.y + a.h / 2] : [x1, y1], B = b ? [b.x + b.w / 2, b.y + b.h / 2] : [x2, y2];
  if (a) [x1, y1] = edgePoint(a, B[0], B[1]);
  if (b) [x2, y2] = edgePoint(b, A[0], A[1]);
  const o = [l.x, l.y, l.w, l.h, l.fx, l.fy].join();
  setLineEnds(l, x1, y1, x2, y2);
  return ch || o !== [l.x, l.y, l.w, l.h, l.fx, l.fy].join();
}
// ids: zbiór przesuwanych / zmienianych elementów (brak = wszystkie połączenia)
function syncLinks(ids) {
  const S = ids ? new Set(ids) : null;
  for (let pass = 0; pass < 3; pass++) {   // kilka przebiegów: figura przyklejona do figury przyklejonej do ruszanej
    let any = false;
    elements.forEach(l => {
      const an = l.an && l.an.length;
      if (!(isLine(l) && (l.fromId || l.toId)) && !an) return;
      if (S && !S.has(l.fromId) && !S.has(l.toId) && !(an && l.an.some(a => S.has(a.id)))) return;
      if (syncLink(l) && S) { if (!isLine(l)) applyPos(l); refreshEl(l); S.add(l.id); any = true; }
    });
    if (!any) break;
  }
}
// geometria linii/strzałki: punkty końcowe w układzie elementu + punkt kontrolny krzywej Béziera (ox, oy = wychylenie środka krzywej od środka cięciwy)
function lineGeo(el) {
  const P = lp(el), w = el.w, h = el.h;
  const x1 = el.fx ? w - P : P, y1 = el.fy ? h - P : P, x2 = el.fx ? P : w - P, y2 = el.fy ? P : h - P;
  const ox = +el.ox || 0, oy = +el.oy || 0, curved = Math.abs(ox) + Math.abs(oy) > .5, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return { x1, y1, x2, y2, mx, my, ox, oy, curved, cx: mx + 2 * ox, cy: my + 2 * oy };
}
// grot na końcu linii: (tx, ty) – czubek, a – kierunek „na zewnątrz” (rad), kind – triangle / open / dot (wspólny dla strzałek, linii, linii łamanej i splajnu)
function arrowHead(tx, ty, a, kind, col, sw, size) {
  const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, L = size, W = size * .55;
  if (kind === 'triangle') return `<polygon points="${tx},${ty} ${tx - ux * L + nx * W},${ty - uy * L + ny * W} ${tx - ux * L - nx * W},${ty - uy * L - ny * W}" fill="${col}" stroke="${col}" stroke-width="1" stroke-linejoin="round"/>`;
  if (kind === 'open') return `<polyline points="${tx - ux * L + nx * W},${ty - uy * L + ny * W} ${tx},${ty} ${tx - ux * L - nx * W},${ty - uy * L - ny * W}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (kind === 'dot') return `<circle cx="${tx}" cy="${ty}" r="${size * .35}" fill="${col}"/>`;
  return '';
}
function lineSvg(el, dash, o = {}) {
  const sw = Math.max(1, +el.strokeWidth || 1);
  const { x1, y1, x2, y2, curved, cx, cy } = lineGeo(el);
  const ang = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1), size = Math.max(12, sw * 3.2);
  const route = el.route === 'elbow' || el.route === 'scurve' ? el.route : '', horiz = Math.abs(x2 - x1) >= Math.abs(y2 - y1);   // łączniki: łamany / zakrzywiony (poziomo-pionowo-poziomo albo odwrotnie)
  let a2 = curved ? Math.atan2(y2 - cy, x2 - cx) : ang, a1 = curved ? Math.atan2(y1 - cy, x1 - cx) : ang + Math.PI;   // kierunki „na zewnątrz” w obu końcach
  if (route) { a2 = horiz ? (x2 >= x1 ? 0 : Math.PI) : (y2 >= y1 ? Math.PI / 2 : -Math.PI / 2); a1 = a2 + Math.PI; }
  const sp = strokePaint(el, el.w, el.h, false);   // groty biorą kolor z tego samego gradientu co linia, w swoim miejscu
  const head = (tx, ty, a, kind) => arrowHead(tx, ty, a, kind, sp.paint, sw, size);
  const cut = k => (k === 'triangle' && len > size * 1.6) ? size * .8 : 0;
  const cs = cut(el.headStart), ce = cut(el.headEnd);
  const sx = x1 - Math.cos(a1) * cs, sy = y1 - Math.sin(a1) * cs, ex = x2 - Math.cos(a2) * ce, ey = y2 - Math.sin(a2) * ce;
  const mx2 = (sx + ex) / 2, my2 = (sy + ey) / 2;
  const d = route === 'elbow' ? (horiz ? `M${sx} ${sy}L${mx2} ${sy}L${mx2} ${ey}L${ex} ${ey}` : `M${sx} ${sy}L${sx} ${my2}L${ex} ${my2}L${ex} ${ey}`)
    : route === 'scurve' ? (horiz ? `M${sx} ${sy}C${mx2} ${sy} ${mx2} ${ey} ${ex} ${ey}` : `M${sx} ${sy}C${sx} ${my2} ${ex} ${my2} ${ex} ${ey}`)
    : curved ? `M${sx} ${sy}Q${cx} ${cy} ${ex} ${ey}` : `M${sx} ${sy}L${ex} ${ey}`;
  const flow = pathFlow(el, d, sw, flowStill(o));
  return sp.defs + `<path d="${d}" fill="none" stroke="${sp.paint}" stroke-width="${sw}" stroke-linecap="round"${dash}/>` +
    head(x2, y2, a2, el.headEnd) + head(x1, y1, a1, el.headStart) + flow;
}
/* Tryby cenzurowania (narzędzie „Ukryj”) */
const BLUR_MODES = [
  ['gauss', 'Rozmycie Gaussa', 'Gładkie rozmycie (domyślne)'],
  ['pixel', 'Mozaika', 'Pikselizacja – zmniejszenie rozdzielczości obszaru'],
  ['frost', 'Matowe szkło', 'Rozmycie + jasna warstwa + szum, mocno zaciera kontury'],
  ['solid', 'Pełne zamazanie', 'Jednolity kolor – 100% bezpieczeństwa danych']
];
const BLUR_PAD = 4;   // margines bezpieczeństwa (px) z każdej strony zaznaczenia
// siła efektu skaluje się z wysokością obszaru (0.4 × wysokość × „Siła” %)
const blurFx = e => { const k = 0.4 * Math.max(1, e.h) * (Math.max(10, +e.power || 100) / 100); return { r: Math.max(3, k), block: Math.max(4, k) }; };

const renderLine = (el, c) => { const { wrap, svg, dash, o } = c;
  {
      return wrap(svg(lineSvg(el, dash, o)));
}
};
PB.register('arrow', {
  name:'Strzałka', pl:'Strzałka (adnotacja)', icon:'arrow',
  caps:{ ann:1, editable:false },
  defaults: { w:120, h:24, fx:false, fy:false, stroke:'#ef4444', strokeWidth:4, dash:'solid', headStart:'none', headEnd:'triangle' },
  render: renderLine
});
PB.register('line', {
  name:'Linia prosta', pl:'Linia (adnotacja)', icon:'line',
  caps:{ ann:1, editable:false },
  defaults: { w:120, h:24, fx:false, fy:false, stroke:'#ef4444', strokeWidth:4, dash:'solid', headStart:'none', headEnd:'none' },
  render: renderLine
});
PB.register('shape', {
  name:'Kształt', pl:'Kształt / ramka (adnotacja)', icon:'shape',
  caps:{ ann:1, editable:false, linkable:1 },
  defaults: { w:140, h:90, shape:'rect', bgColor:'transparent', stroke:'#ef4444', strokeWidth:4, dash:'solid', radius:6, blend:'normal' },
  render(el, c) { const { wrap, svg, w, h, sw, col, fill, dash, o } = c;
    {
      /* Obrys leży w całości wewnątrz ramki elementu (jak „obrys wewnętrzny” w programach graficznych); grubszy niż kształt = cały kształt w kolorze obrysu.
         Zaokrąglenie = zewnętrzny promień narożnika (jak border-radius w CSS); krawędź wewnętrzna obrysu ma promień o grubość mniejszy. */
      const r = Math.max(0, +el.radius || 0), sp = strokePaint(el, w, h, true), dashed = el.dash === 'dashed' || el.dash === 'dotted';
      const k = (x, join) => `fill="none" stroke="${x ? sp.paint : 'none'}" stroke-width="${x}"${dash} stroke-linejoin="${join}" stroke-miterlimit="1000" stroke-linecap="round"`;
      let s, fs = sw, flowD = null;
      if (el.shape === 'ellipse') {
        const m = Math.min(w, h) / 2, x = Math.min(sw, m); fs = x;
        s = x >= m && x ? `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${sp.paint}"/>`
          : `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2 - x / 2}" ry="${h / 2 - x / 2}" fill="${fill}"${x ? ' ' + k(x, 'round').replace('fill="none" ', '') : ''}/>`;
      } else if (SHAPES[el.shape]) { const x = Math.min(sw, Math.min(w, h) / 2), j = x / 2; fs = x;   // własne kształty: obrys najwyżej do połowy krótszego boku
        s = `<svg x="${j}" y="${j}" width="${Math.max(1, w - x)}" height="${Math.max(1, h - x)}" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible"><path d="${shapeD(el)}"${SHAPES[el.shape].eo ? ' fill-rule="evenodd"' : ''} ${k(x, r > 0 ? 'round' : 'miter').replace('fill="none"', `fill="${fill}"`).replace(' stroke-miterlimit="1000"', '')} vector-effect="non-scaling-stroke"/></svg>`; }
      else {   // prostokąt, trójkąt, romb – dokładna geometria (polyShapeGeom)
        const G = polyShapeGeom(el, w, h, sw); fs = G.s; flowD = t => polyPathAt(el, w, h, t);
        s = `<path d="${G.outer}" fill="${fill}"/>`;
        if (G.s && dashed) s += `<path d="${G.mid}" ${k(G.s, G.R > 0 ? 'round' : 'miter')}/>`;   // kreski / kropki: obrys wzdłuż linii środkowej
        else if (G.s) s += `<path d="${G.outer}${G.inner || ''}" fill-rule="evenodd" fill="${sp.paint}"/>`;   // obrys ciągły: pierścień między krawędzią zewnętrzną a wewnętrzną
      }
      return wrap(svg(c.defs + sp.defs + s + frameFlow(el, w, h, fs, o, flowD)));
    }
  }
});
PB.register('callout', {
  name:'Dymek', pl:'Dymek z tekstem (adnotacja)', icon:'callout',
  caps:{ ann:1, text:1, linkable:1 },
  defaults: { w:170, h:64, label:'Opis', bgColor:'#ef4444', stroke:'#ef4444', strokeWidth:2, radius:12, textColor:'#ffffff', fontSize:16, fontWeight:'600', textAlign:'center', tx:34, ty:104 },
  render(el, c) { const { wrap, svg, w, h, sw, col, fill } = c;
    {
      const d = bubblePath(w, h, +el.radius || 0, +el.tx || 0, +el.ty || 0, clamp(h * .25, 8, 14));
      const paint = el.sgOn ? strokePaint(el, w, h, true) : { defs:'', paint:col };
      return wrap(svg(c.defs + paint.defs + `<path d="${d}" fill="${fill}" stroke="${sw ? paint.paint : 'none'}" stroke-width="${sw}" stroke-linejoin="${+el.radius > 0 ? 'round' : 'miter'}"/>`) +
        `<div style="position:absolute;inset:0;box-sizing:border-box;display:flex;align-items:center;${textCss(el)}padding:4px 12px;white-space:pre-wrap;overflow:hidden;">${esc(el.label)}</div>`);
    }
  },
  inspector: (e, F) => F.text('Tekst', 'label', e.label)
});
PB.register('step', {
  name:'Krok', pl:'Numerowany znacznik kroku (adnotacja)', icon:'step',
  caps:{ ann:1, text:1, linkable:1 },
  defaults: { w:34, h:34, label:'1', bgColor:'#ef4444', stroke:'#ffffff', strokeWidth:2, textColor:'#ffffff', fontSize:18, fontWeight:'700', textAlign:'center', boxShadow:true },
  render(el, c) { const { attrs, base, bg, col, sw, w, h } = c;
    {
      // ramka CSS nie przyjmuje gradientu na okręgu, więc wtedy obrys rysuje SVG dokładnie w miejscu ramki
      const sp = el.sgOn && sw > 0 ? strokePaint(el, w, h, false) : null;
      const ring = sp ? `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:${-sw}px;top:${-sw}px;pointer-events:none">${sp.defs}<ellipse cx="${w / 2}" cy="${h / 2}" rx="${Math.max(0, (w - sw) / 2)}" ry="${Math.max(0, (h - sw) / 2)}" fill="none" stroke="${sp.paint}" stroke-width="${sw}"/></svg>` : '';
      const oval = `M0 ${h / 2}A${w / 2} ${h / 2} 0 1 1 ${w} ${h / 2}A${w / 2} ${h / 2} 0 1 1 0 ${h / 2}Z`, glow = c.glow(`<path d="${oval}"/>`, oval).replace('left:0;top:0;', `left:${-sw}px;top:${-sw}px;`);
      return `<div${attrs} style="${base}display:flex;align-items:center;${textCss(el)}justify-content:center;background:${bg};border:${sw}px solid ${sp ? 'transparent' : col};border-radius:50%;line-height:1;">${glow}${ring}${esc(el.label)}</div>`;
}
  },
  inspector: (e, F) => F.text('Tekst', 'label', e.label)
});
/* Splajn Catmull-Rom zamieniony na krzywe Béziera (SVG „C”): krzywa przechodzi przez wszystkie punkty.
   k – napięcie (0 = proste odcinki, 1 = standard, >1 = mocniejsze zaokrąglenie); closed – krzywa domknięta (ostatni punkt łączy się z pierwszym). */
// styczna (wektor od punktu do jego kontrolnego „wyjściowego”) w punkcie i: ręczna z tablicy T (px) albo domyślna Catmulla–Roma z sąsiadów
function splineTan(P, closed, k, i, T) {
  if (T && T.m && T.m[i] === 'c') return [0, 0];   // punkt ostry (narożnik): krzywa dochodzi do niego bez wygięcia
  if (T && T[i]) return T[i];
  const n = P.length, g = j => closed ? P[(j + n) % n] : P[Math.min(n - 1, Math.max(0, j))], a = g(i - 1), b = g(i + 1);
  return [(b[0] - a[0]) / 6 * k, (b[1] - a[1]) / 6 * k];
}
// styczna wejściowa (wektor od punktu do kontrolnego „wejściowego”): lustrzana do wyjściowej, chyba że punkt ma tryb niezależny (T.m = 'f') i własną styczną T.i
function splineIn(P, closed, k, i, T) {
  if (T && T.m) { if (T.m[i] === 'c') return [0, 0]; if (T.m[i] === 'f' && T.i && T.i[i]) return T.i[i]; }
  return splineTan(P, closed, k, i, T);
}
function splineSegs(P, closed, k = 1, T = null) {   // odcinki Béziera: [początek, kontrolny 1, kontrolny 2, koniec] (też do wyznaczania punktu środkowego odcinka w uchwytach)
  const n = P.length, g = i => closed ? P[(i + n) % n] : P[Math.min(n - 1, Math.max(0, i))], segs = [];
  for (let i = 0, m = closed ? n : n - 1; i < m; i++) {
    const p1 = g(i), p2 = g(i + 1), j = closed ? (i + 1) % n : i + 1, t1 = splineTan(P, closed, k, i, T), t2 = splineIn(P, closed, k, j, T);
    segs.push([p1, [p1[0] + t1[0], p1[1] + t1[1]], [p2[0] - t2[0], p2[1] - t2[1]], p2]);
  }
  return segs;
}
// ręczne styczne punktów (zapisane jako ułamki ramki) → px; do tablicy dołączamy tryby punktów (tm: 's' gładki / 'f' niezależny / 'c' ostry) i styczne wejściowe (ti)
const splineTn = (el, w, h) => { const px = a => (a || []).map(t => t && [t[0] * w, t[1] * h]), T = px(el.tn); T.m = el.tm || null; T.i = px(el.ti); return T; };
function splinePath(P, closed, k = 1, T = null) {
  const f = v => +v.toFixed(1);
  const d = splineSegs(P, closed, k, T).reduce((s, [, c1, c2, p2]) => s + `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${p2[0]} ${p2[1]}`, `M${P[0][0]} ${P[0][1]}`);
  return closed ? d + 'Z' : d;
}
PB.register('pen', {
  name:'Pióro', pl:'Rysunek odręczny (adnotacja)', icon:'pen',
  caps:{ ann:1, editable:false },
  defaults: { w:80, h:30, pts:[[0,.5],[.25,0],[.5,.5],[.75,1],[1,.5]], stroke:'#ef4444', strokeWidth:4, dash:'solid' },
  render(el, c) { const { wrap, svg, w, h, sw, fill, dash, o } = c;
    {
      const P = (el.pts || []).map(([a, b]) => [+(a * w).toFixed(1), +(b * h).toFixed(1)]);
      const sp = strokePaint(el, w, h, false); let d = '', heads = '';
      if (P.length === 1) d = `M${P[0][0]} ${P[0][1]}h.01`;
      else if (el.poly && P.length > 1) {   // linia łamana (proste odcinki) albo splajn (gładka krzywa przez punkty); opcjonalnie domknięte i wypełnione, otwarte mogą mieć groty
        const n = P.length, closed = !!el.splClosed && n > 2, T = splineTn(el, w, h), tk = fxNum(el.splT, 0, 200, 100) / 100, size = Math.max(12, (+sw || 1) * 3.2);
        const kind = k => !closed && ['triangle', 'open', 'dot'].includes(k) ? k : 'none';
        const kS = kind(el.headStart), kE = kind(el.headEnd);
        const out = (p, q, fb) => Math.atan2(p[1] - (Math.hypot(p[0] - q[0], p[1] - q[1]) > .5 ? q[1] : fb[1]), p[0] - (Math.hypot(p[0] - q[0], p[1] - q[1]) > .5 ? q[0] : fb[0]));   // kierunek „na zewnątrz” w końcu: od punktu kontrolnego (splajn) lub sąsiedniego (linia łamana)
        let a1, a2;
        if (el.spline) { const sg = splineSegs(P, closed, tk, T), f = sg[0], l = sg[sg.length - 1]; a1 = out(f[0], f[1], f[3]); a2 = out(l[3], l[2], l[0]); }
        else { a1 = out(P[0], P[1], P[1]); a2 = out(P[n - 1], P[n - 2], P[n - 2]); }
        const cut = (k, a, p, q) => k === 'triangle' && Math.hypot(p[0] - q[0], p[1] - q[1]) > size * 1.6 ? size * .8 : 0;   // koniec linii cofnięty pod trójkątny grot
        const cs = cut(kS, a1, P[0], P[1]), ce = cut(kE, a2, P[n - 1], P[n - 2]);
        const A = P.map(p => p.slice()); A[0] = [P[0][0] - Math.cos(a1) * cs, P[0][1] - Math.sin(a1) * cs]; A[n - 1] = [P[n - 1][0] - Math.cos(a2) * ce, P[n - 1][1] - Math.sin(a2) * ce];
        d = el.spline ? splinePath(A, closed, tk, T) : 'M' + A.map(p => p.join(' ')).join('L') + (closed ? 'Z' : '');
        heads = arrowHead(P[n - 1][0], P[n - 1][1], a2, kE, sp.paint, sw || 1, size) + arrowHead(P[0][0], P[0][1], a1, kS, sp.paint, sw || 1, size);
      }
      else if (P.length > 1) {
        d = `M${P[0][0]} ${P[0][1]}`;
        for (let i = 1; i < P.length - 1; i++) d += `Q${P[i][0]} ${P[i][1]} ${(P[i][0] + P[i + 1][0]) / 2} ${(P[i][1] + P[i + 1][1]) / 2}`;
        d += `L${P[P.length - 1][0]} ${P[P.length - 1][1]}`;
      }
      return wrap(svg(sp.defs + (el.poly ? c.defs : '') + `<path d="${d}" fill="${el.poly ? fill : 'none'}" stroke="${sp.paint}" stroke-width="${sw || 1}" stroke-linecap="round" stroke-linejoin="round"${dash}/>` + heads + (d ? pathFlow(el, d, +sw || 1, flowStill(o)) : "")));
    }
  }
});
/* Na wydruku przeglądarka nie rozmywa tła, a kolory tła domyślnie pomija – bez tych reguł tekst pod zasłoną wyszedłby ostry */
const COVER_BG = '#c9ced6', coverCss = (R = '') => `${R}[data-pbcover]{print-color-adjust:exact!important;-webkit-print-color-adjust:exact!important}${R}[data-pbcover=""]{background:${COVER_BG}!important}`;
PB.register('blur', {
  name:'Rozmycie', pl:'Rozmyty (zasłonięty) obszar', icon:'blur',
  caps:{ ann:1, editable:false },
  defaults: { w:160, h:44, mode:'gauss', power:100, radius:4, maskColor:'#000000' },
  render(el, c) { const { attrs, base } = c;
    {
      const fx = blurFx(el), mode = el.mode || 'gauss', pad = `box-sizing:content-box;padding:${BLUR_PAD}px;margin:-${BLUR_PAD}px;`;
      const bf = v => `backdrop-filter:blur(${v}px);-webkit-backdrop-filter:blur(${v}px);`;
      const noise = `url(data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .6 0'/></filter><rect width='80' height='80' filter='url(#n)'/></svg>`).replace(/['()]/g, c => '%' + c.charCodeAt(0).toString(16))})`;   // bez cudzysłowów, bo trafia do atrybutu style
      let st;
      if (mode === 'solid') st = `background:${el.maskColor || '#000'};`;
      else if (mode === 'pixel') st = `${bf(fx.r * .35)}background-image:linear-gradient(rgba(0,0,0,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.12) 1px,transparent 1px);background-size:${fx.block}px ${fx.block}px;`;
      else if (mode === 'frost') st = `${bf(fx.r)}background-color:rgba(255,255,255,.35);background-image:${noise};`;
      else st = `${bf(fx.r)}background:rgba(128,128,128,.04);`;
      return `<div${attrs} data-pbcover${mode === 'solid' ? '="solid"' : ''} style="${base}${pad}border-radius:${+el.radius || 0}px;${st}"></div>`;
    }
  }
});
