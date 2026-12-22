'use strict';
/* =====================================================================
   GRADIENTY – jedno źródło dla wypełnienia, liter i obrysu
   Wszędzie w programie gradient ma tę samą postać:
     { type, angle, cx, cy, r, rep, stops:[{ c, p, k }] }
   type – linear / radial / mirror / repeat, angle – stopnie jak w CSS (90 = w prawo), cx / cy / r – środek i promień (%),
   rep – liczba powtórzeń, stops – kolor, położenie (%) i opcjonalne powiązanie z kolorem projektu.
   Zapis w projekcie jest dwojaki, bo stare pliki muszą się otwierać: wypełnienie, litery, ramka, poświata i animacja to napis CSS (parseGradient / gradStr),
   a obrys – pola sg… elementu (gradOf / gradPut). Rysowanie w SVG jest wspólne (gradSvg).
   ===================================================================== */
const GRAD_TYPES = [['linear', 'Linearny'], ['radial', 'Radialny'], ['mirror', 'Lustrzany'], ['repeat', 'Powtarzany']];
const GRAD_MAX = 5;   // najwięcej kolorów w oknie wyboru
const GRAD_COLS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7'];   // kolory obrysu, których element nie ma zapisanych
const GRAD_PRESETS = [['Zachód słońca', ['#f97316', '#ec4899', '#8b5cf6']], ['Ocean', ['#06b6d4', '#3b82f6', '#1e3a8a']], ['Las', ['#bef264', '#22c55e', '#166534']],
  ['Złoto', ['#fde047', '#f59e0b', '#b45309']], ['Fiolet', ['#8b5cf6', '#ec4899']], ['Neon', ['#22d3ee', '#a855f7', '#ec4899']], ['Ogień', ['#fde047', '#f97316', '#dc2626']],
  ['Lód', ['#e0f2fe', '#7dd3fc', '#6366f1']], ['Noc', ['#1e293b', '#0f172a']], ['Poświata', ['#ffffff', '#93c5fd']], ['Tęcza', ['#ef4444', '#eab308', '#22c55e', '#3b82f6', '#a855f7']],
  ['Szarość', ['#f8fafc', '#64748b']]];
const GRAD_R = 70.71;   // promień do rogu prostokąta w % jego boków (√2 / 2)
const gradRound = v => Math.round(v * 10) / 10;
const gradEven = n => Array.from({ length:n }, (_, i) => gradRound(i / (n - 1) * 100));
const gradNew = (stops, o = {}) => ({ type:'linear', angle:90, cx:50, cy:50, r:100, rep:3, ...o, stops });
const gradCentered = g => g.cx === 50 && g.cy === 50 && g.r === 100;
const gradLast = g => g.stops[g.stops.length - 1].p || 100;

/* Gradienty CSS: parsujemy ściśle (tylko liczby, kolory #hex / nazwa / rgb() / hsl() i %), a na zewnątrz oddajemy
   WYŁĄCZNIE ponownie zbudowany z tych tokenów napis – nic z wejścia nie trafia do CSS / SVG bez walidacji. */
const GRAD_STOP = /^(#[0-9a-f]{3,8}|[a-z]+|(?:rgb|hsl)a?\([\d\s.,%/]+\))(?:\s+(-?\d+(?:\.\d+)?)%)?$/i;
function parseGradient(s) {
  const m = /^(repeating-)?(linear|radial)-gradient\(([\s\S]*)\)$/i.exec(String(s || '').trim()); if (!m) return null;
  const parts = []; let d = 0, cur = '';
  for (const ch of m[3]) { if (ch === '(') d++; if (ch === ')') d--; if (d < 0) return null; if (ch === ',' && d === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch; }
  if (d !== 0) return null; parts.push(cur.trim());
  const type = m[2].toLowerCase(), rpt = !!m[1], o = { type, angle:180 }; let i = 0;
  if (rpt && type === 'radial') return null;
  if (type === 'linear' && /^-?\d+(\.\d+)?deg$/i.test(parts[0])) { o.angle = parseFloat(parts[0]); i = 1; }
  else if (type === 'radial' && /^(circle|ellipse)$/i.test(parts[0])) i = 1;
  else if (type === 'radial') {
    const e = /^(\d+(?:\.\d+)?)% (\d+(?:\.\d+)?)% at (-?\d+(?:\.\d+)?)% (-?\d+(?:\.\d+)?)%$/i.exec(parts[0]);
    if (e) { if (e[1] !== e[2] || !+e[1]) return null; o.r = Math.round(+e[1] / GRAD_R * 100); o.cx = +e[3]; o.cy = +e[4]; i = 1; }
  }
  let stops = [];
  for (; i < parts.length; i++) { const sm = GRAD_STOP.exec(parts[i]); if (!sm) return null; stops.push({ c: sm[1], p: sm[2] == null ? null : clampN(parseFloat(sm[2]), 0, 100) }); }
  if (stops.length < 2 || stops.length > (rpt ? 16 : 8)) return null;
  stops.forEach((s, k) => { if (s.p == null) s.p = Math.round(k / (stops.length - 1) * 100); });
  if (rpt) {   // zapis z gradStr: pełna długość i kolory odbite od środka = lustrzany, krótszy odcinek = powtarzany
    const n = stops.length, last = stops[n - 1].p; if (!last) return null;
    if (last < 99.9) { o.type = 'repeat'; o.rep = clampN(Math.round(100 / last), 2, 20); stops.forEach(s => { s.p = gradRound(s.p * 100 / last); }); }
    else if (n % 2 === 0 && stops.every((s, k) => s.c === stops[n - 1 - k].c && Math.abs(s.p + stops[n - 1 - k].p - 100) < .1)) { o.type = 'mirror'; stops = stops.slice(0, n / 2).map(s => ({ c:s.c, p:gradRound(s.p * 2) })); }
  }
  o.angle = ((o.angle % 360) + 360) % 360;
  return stops.length < 2 ? null : gradNew(stops, o);
}
function gradStr(g, at = p => +p.toFixed(3) + '%') {   // at: zapis położenia punktu gradientu liniowego
  const list = l => l.map(s => `${s.c} ${g.type === 'radial' ? +s.p.toFixed(3) + '%' : at(s.p)}`).join(', ');
  if (g.type === 'radial') return `radial-gradient(${gradCentered(g) ? 'circle' : `${+(g.r * GRAD_R / 100).toFixed(2)}% ${+(g.r * GRAD_R / 100).toFixed(2)}% at ${g.cx}% ${g.cy}%`}, ${list(g.stops)})`;
  if (g.type === 'mirror') { const h = g.stops.map(s => ({ c:s.c, p:s.p / 2 })); return `repeating-linear-gradient(${g.angle}deg, ${list(h.concat(h.slice().reverse().map(s => ({ c:s.c, p:100 - s.p }))))})`; }
  if (g.type === 'repeat') { const k = 1 / gradLast(g) / g.rep * 100; return `repeating-linear-gradient(${g.angle}deg, ${list(g.stops.map(s => ({ c:s.c, p:s.p * k })))})`; }
  return `linear-gradient(${g.angle}deg, ${list(g.stops)})`;
}
/* Wycinek gradientu: jak gradient rozpięty na całym W × H wygląda w prostokącie { x, y, w, h }. Dzięki temu linie rysowane osobno w każdej komórce tabeli
   układają się w jeden ciągły gradient. Położenia są w procentach wycinka (mogą wypadać poza nim), więc przejście zostaje ciągłe także po rozciągnięciu tabeli na telefonie. */
function gradPart(g, W, H, b) {
  const f = v => +v.toFixed(2), pc = (v, all) => f(v / all * 100) + '%';
  if (g.type === 'radial') {
    const mid = gradCentered(g), k = g.r * GRAD_R / 10000, rx = mid ? Math.hypot(W, H) / 2 : W * k, ry = mid ? rx : H * k;
    return `radial-gradient(${pc(rx, b.w)} ${pc(ry, b.h)} at ${pc(g.cx / 100 * W - b.x, b.w)} ${pc(g.cy / 100 * H - b.y, b.h)}, ${g.stops.map(s => `${s.c} ${+s.p.toFixed(3)}%`).join(', ')})`;
  }
  const a = g.angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), len = (w, h) => Math.abs(w * dx) + Math.abs(h * dy), L = len(W, H);
  const l = len(b.w, b.h), off = l / 2 - (b.x + b.w / 2 - W / 2) * dx - (b.y + b.h / 2 - H / 2) * dy;
  return gradStr(g, p => pc((p / 100 - .5) * L + off, l));
}
const isGradient = c => !!parseGradient(c);

/* Gradient → definicja SVG. Bez „box” jednostką jest obwiednia rysowanego kształtu; box { x, y, w, h } daje współrzędne rysunku
   (linie i pióra: obwiednia poziomej linii ma zerową wysokość i gradient by zniknął). css – promień dokładnie jak w CSS. stop – własny zapis punktu. */
function gradSvg(g, id, { box, css, stop } = {}) {
  const f = v => +v.toFixed(box ? 2 : 4), k = g.type === 'repeat' ? 100 / gradLast(g) : 1;
  const stops = g.stops.map(s => { const p = +(s.p * k).toFixed(2); return stop ? stop(s.c, p) : `<stop offset="${p}%" stop-color="${s.c}"/>`; }).join('');
  if (g.type === 'radial') {
    const cx = g.cx / 100, cy = g.cy / 100, r = g.r / 100, R = GRAD_R / 100 * r;
    const at = !box ? `cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}"`
      : css && !gradCentered(g) ? `gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${f(box.x + cx * box.w)} ${f(box.y + cy * box.h)}) scale(${f(R * box.w)} ${f(R * box.h)})"`
      : `gradientUnits="userSpaceOnUse" cx="${f(box.x + cx * box.w)}" cy="${f(box.y + cy * box.h)}" r="${f((Math.hypot(box.w, box.h) / 2 || 1) * r)}"`;
    return `<radialGradient id="${id}" ${at}>${stops}</radialGradient>`;
  }
  // lustrzany to odbicie od środka (wektor o połowę krótszy), powtarzany – wektor długości jednego powtórzenia
  const a = g.angle * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), part = g.type === 'mirror' ? .5 : g.type === 'repeat' ? 1 / g.rep : 1;
  const L = box ? Math.abs(box.w * dx) + Math.abs(box.h * dy) || 1 : 1, mx = box ? box.x + box.w / 2 : .5, my = box ? box.y + box.h / 2 : .5, x1 = mx - dx * L / 2, y1 = my - dy * L / 2;
  const spread = g.type === 'mirror' ? ' spreadMethod="reflect"' : g.type === 'repeat' ? ' spreadMethod="repeat"' : '';
  return `<linearGradient id="${id}"${box ? ' gradientUnits="userSpaceOnUse"' : ''} x1="${f(x1)}" y1="${f(y1)}" x2="${f(x1 + dx * L * part)}" y2="${f(y1 + dy * L * part)}"${spread}>${stops}</linearGradient>`;
}
/* wypełnienie kształtu: napis CSS → { fill, defs } z unikalnym id, żeby działało także w SVG / PNG */
function svgGradient(c, id) {
  const g = parseGradient(c); if (!g) return null;
  const sid = String(id).replace(/[^\w-]/g, '_');
  return { fill:`url(#${sid})`, defs:`<defs>${gradSvg(g, sid)}</defs>` };
}

/* ---------- gradient obrysu: pola sg… elementu ---------- */
function gradOf(el) {
  const n = Math.round(fxNum(el.sgN, 2, GRAD_MAX, 2)), col = safeColor(el.stroke, GRAD_COLS[0]), P = Array.isArray(el.sgP) && el.sgP.length === n && el.sgP.every(Number.isFinite) ? el.sgP.map(p => clampN(p, 0, 100)) : gradEven(n);
  let stops = P.map((p, i) => ({ c:safeColor(el['sgC' + (i + 1)], i ? GRAD_COLS[i] : col), p, k:(el.clr || {})['sgC' + (i + 1)] || '' }));
  if (el.sgRev) stops = stops.reverse().map(s => ({ ...s, p:gradRound(100 - s.p) }));
  return gradNew(stops, { type:GRAD_TYPES.some(t => t[0] === el.sgType) ? el.sgType : 'linear', angle:(fxNum(el.sgAngle, -360, 360, 0) + 450) % 360,   // sgAngle liczy kąt od kierunku w prawo
    cx:fxNum(el.sgCx, -50, 150, 50), cy:fxNum(el.sgCy, -50, 150, 50), r:fxNum(el.sgR, 5, 300, 100), rep:Math.round(fxNum(el.sgRep, 2, 20, 3)) });
}
function gradPut(el, g) {
  clrCut(el, k => k === 'stroke' || /^sgC\d$/.test(k));
  const a = (g.angle + 270) % 360, P = g.stops.map(s => s.p);
  Object.assign(el, { sgOn:true, sgType:g.type, sgN:P.length, sgAngle:a > 180 ? a - 360 : a, sgCx:g.cx, sgCy:g.cy, sgR:g.r, sgRep:g.rep, sgRev:false });
  g.stops.forEach((s, i) => { el['sgC' + (i + 1)] = s.c; if (s.k) clrTie(el, 'sgC' + (i + 1), s.k); });
  if (String(P) === String(gradEven(P.length))) delete el.sgP; else el.sgP = P;
}
/* Obrys z gradientem: { defs, paint } – paint to wartość atrybutu stroke. bbox = true dla kształtów (jednostki obwiedni), false dla linii, piór i wymiarów. */
function strokePaint(el, w, h, bbox) {
  if (!el.sgOn) return { defs:'', paint:safeColor(el.stroke, GRAD_COLS[0]) };
  const id = fxId(el) + 'g';
  return { defs:`<defs>${gradSvg(gradOf(el), id, bbox ? {} : { box:{ x:0, y:0, w, h } })}</defs>`, paint:`url(#${id})` };
}
