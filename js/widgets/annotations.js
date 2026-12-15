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
// czas jednego obiegu animacji przepływu (s) + tryby (rodzaj, kierunek, długość odcinka, liczba, grubość, wygładzanie, opóźnienie, jednokrotnie)
// prędkość animacji: liczba 1–100 (stała prędkość w px/s dla trybów biegnących – duży i mały element animują się tak samo szybko); dawne nazwy zachowane dla starych projektów
const FLOW_LEGACY = { vslow:12, slow:25, normal:50, fast:75, vfast:100 };
const FLOW_MOVING = ["run", "multi", "double", "draw", "dot", "dots", "comet", "arrows", "dash"];
const flowOn = el => !!el.anim && el.anim !== "off";
const flowSpeed = el => clamp(+el.flowSpeed || FLOW_LEGACY[el.anim] || 50, 1, 100);
const pathLen = (d, fb) => { try { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); const l = p.getTotalLength(); return l > 1 ? l : fb; } catch (e) { return fb; } };
const flowDur = (el, len, moving) => { if (!flowOn(el)) return 0; const v = flowSpeed(el); return moving && len ? clamp(len / (v * 8), .2, 600) : clamp(100 / v, .5, 60); };
const FLOW_LEN = { short:8, mid:16, long:40, half:60 };
const FLOW_WIDTH = { thin:.55, auto:1, thick:1.7, xthick:2.6 };
const flowW = (el, base) => +el.flowThick > 0 ? Math.max(1, +el.flowThick) : Math.max(1.2, base * (FLOW_WIDTH[el.flowWidth] || 1));
// domyślna grubość efektu (px) pokazywana w panelu, gdy użytkownik jej nie ustawił; kropki i strzałki: średnica
const flowThickDefault = (el, kind, sw) => { sw = Math.max(1, +sw || 1); const m = FLOW_WIDTH[el.flowWidth] || 1; return Math.round(["dot", "dots", "comet", "arrows"].includes(kind) ? Math.max(3.5, sw * 1.25) * 2 * m : Math.max(2, sw) * m); };
const flowRep = el => el.flowOnce ? 'repeatCount="1" fill="freeze"' : 'repeatCount="indefinite"';
const flowBegin = (el, off = 0) => `begin="${(+off + (+el.flowDelay || 0)).toFixed(2)}s"`;
const flowSpl = (el, n) => el.flowEase === 'ease' ? ` calcMode="spline" keyTimes="${Array.from({ length:n }, (_, i) => +(i / (n - 1)).toFixed(3)).join(';')}" keySplines="${Array(n - 1).fill('.45 0 .55 1').join(';')}"` : '';
const FLOW_RAINBOW = '#ef4444;#f59e0b;#22c55e;#22d3ee;#3b82f6;#a855f7;#ef4444';
// wartości animacji SMIL dla kierunku: fwd = do przodu, rev = wstecz, pp = tam i z powrotem
function flowVals(dir, from, to) { return dir === 'rev' ? [to, from] : dir === 'pp' ? [from, to, from] : [from, to]; }
// efekty wspólne dla linii i ramek (całe obrysy / ścieżki): zwraca null, gdy tryb nie jest efektem
function flowFx(el, d, fw, dur, kind) {
  const fc = safeColor(el.flowColor, '#22d3ee'), fc2 = safeColor(el.flowColor2, '#a855f7'), rep = flowRep(el), bg = flowBegin(el), dir = el.flowDir || 'fwd';
  const id = 'gf' + String(el.id || 'x').replace(/\W/g, '');
  const P = (extra = '', w = fw, c = fc) => `<path d="${d}" pathLength="100" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}`;
  const A = (attr, vals, dd = dur, extra = '') => `<animate attributeName="${attr}" values="${vals}" dur="${dd}s" ${bg} ${rep}${extra}/>`;
  if (kind === 'pulse') return P(' opacity="0"') + '>' + A('opacity', '0;1;0') + '</path>';
  if (kind === 'blink') return P(' opacity="0"') + '>' + A('opacity', '1;0', dur, ' calcMode="discrete" keyTimes="0;.5"') + '</path>';
  if (kind === 'glow') return `<defs><filter id="${id}" filterUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000"><feGaussianBlur stdDeviation="${Math.max(2, fw * 1.2).toFixed(1)}"/></filter></defs>` +
    P(` filter="url(#${id})" opacity=".2"`, fw * 2.4) + '>' + A('opacity', '.2;1;.2') + '</path>' + P(' opacity=".35"') + '>' + A('opacity', '.35;1;.35') + '</path>';
  if (kind === 'color') return P() + '>' + A('stroke', `${fc};${fc2};${fc}`) + '</path>';
  if (kind === 'rainbow') return P() + '>' + A('stroke', FLOW_RAINBOW) + '</path>';
  if (kind === 'breathe') return P() + '>' + A('stroke-width', `${(fw * .5).toFixed(1)};${(fw * 1.8).toFixed(1)};${(fw * .5).toFixed(1)}`) + '</path>';
  if (kind === 'draw') return P(' stroke-dasharray="100 100"') + '>' + A('stroke-dashoffset', (dir === 'rev' ? ['-100', '0'] : dir === 'pp' ? ['100', '0', '100'] : ['100', '0']).join(';'), dir === 'pp' ? dur * 2 : dur, flowSpl(el, dir === 'pp' ? 3 : 2)) + '</path>';
  if (kind === 'ants') return P(' stroke-dasharray="2 2"') + '>' + A('stroke-dashoffset', dir === 'rev' ? '0;4' : '0;-4', Math.max(.25, dur / 4)) + '</path>';
  return null;
}
// geometria linii/strzałki: punkty końcowe w układzie elementu + punkt kontrolny krzywej Béziera (ox, oy = wychylenie środka krzywej od środka cięciwy)
function lineGeo(el) {
  const P = lp(el), w = el.w, h = el.h;
  const x1 = el.fx ? w - P : P, y1 = el.fy ? h - P : P, x2 = el.fx ? P : w - P, y2 = el.fy ? P : h - P;
  const ox = +el.ox || 0, oy = +el.oy || 0, curved = Math.abs(ox) + Math.abs(oy) > .5, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return { x1, y1, x2, y2, mx, my, ox, oy, curved, cx: mx + 2 * ox, cy: my + 2 * oy };
}
// animacja przepływu wzdłuż dowolnej ścieżki d (linie, łączniki, linia łamana) – zwraca znaczniki SVG
function pathFlow(el, d, sw, snap) {
  let flow = '';
  const dur = flowOn(el) ? flowDur(el, pathLen(d, 300), FLOW_MOVING.includes(el.flowKind || "dot")) : 0;
  if (dur && !snap) {   // animacja przepływu wzdłuż ścieżki (SMIL – działa bez JS, także w trybie Podgląd i w eksporcie)
    const fc = safeColor(el.flowColor, '#22d3ee'), dir = el.flowDir || 'fwd', kind = el.flowKind || 'dot', rep = flowRep(el);
    const fw = flowW(el, Math.max(2, sw)), r = +el.flowThick > 0 ? Math.max(.5, +el.flowThick / 2) : flowW(el, Math.max(3.5, sw * 1.25)), n = clamp(Math.round(+el.flowCount || 3), 1, 8);
    const mot = (off, extra = '') => {
      const kp = dir === 'rev' ? '1;0' : dir === 'pp' ? '0;1;0' : '0;1', kt = dir === 'pp' ? '0;.5;1' : '0;1', dd = dir === 'pp' ? dur * 2 : dur;
      const sp = el.flowEase === 'ease' ? ` calcMode="spline" keySplines="${Array(kt.split(';').length - 1).fill('.45 0 .55 1').join(';')}"` : ' calcMode="linear"';
      return `<animateMotion dur="${dd}s" ${flowBegin(el, off)} ${rep} path="${d}"${sp} keyPoints="${kp}" keyTimes="${kt}"${extra}/>`;
    };
    const dotAt = (off, rad = r, op = 1) => `<circle r="${rad.toFixed(1)}" fill="${fc}" stroke="${safeColor(el.flowStroke, "#ffffff")}" stroke-width="1.5" opacity="${op}">${mot(off)}</circle>`;
    const fx = flowFx(el, d, fw, dur, kind);
    if (fx !== null) flow = fx;
    else if (kind === 'dots') flow = Array.from({ length:n }, (_, i) => dotAt(-(dur * i / n))).join('');
    else if (kind === 'comet') flow = Array.from({ length:6 }, (_, i) => dotAt(i * dur * .018, r * (1 - i * .13), 1 - i * .16)).reverse().join('');
    else if (kind === 'arrows') {
      const s = +el.flowThick > 0 ? Math.max(3, +el.flowThick * .9) : Math.max(5, sw * 1.6), asw = +el.flowThick > 0 ? Math.max(1.5, +el.flowThick * .3) : Math.max(2, sw * .7);
      flow = Array.from({ length:n }, (_, i) => `<path d="M${-s} ${-s * .8}L${s * .6} 0L${-s} ${s * .8}" fill="none" stroke="${fc}" stroke-width="${asw.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round">${mot(-(dur * i / n), dir === 'rev' ? ' rotate="auto-reverse"' : ' rotate="auto"')}</path>`).join('');
    } else if (kind === 'dash') {
      const a = Math.max(6, sw * 2), g = Math.max(6, sw * 2.5), v = flowVals(dir, 0, -(a + g));
      flow = `<path d="${d}" fill="none" stroke="${fc}" stroke-width="${fw}" stroke-linecap="round" stroke-dasharray="${a} ${g}"><animate attributeName="stroke-dashoffset" values="${v.join(';')}" dur="${(dir === 'pp' ? dur / 3 : dur / 6).toFixed(2)}s" ${flowBegin(el)} ${rep}/></path>`;
    } else flow = dotAt(0);
  }
  return flow;
}
function lineSvg(el, dash, o = {}) {
  const sw = Math.max(1, +el.strokeWidth || 1), col = safeColor(el.stroke, '#ef4444');
  const { x1, y1, x2, y2, curved, cx, cy } = lineGeo(el);
  const ang = Math.atan2(y2 - y1, x2 - x1), len = Math.hypot(x2 - x1, y2 - y1), size = Math.max(12, sw * 3.2);
  const route = el.route === 'elbow' || el.route === 'scurve' ? el.route : '', horiz = Math.abs(x2 - x1) >= Math.abs(y2 - y1);   // łączniki: łamany / zakrzywiony (poziomo-pionowo-poziomo albo odwrotnie)
  let a2 = curved ? Math.atan2(y2 - cy, x2 - cx) : ang, a1 = curved ? Math.atan2(y1 - cy, x1 - cx) : ang + Math.PI;   // kierunki „na zewnątrz” w obu końcach
  if (route) { a2 = horiz ? (x2 >= x1 ? 0 : Math.PI) : (y2 >= y1 ? Math.PI / 2 : -Math.PI / 2); a1 = a2 + Math.PI; }
  const head = (tx, ty, a, kind) => {
    const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, L = size, W = size * .55;
    if (kind === 'triangle') return `<polygon points="${tx},${ty} ${tx - ux * L + nx * W},${ty - uy * L + ny * W} ${tx - ux * L - nx * W},${ty - uy * L - ny * W}" fill="${col}" stroke="${col}" stroke-width="1" stroke-linejoin="round"/>`;
    if (kind === 'open') return `<polyline points="${tx - ux * L + nx * W},${ty - uy * L + ny * W} ${tx},${ty} ${tx - ux * L - nx * W},${ty - uy * L - ny * W}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (kind === 'dot') return `<circle cx="${tx}" cy="${ty}" r="${size * .35}" fill="${col}"/>`;
    return '';
  };
  const cut = k => (k === 'triangle' && len > size * 1.6) ? size * .8 : 0;
  const cs = cut(el.headStart), ce = cut(el.headEnd);
  const sx = x1 - Math.cos(a1) * cs, sy = y1 - Math.sin(a1) * cs, ex = x2 - Math.cos(a2) * ce, ey = y2 - Math.sin(a2) * ce;
  const mx2 = (sx + ex) / 2, my2 = (sy + ey) / 2;
  const d = route === 'elbow' ? (horiz ? `M${sx} ${sy}L${mx2} ${sy}L${mx2} ${ey}L${ex} ${ey}` : `M${sx} ${sy}L${sx} ${my2}L${ex} ${my2}L${ex} ${ey}`)
    : route === 'scurve' ? (horiz ? `M${sx} ${sy}C${mx2} ${sy} ${mx2} ${ey} ${ex} ${ey}` : `M${sx} ${sy}C${sx} ${my2} ${ex} ${my2} ${ex} ${ey}`)
    : curved ? `M${sx} ${sy}Q${cx} ${cy} ${ex} ${ey}` : `M${sx} ${sy}L${ex} ${ey}`;
  const flow = pathFlow(el, d, sw, o.snap);
  return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round"${dash}/>` +
    head(x2, y2, a2, el.headEnd) + head(x1, y1, a1, el.headStart) + flow;
}
// przesuwanie ścieżki w pikselach (skalowanie ścieżki ze współrzędnych 0–100 do rozmiaru elementu) – do animowanych ramek
function scalePath(d, sx, sy) {
  const out = []; let cmd = '', args = [];
  const flush = () => {
    if (!cmd) return; const c = cmd.toUpperCase(); let s = cmd;
    const f = n => +n.toFixed(2);
    if (c === 'Z') { out.push('Z'); return; }
    if (c === 'H') s += args.map(a => f(a * sx)).join(' ');
    else if (c === 'V') s += args.map(a => f(a * sy)).join(' ');
    else if (c === 'A') { const a = []; for (let i = 0; i < args.length; i += 7) a.push(f(args[i] * sx), f(args[i + 1] * sy), args[i + 2], args[i + 3], args[i + 4], f(args[i + 5] * sx), f(args[i + 6] * sy)); s += a.join(' '); }
    else { const a = []; for (let i = 0; i < args.length; i += 2) a.push(f(args[i] * sx), f(args[i + 1] * sy)); s += a.join(' '); }
    out.push(s);
  };
  (d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || []).forEach(tk => { if (/[a-zA-Z]/.test(tk)) { flush(); cmd = tk; args = []; } else args.push(+tk); });
  flush(); return out.join('');
}
// ścieżka obrysu kształtu w pikselach (do animowanej ramki)
function outlinePath(el, w, h, i) {
  const iw = Math.max(1, w - 2 * i), ih = Math.max(1, h - 2 * i), k = n => +n.toFixed(2);
  if (el.type === 'box' || !el.shape || el.shape === 'rect') {
    const r = Math.min(+el.radius || 0, iw / 2, ih / 2);
    return `M${k(i + r)} ${k(i)}H${k(i + iw - r)}A${k(r)} ${k(r)} 0 0 1 ${k(i + iw)} ${k(i + r)}V${k(i + ih - r)}A${k(r)} ${k(r)} 0 0 1 ${k(i + iw - r)} ${k(i + ih)}H${k(i + r)}A${k(r)} ${k(r)} 0 0 1 ${k(i)} ${k(i + ih - r)}V${k(i + r)}A${k(r)} ${k(r)} 0 0 1 ${k(i + r)} ${k(i)}Z`;
  }
  if (el.shape === 'ellipse') { const rx = iw / 2, ry = ih / 2, cx = w / 2, cy = h / 2; return `M${k(cx - rx)} ${k(cy)}A${k(rx)} ${k(ry)} 0 1 1 ${k(cx + rx)} ${k(cy)}A${k(rx)} ${k(ry)} 0 1 1 ${k(cx - rx)} ${k(cy)}Z`; }
  if (el.shape === 'triangle') return `M${k(w / 2)} ${k(i)}L${k(w - i)} ${k(h - i)}L${k(i)} ${k(h - i)}Z`;
  if (el.shape === 'diamond') return `M${k(w / 2)} ${k(i)}L${k(w - i)} ${k(h / 2)}L${k(w / 2)} ${k(h - i)}L${k(i)} ${k(h / 2)}Z`;
  if (SHAPES[el.shape]) return translatePath(scalePath(SHAPES[el.shape].d, iw / 100, ih / 100), i);
  return '';
}
// przesunięcie ścieżki bezwzględnej o (i, i)
function translatePath(d, i) {
  const out = []; let cmd = '', args = [];
  const flush = () => {
    if (!cmd) return; const c = cmd.toUpperCase(); let s = cmd; const f = n => +n.toFixed(2);
    if (c === 'Z') { out.push('Z'); return; }
    if (c === 'H') s += args.map(a => f(a + i)).join(' ');
    else if (c === 'V') s += args.map(a => f(a + i)).join(' ');
    else if (c === 'A') { const a = []; for (let n = 0; n < args.length; n += 7) a.push(args[n], args[n + 1], args[n + 2], args[n + 3], args[n + 4], f(args[n + 5] + i), f(args[n + 6] + i)); s += a.join(' '); }
    else { const a = []; for (let n = 0; n < args.length; n += 2) a.push(f(args[n] + i), f(args[n + 1] + i)); s += a.join(' '); }
    out.push(s);
  };
  (d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || []).forEach(tk => { if (/[a-zA-Z]/.test(tk)) { flush(); cmd = tk; args = []; } else args.push(+tk); });
  flush(); return out.join('');
}
// nakładka animowanej ramki (kolorowy odcinek biegnący wzdłuż obrysu, jak w FlowyBoard); null = brak animacji
function frameFlow(el, w, h, sw, o = {}) {
  if (!flowOn(el) || o.snap) return "";
  const i = sw / 2, d = outlinePath(el, w, h, i); if (!d) return "";
  const dur = flowDur(el, pathLen(d, 2 * (w + h)), FLOW_MOVING.includes(el.flowKind || "run"));
  const fc = safeColor(el.flowColor, '#22d3ee'), fw = flowW(el, Math.max(2, sw || 2)), kind = el.flowKind || 'run', dir = el.flowDir || 'fwd', rep = flowRep(el);
  const fx = flowFx(el, d, fw, dur, kind); if (fx !== null) return fx;
  const base = `<path d="${d}" pathLength="100" fill="none" stroke="${fc}" stroke-width="${fw}" stroke-linecap="round" stroke-linejoin="round"`;
  const L = FLOW_LEN[el.flowLen] || 16, n = kind === 'multi' ? clamp(Math.round(+el.flowCount || 3), 1, 8) : 1, P = 100 / n, dash = Math.min(L, 90) / n;
  const vals = dir === 'rev' ? ['0', String(P)] : dir === 'pp' ? [P, 0, P] : [P, 0];
  const seg = (v, extra = '') => `${base} stroke-dasharray="${dash.toFixed(2)} ${(P - dash).toFixed(2)}"${extra}><animate attributeName="stroke-dashoffset" values="${v.join(';')}" dur="${dir === 'pp' ? dur * 2 : dur}s" ${flowBegin(el)} ${rep}${flowSpl(el, v.length)}/></path>`;
  if (kind === 'double') { const half = Math.min(L, 48) / 2, v = dir === 'rev' ? ['0', '50'] : dir === 'pp' ? ['50', '0', '50'] : ['50', '0']; return `${base} stroke-dasharray="${half.toFixed(2)} ${(50 - half).toFixed(2)}"><animate attributeName="stroke-dashoffset" values="${v.join(';')}" dur="${dir === 'pp' ? dur * 2 : dur}s" ${flowBegin(el)} ${rep}${flowSpl(el, v.length)}/></path>`; }
  return seg(vals);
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
      const i = sw / 2, k = `fill="${fill}" stroke="${sw ? col : 'none'}" stroke-width="${sw}"${dash} stroke-linejoin="round" stroke-linecap="round"`;
      let s;
      if (el.shape === 'ellipse') s = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${Math.max(0, w / 2 - i)}" ry="${Math.max(0, h / 2 - i)}" ${k}/>`;
      else if (el.shape === 'triangle') s = `<polygon points="${w / 2},${i} ${w - i},${h - i} ${i},${h - i}" ${k}/>`;
      else if (el.shape === 'diamond') s = `<polygon points="${w / 2},${i} ${w - i},${h / 2} ${w / 2},${h - i} ${i},${h / 2}" ${k}/>`;
      else if (SHAPES[el.shape]) s = `<svg x="${i}" y="${i}" width="${Math.max(1, w - sw)}" height="${Math.max(1, h - sw)}" viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible"><path d="${SHAPES[el.shape].d}"${SHAPES[el.shape].eo ? ' fill-rule="evenodd"' : ''} ${k} vector-effect="non-scaling-stroke"/></svg>`;
      else s = `<rect x="${i}" y="${i}" width="${Math.max(0, w - sw)}" height="${Math.max(0, h - sw)}" rx="${Math.min(+el.radius || 0, w / 2, h / 2)}" ${k}/>`;
      return wrap(svg(c.defs + s + frameFlow(el, w, h, sw, o)));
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
      return wrap(svg(c.defs + `<path d="${d}" fill="${fill}" stroke="${sw ? col : 'none'}" stroke-width="${sw}" stroke-linejoin="round"/>`) +
        `<div style="position:absolute;inset:0;box-sizing:border-box;display:flex;align-items:center;${textCss(el)}padding:4px 12px;white-space:pre-wrap;overflow:hidden;">${esc(el.label)}</div>`);
    }
  },
  inspector: (e, F) => F.text('Tekst', 'label', e.label)
});
PB.register('step', {
  name:'Krok', pl:'Numerowany znacznik kroku (adnotacja)', icon:'step',
  caps:{ ann:1, text:1, linkable:1 },
  defaults: { w:34, h:34, label:'1', bgColor:'#ef4444', stroke:'#ffffff', strokeWidth:2, textColor:'#ffffff', fontSize:18, fontWeight:'700', textAlign:'center', boxShadow:true },
  render(el, c) { const { attrs, base, bg, col, sw } = c;
    {
      return `<div${attrs} style="${base}display:flex;align-items:center;${textCss(el)}justify-content:center;background:${bg};border:${sw}px solid ${col};border-radius:50%;line-height:1;">${esc(el.label)}</div>`;
}
  },
  inspector: (e, F) => F.text('Tekst', 'label', e.label)
});
PB.register('pen', {
  name:'Pióro', pl:'Rysunek odręczny (adnotacja)', icon:'pen',
  caps:{ ann:1, editable:false },
  defaults: { w:80, h:30, pts:[[0,.5],[.25,0],[.5,.5],[.75,1],[1,.5]], stroke:'#ef4444', strokeWidth:4, dash:'solid' },
  render(el, c) { const { wrap, svg, w, h, sw, col, dash, o } = c;
    {
      const P = (el.pts || []).map(([a, b]) => [+(a * w).toFixed(1), +(b * h).toFixed(1)]);
      let d = '';
      if (P.length === 1) d = `M${P[0][0]} ${P[0][1]}h.01`;
      else if (el.poly && P.length > 1) d = 'M' + P.map(p => p.join(' ')).join('L');   // linia łamana: proste odcinki
      else if (P.length > 1) {
        d = `M${P[0][0]} ${P[0][1]}`;
        for (let i = 1; i < P.length - 1; i++) d += `Q${P[i][0]} ${P[i][1]} ${(P[i][0] + P[i + 1][0]) / 2} ${(P[i][1] + P[i + 1][1]) / 2}`;
        d += `L${P[P.length - 1][0]} ${P[P.length - 1][1]}`;
      }
      return wrap(svg(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${sw || 1}" stroke-linecap="round" stroke-linejoin="round"${dash}/>` + (d ? pathFlow(el, d, +sw || 1, o && o.snap) : "")));
    }
  }
});
PB.register('blur', {
  name:'Rozmycie', pl:'Rozmyty (zasłonięty) obszar', icon:'blur',
  caps:{ ann:1, editable:false },
  defaults: { w:160, h:44, mode:'gauss', power:100, radius:4, maskColor:'#000000' },
  render(el, c) { const { attrs, base } = c;
    {
      const fx = blurFx(el), mode = el.mode || 'gauss', pad = `box-sizing:content-box;padding:${BLUR_PAD}px;margin:-${BLUR_PAD}px;`;
      const bf = v => `backdrop-filter:blur(${v}px);-webkit-backdrop-filter:blur(${v}px);`;
      const noise = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/><feColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .6 0'/></filter><rect width='80' height='80' filter='url(%23n)'/></svg>")`;
      let st;
      if (mode === 'solid') st = `background:${el.maskColor || '#000'};`;
      else if (mode === 'pixel') st = `${bf(fx.r * .35)}background-image:linear-gradient(rgba(0,0,0,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(0,0,0,.12) 1px,transparent 1px);background-size:${fx.block}px ${fx.block}px;`;
      else if (mode === 'frost') st = `${bf(fx.r)}background-color:rgba(255,255,255,.35);background-image:${noise};`;
      else st = `${bf(fx.r)}background:rgba(128,128,128,.04);`;
      return `<div${attrs} style="${base}${pad}border-radius:${+el.radius || 0}px;${st}"></div>`;
    }
  }
});
