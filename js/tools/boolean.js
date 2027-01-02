'use strict';
/* =====================================================================
   OPERACJE NA KSZTAŁTACH: połącz, odejmij, część wspólna (dwa zaznaczone kształty → jeden własny kształt)
   Kształty zamieniamy na wielokąty (krzywe i łuki są spłaszczane), a wynik liczymy algorytmem Greinera–Hormanna.
   Wierzchołki drugiego wielokąta są minimalnie przesuwane (ułamki piksela), żeby uniknąć przypadków zdegenerowanych
   (wspólne krawędzie, przecięcia w wierzchołkach). Wynik to element „shape” z kształtem „custom” (ścieżka w układzie 100 × 100).
   ===================================================================== */
const BOOL_STEPS = 72;   // liczba boków przybliżających elipsę
// łuk SVG (parametryzacja końców → środek) spłaszczony do odcinków; dopisuje punkty do out
function boolArc(x1, y1, rx, ry, phi, fa, fs, x2, y2, out) {
  if (!rx || !ry) { out.push([x2, y2]); return; }
  const r = phi * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const x1p = c * dx + s * dy, y1p = -s * dx + c * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  const lam = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry); if (lam > 1) { const q = Math.sqrt(lam); rx *= q; ry *= q; }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p, den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let co = Math.sqrt(Math.max(0, num / (den || 1))); if (fa === fs) co = -co;
  const cxp = co * rx * y1p / ry, cyp = -co * ry * x1p / rx, cx = c * cxp - s * cyp + (x1 + x2) / 2, cy = s * cxp + c * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const th1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dth = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!fs && dth > 0) dth -= 2 * Math.PI; if (fs && dth < 0) dth += 2 * Math.PI;
  const n = Math.max(4, Math.ceil(Math.abs(dth) / (Math.PI / 18)));
  for (let i = 1; i <= n; i++) { const t = th1 + dth * i / n; out.push([c * rx * Math.cos(t) - s * ry * Math.sin(t) + cx, s * rx * Math.cos(t) + c * ry * Math.sin(t) + cy]); }
}
// ścieżka SVG (polecenia bezwzględne M L H V C Q A Z) → lista konturów (każdy to lista punktów)
function boolFlatten(d) {
  const tok = String(d).match(/[MLHVCQAZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [], out = [];
  let i = 0, cur = null, x = 0, y = 0, cmd = '';
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[A-Za-z]/.test(tok[i])) cmd = tok[i++].toUpperCase();
    if (cmd === 'Z') { if (cur && cur.length > 2) out.push(cur); cur = null; continue; }
    if (cmd === 'M') { if (cur && cur.length > 2) out.push(cur); x = num(); y = num(); cur = [[x, y]]; cmd = 'L'; }
    else if (cmd === 'L') { x = num(); y = num(); cur.push([x, y]); }
    else if (cmd === 'H') { x = num(); cur.push([x, y]); }
    else if (cmd === 'V') { y = num(); cur.push([x, y]); }
    else if (cmd === 'C') { const a = num(), b = num(), c = num(), e = num(), f = num(), g = num(); for (let k = 1; k <= 14; k++) { const t = k / 14, u = 1 - t; cur.push([u * u * u * x + 3 * u * u * t * a + 3 * u * t * t * c + t * t * t * f, u * u * u * y + 3 * u * u * t * b + 3 * u * t * t * e + t * t * t * g]); } x = f; y = g; }
    else if (cmd === 'Q') { const a = num(), b = num(), f = num(), g = num(); for (let k = 1; k <= 10; k++) { const t = k / 10, u = 1 - t; cur.push([u * u * x + 2 * u * t * a + t * t * f, u * u * y + 2 * u * t * b + t * t * g]); } x = f; y = g; }
    else if (cmd === 'A') { const rx = num(), ry = num(), ph = num(), fa = num(), fs = num(), nx = num(), ny = num(); boolArc(x, y, rx, ry, ph, fa, fs, nx, ny, cur); x = nx; y = ny; }
    else break;
  }
  if (cur && cur.length > 2) out.push(cur);
  return out;
}
// kontur elementu w układzie panelu (z obrotem) albo null, gdy elementu nie da się zamienić na jeden wielokąt
function boolContour(el) {
  const w = +el.w, h = +el.h; let P = null;
  if (el.type === 'pen' && el.poly && el.splClosed && (el.pts || []).length > 2) {
    const A = el.pts.map(([a, b]) => [a * w, b * h]);
    P = el.spline ? boolFlatten(splinePath(A, true, fxNum(el.splT, 0, 200, 100) / 100, splineTn(el, w, h)))[0] : A;
  } else if (el.type === 'shape') {
    const k = el.shape;
    if (k === 'ellipse') P = Array.from({ length: BOOL_STEPS }, (_, i) => [w / 2 + w / 2 * Math.cos(2 * Math.PI * i / BOOL_STEPS), h / 2 + h / 2 * Math.sin(2 * Math.PI * i / BOOL_STEPS)]);
    else if (k === 'custom' || SHAPES[k]) { const C = boolFlatten(shapeD(el)); if (C.length !== 1) return null; P = C[0].map(([a, b]) => [a * w / 100, b * h / 100]); }
    else {
      P = shapePoly(k, w, h).map(p => p.slice());
      const R = Math.min(Math.max(0, +el.radius || 0), shapeMaxStroke(el));
      if (R > .5 && P.length) P = boolFlatten(roundPolyD(P, R))[0] || P;   // zaokrąglone narożniki (łuki z roundPolyD)
    }
  }
  if (!P || P.length < 3) return null;
  const t = (el.rot || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), cx = w / 2, cy = h / 2;
  return P.map(([a, b]) => [el.x + cx + (a - cx) * c - (b - cy) * s, el.y + cy + (a - cx) * s + (b - cy) * c]);
}
const boolOK = el => !!el && !isLock(el) && !!boolContour(el);

/* --- Greiner–Hormann --- */
const bArea = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
function bInside(pt, P) {
  let r = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > pt[1]) !== (P[j][1] > pt[1]) && pt[0] < (P[j][0] - P[i][0]) * (pt[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r;
  return r;
}
function bList(P) {   // lista dwukierunkowa wierzchołków
  const L = P.map(p => ({ x:p[0], y:p[1], next:null, prev:null, X:false, nb:null, a:0, entry:false, seen:false, src:true }));
  L.forEach((n, i) => { n.next = L[(i + 1) % L.length]; n.prev = L[(i + L.length - 1) % L.length]; });
  return L;
}
// iloczyn / suma / różnica dwóch wielokątów prostych; zwraca listę konturów
function boolOp(A0, B0, op) {
  const A = bArea(A0) < 0 ? A0.slice().reverse() : A0.slice(), B = (bArea(B0) < 0 ? B0.slice().reverse() : B0.slice()).map((p, i) => [p[0] + ((i * 7) % 5 - 2) * .0071 + .0033, p[1] + ((i * 3) % 5 - 2) * .0053 - .0021]);
  const la = bList(A), lb = bList(B); let any = false;
  for (let i = 0; i < la.length; i++) {
    const a1 = la[i], a2 = la[(i + 1) % la.length];
    for (let j = 0; j < lb.length; j++) {
      const b1 = lb[j], b2 = lb[(j + 1) % lb.length], dx1 = a2.x - a1.x, dy1 = a2.y - a1.y, dx2 = b2.x - b1.x, dy2 = b2.y - b1.y, den = dx1 * dy2 - dy1 * dx2;
      if (Math.abs(den) < 1e-12) continue;
      const ta = ((b1.x - a1.x) * dy2 - (b1.y - a1.y) * dx2) / den, tb = ((b1.x - a1.x) * dy1 - (b1.y - a1.y) * dx1) / den;
      if (ta <= 0 || ta >= 1 || tb <= 0 || tb >= 1) continue;
      const x = a1.x + ta * dx1, y = a1.y + ta * dy1, na = { x, y, X:true, a:ta, entry:false, seen:false, nb:null }, nb = { x, y, X:true, a:tb, entry:false, seen:false, nb:na };
      na.nb = nb; any = true;
      // wstawienie w krawędź (a1, a2) / (b1, b2) według położenia wzdłuż krawędzi
      let p = a1; while (p.next !== a2 && p.next.X && p.next.a < ta) p = p.next; na.prev = p; na.next = p.next; p.next.prev = na; p.next = na;
      p = b1; while (p.next !== b2 && p.next.X && p.next.a < tb) p = p.next; nb.prev = p; nb.next = p.next; p.next.prev = nb; p.next = nb;
    }
  }
  if (!any) {   // brak przecięć: jeden kształt zawiera się w drugim albo są rozłączne
    const aInB = bInside(A[0], B), bInA = bInside(B[0], A);
    if (op === 'inter') return aInB ? [A] : bInA ? [B] : [];
    if (op === 'union') return aInB ? [B] : bInA ? [A] : [A, B];
    return aInB ? [] : bInA ? [A, B] : [A];   // różnica: dziura w środku albo bez zmian
  }
  const mark = (first, other, flip) => {
    let inside = bInside([first.x, first.y], other), n = first;
    do { if (n.X) { inside = !inside; n.entry = flip ? inside === false : inside === true; } n = n.next; } while (n !== first);
  };
  mark(la[0], B, op !== 'inter'); mark(lb[0], A, op === 'union');
  const out = [];
  for (let s = la[0]; ; s = s.next) {
    if (s.X && !s.seen) {
      const poly = []; let cur = s;
      do {
        cur.seen = true; cur.nb.seen = true; poly.push([cur.x, cur.y]);
        if (cur.entry) { do { cur = cur.next; poly.push([cur.x, cur.y]); } while (!cur.X); }
        else { do { cur = cur.prev; poly.push([cur.x, cur.y]); } while (!cur.X); }
        cur = cur.nb;
      } while (!cur.seen);
      out.push(poly);
    }
    if (s.next === la[0]) break;
  }
  return out.map(P => P.filter((p, i) => { const q = P[(i + P.length - 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .004; })).filter(P => P.length > 2 && Math.abs(bArea(P)) > .01);
}
// geometria wyniku operacji dla dwóch elementów: { x, y, w, h, cd } albo komunikat błędu (tekst)
function boolBuild(lo, hi, op) {
  const A = boolContour(lo), B = boolContour(hi);
  if (!A || !B) return 'Operacje działają na prostokątach, elipsach, gotowych kształtach i zamkniętych liniach łamanych / splajnach';
  let R;
  try { R = boolOp(A, B, op); } catch (err) { return 'Nie udało się wykonać operacji na tych kształtach'; }
  if (!R.length) return 'Wynik jest pusty – kształty nie mają części wspólnej';
  const xs = R.flat().map(p => p[0]), ys = R.flat().map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(1, Math.max(...xs) - x0), h = Math.max(1, Math.max(...ys) - y0), f = v => +v.toFixed(2);
  const cd = R.map(P => 'M' + P.map(p => f((p[0] - x0) / w * 100) + ' ' + f((p[1] - y0) / h * 100)).join('L') + 'Z').join('');
  return { x:Math.round(x0), y:Math.round(y0), w:Math.round(w), h:Math.round(h), cd };
}
const boolMsg = op => op === 'union' ? 'Połączono kształty' : op === 'inter' ? 'Zostawiono część wspólną' : 'Odjęto kształt';
// operacja na dwóch zaznaczonych elementach: op = union | inter | diff (dolny minus górny).
// „Na żywo”: wynik pamięta oba kształty źródłowe (boolSrc), więc można zmienić operację albo rozdzielić go z powrotem na oryginały.
function boolApply(op) {
  const s = selected(); if (s.length !== 2) return toast('Zaznacz dokładnie dwa kształty');
  const [lo, hi] = s.slice().sort((a, b) => elements.indexOf(a) - elements.indexOf(b)), g = boolBuild(lo, hi, op);
  if (typeof g === 'string') return toast(g);
  const fillOf = e => e.bgColor && e.bgColor !== 'transparent' ? e.bgColor : null;
  const base = fillOf(lo) ? lo : fillOf(hi) ? hi : lo;
  const el = mk('shape', { shape:'custom', ...g, bgColor:base.bgColor || 'transparent', stroke:lo.stroke || '#ef4444', strokeWidth:lo.strokeWidth ?? 4, dash:lo.dash || 'solid', radius:0, layer:lo.layer });
  el.boolSrc = { op, a:JSON.parse(JSON.stringify(lo)), b:JSON.parse(JSON.stringify(hi)), g:{ x:g.x, y:g.y, w:g.w, h:g.h } };
  const at = elements.indexOf(lo); elements.splice(elements.indexOf(hi), 1); elements.splice(elements.indexOf(lo), 1, el);
  commit(); setSel([el.id]); refresh(); toast(boolMsg(op));
  return at;
}
// źródła wyniku przeniesione tam, gdzie wynik jest teraz: przesunięcie, zmiana rozmiaru i obrót wyniku przechodzą na oba kształty (kopie)
function boolSrcNow(el) {
  const S = el.boolSrc, g = S.g || { x:el.x, y:el.y, w:el.w, h:el.h }, sx = el.w / (g.w || 1), sy = el.h / (g.h || 1);
  const t = (el.rot || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), cx = el.x + el.w / 2, cy = el.y + el.h / 2;
  return [S.a, S.b].map(src => {
    const o = JSON.parse(JSON.stringify(src));
    o.x = el.x + (o.x - g.x) * sx; o.y = el.y + (o.y - g.y) * sy; o.w = Math.max(1, o.w * sx); o.h = Math.max(1, o.h * sy);
    if (el.rot) {
      const mx = o.x + o.w / 2 - cx, my = o.y + o.h / 2 - cy;
      o.x = cx + mx * c - my * s - o.w / 2; o.y = cy + mx * s + my * c - o.h / 2; o.rot = (((+o.rot || 0) + el.rot) % 360 + 360) % 360;
    }
    return o;
  });
}
// zmiana operacji wyniku „na żywo”: geometria liczona od nowa ze źródeł, które podążają za przesunięciem, rozmiarem i obrotem wyniku
function boolSwitch(op) {
  const el = selected()[0]; if (!el || !el.boolSrc) return;
  const [a, b] = boolSrcNow(el), g = boolBuild(a, b, op);
  if (typeof g === 'string') return toast(g);
  Object.assign(el, g, { rot:0 }); el.boolSrc = { op, a, b, g:{ x:el.x, y:el.y, w:el.w, h:el.h } };
  commit(); refresh(); toast(boolMsg(op));
}
// rozdzielenie wyniku z powrotem na dwa kształty, tam gdzie wynik teraz leży (w tej samej kolejności warstw)
function boolRelease() {
  const el = selected()[0]; if (!el || !el.boolSrc) return;
  const [a, b] = boolSrcNow(el);
  [a, b].forEach(x => { if (elements.some(o => o !== el && o.id === x.id)) x.id = 'el_' + (nextId++); });   // wynik mógł zostać zduplikowany – id źródeł nie mogą się powtórzyć
  elements.splice(elements.indexOf(el), 1, a, b);
  commit(); setSel([a.id, b.id]); refresh(); toast('Rozdzielono na dwa kształty');
}

/* --- przycinanie obrazu kształtem (CSS clip-path) --- */
// lista kształtów do przycinania: bez kształtów z dziurą (clip-path nie ma dla nich dobrego odpowiednika)
const CLIP_LIST = [['', 'Brak'], ...SHAPE_LIST.filter(([k]) => k !== 'rect' && k !== 'cylinder' && !(SHAPES[k] && SHAPES[k].eo))];
const clipCache = {};
function clipCss(el) {
  const k = el.clip; if (!k) return '';
  const w = Math.max(1, +el.w || 1), h = Math.max(1, +el.h || 1), f = v => +v.toFixed(2);
  if (k === 'ellipse') return 'clip-path:ellipse(50% 50% at 50% 50%);-webkit-clip-path:ellipse(50% 50% at 50% 50%);';
  if (k === 'rect') { const r = Math.min(Math.max(0, +el.clipR || 0), w / 2, h / 2); return r ? `clip-path:inset(0 round ${r}px);` : ''; }
  let pts;
  if (k === 'triangle' || k === 'diamond') pts = shapePoly(k, 100, 100);
  else if (SHAPES[k] && !SHAPES[k].eo) pts = (clipCache[k] = clipCache[k] || boolFlatten(SHAPES[k].d)[0] || null);
  if (!pts) return '';
  const p = `polygon(${pts.map(q => f(q[0]) + '% ' + f(q[1]) + '%').join(',')})`;
  return `clip-path:${p};-webkit-clip-path:${p};`;
}
