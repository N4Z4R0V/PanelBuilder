'use strict';
/* =====================================================================
   PanelBuilder – silnik animacji przepływu (SMIL): prędkość, czas obiegu, efekty ścieżek i ramek.
   Wspólny dla linii, strzałek, linii łamanej, kształtów i kontenerów (używa go annotations.js i basic.js).
   ===================================================================== */
// czas jednego obiegu animacji przepływu (s) + tryby (rodzaj, kierunek, długość odcinka, liczba, grubość, wygładzanie, opóźnienie, jednokrotnie)
// prędkość animacji: liczba 1–100 (stała prędkość w px/s dla trybów biegnących – duży i mały element animują się tak samo szybko); dawne nazwy zachowane dla starych projektów
const FLOW_LEGACY = { vslow:12, slow:25, normal:50, fast:75, vfast:100 };
const FLOW_MOVING = ["run", "multi", "double", "draw", "dot", "dots", "comet", "arrows", "dash"];
const flowOn = el => !!el.anim && el.anim !== "off";
// zrzut bez animacji (PNG, SVG, schowek); o.animT = zrzut klatki animacji (animowany GIF) – wtedy animacja jest generowana i zatrzymywana w chwili animT (smilFreeze)
const flowStill = o => !!(o && o.snap && o.animT == null);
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
// końcówki odcinka animacji: zaokrąglone (domyślnie) albo proste (ucięte prostopadle, jak „butt” w programach graficznych)
const flowCap = el => el.flowCap === 'butt' ? 'butt' : 'round';
// join – łączenie na narożnikach: 'round' (linie, zaokrąglone kształty), 'miter' (ostre narożniki, zwykły limit szpica), 'exact' (miter bez limitu – dokładna linia środkowa wielokąta)
const flowJoin = j => j === 'exact' ? 'miter" stroke-miterlimit="1000' : j === 'miter' ? 'miter' : 'round';
function flowFx(el, d, fw, dur, kind, join = 'round', fc = flowPaint(el, 0, 0, kind).c) {
  const fc2 = safeColor(el.flowColor2, '#a855f7'), rep = flowRep(el), bg = flowBegin(el), dir = el.flowDir || 'fwd';
  const id = 'gf' + String(el.id || 'x').replace(/\W/g, ''), jn = flowJoin(join);
  const P = (extra = '', w = fw, c = fc) => `<path d="${d}" pathLength="100" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${flowCap(el)}" stroke-linejoin="${jn}"${extra}`;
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
/* Kolor animacji: zwykły albo gradient. Odcinki, kreski i całe obrysy – gradient rozpięty na całym elemencie, więc odcinek zmienia barwę w biegu;
   kropki i strzałki – gradient w każdej z nich (jadą po ścieżce razem ze swoim układem współrzędnych). „Zmiana koloru” zna tylko zwykłe kolory. */
function flowPaint(el, w, h, kind) {
  const g = parseGradient(el.flowColor); if (!g) return { c:safeColor(el.flowColor, '#22d3ee'), defs:'' };
  if (!w || kind === 'color' || kind === 'rainbow') return { c:g.stops[0].c, defs:'' };
  const id = fxId(el) + 'w';
  return { c:`url(#${id})`, defs:`<defs>${gradSvg(g, id, ['dot', 'dots', 'comet', 'arrows'].includes(kind) ? {} : { box:{ x:0, y:0, w, h } })}</defs>` };
}
/* Osoby, które wyłączyły animacje w systemie, widzą zapisaną stronę bez ruchu – tak samo jak PNG i PDF: znika sama nakładka, a linia lub ramka zostaje.
   Wystarcza reguła CSS, więc działa też tam, gdzie strona nie dopuszcza skryptów. */
const flowWrap = s => s ? `<g data-pbflow>${s}</g>` : '';
const flowCss = (R = '') => (elements.some(e => e.type === 'blur' && !isOut(e)) ? `\n@media print{${coverCss(R)}}` : '') + (elements.some(e => flowOn(e) && !isOut(e) && inPanel(e)) ? `\n@media (prefers-reduced-motion:reduce){${R}[data-pbflow]{display:none}}` : '');
// animacja przepływu wzdłuż dowolnej ścieżki d (linie, łączniki, linia łamana) – zwraca znaczniki SVG
function pathFlow(el, d, sw, snap) {
  let flow = '';
  const dur = flowOn(el) ? flowDur(el, pathLen(d, 300), FLOW_MOVING.includes(el.flowKind || "dot")) : 0;
  if (dur && !snap) {   // animacja przepływu wzdłuż ścieżki (SMIL – działa bez JS, także w trybie Podgląd i w eksporcie)
    const dir = el.flowDir || 'fwd', kind = el.flowKind || 'dot', rep = flowRep(el), paint = flowPaint(el, Math.max(1, +el.w || 1), Math.max(1, +el.h || 1), kind), fc = paint.c;
    const fw = flowW(el, Math.max(2, sw)), r = +el.flowThick > 0 ? Math.max(.5, +el.flowThick / 2) : flowW(el, Math.max(3.5, sw * 1.25)), n = clamp(Math.round(+el.flowCount || 3), 1, 8);
    const mot = (off, extra = '') => {
      const kp = dir === 'rev' ? '1;0' : dir === 'pp' ? '0;1;0' : '0;1', kt = dir === 'pp' ? '0;.5;1' : '0;1', dd = dir === 'pp' ? dur * 2 : dur;
      const sp = el.flowEase === 'ease' ? ` calcMode="spline" keySplines="${Array(kt.split(';').length - 1).fill('.45 0 .55 1').join(';')}"` : ' calcMode="linear"';
      return `<animateMotion dur="${dd}s" ${flowBegin(el, off)} ${rep} path="${d}"${sp} keyPoints="${kp}" keyTimes="${kt}"${extra}/>`;
    };
    const dotAt = (off, rad = r, op = 1) => `<circle r="${rad.toFixed(1)}" fill="${fc}" stroke="${safeColor(el.flowStroke, "#ffffff")}" stroke-width="1.5" opacity="${op}">${mot(off)}</circle>`;
    const fx = flowFx(el, d, fw, dur, kind, 'round', fc);
    if (fx !== null) flow = fx;
    else if (kind === 'dots') flow = Array.from({ length:n }, (_, i) => dotAt(-(dur * i / n))).join('');
    else if (kind === 'comet') flow = Array.from({ length:6 }, (_, i) => dotAt(i * dur * .018, r * (1 - i * .13), 1 - i * .16)).reverse().join('');
    else if (kind === 'arrows') {
      const s = +el.flowThick > 0 ? Math.max(3, +el.flowThick * .9) : Math.max(5, sw * 1.6), asw = +el.flowThick > 0 ? Math.max(1.5, +el.flowThick * .3) : Math.max(2, sw * .7);
      flow = Array.from({ length:n }, (_, i) => `<path d="M${-s} ${-s * .8}L${s * .6} 0L${-s} ${s * .8}" fill="none" stroke="${fc}" stroke-width="${asw.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round">${mot(-(dur * i / n), dir === 'rev' ? ' rotate="auto-reverse"' : ' rotate="auto"')}</path>`).join('');
    } else if (kind === 'dash') {
      const a = Math.max(6, sw * 2), g = Math.max(6, sw * 2.5), v = flowVals(dir, 0, -(a + g));
      flow = `<path d="${d}" fill="none" stroke="${fc}" stroke-width="${fw}" stroke-linecap="${flowCap(el)}" stroke-dasharray="${a} ${g}"><animate attributeName="stroke-dashoffset" values="${v.join(';')}" dur="${(dir === 'pp' ? dur / 3 : dur / 6).toFixed(2)}s" ${flowBegin(el)} ${rep}/></path>`;
    } else flow = dotAt(0);
    flow = flowWrap(paint.defs + flow);
  }
  return flow;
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
    const r = +el.radius > 0 ? Math.min(Math.max(0, +el.radius - i), iw / 2, ih / 2) : 0;   // zaokrąglenie = promień zewnętrzny (CSS) → linia środkowa ramki ma promień o pół grubości mniejszy; ostre rogi zostają ostre także przy i < 0 (na zewnątrz)
    if (r < .01) return `M${k(i)} ${k(i)}H${k(i + iw)}V${k(i + ih)}H${k(i)}Z`;   // ostre narożniki: bez łuków o zerowym promieniu (inaczej łączenie na rogu nie działa)
    return `M${k(i + r)} ${k(i)}H${k(i + iw - r)}A${k(r)} ${k(r)} 0 0 1 ${k(i + iw)} ${k(i + r)}V${k(i + ih - r)}A${k(r)} ${k(r)} 0 0 1 ${k(i + iw - r)} ${k(i + ih)}H${k(i + r)}A${k(r)} ${k(r)} 0 0 1 ${k(i)} ${k(i + ih - r)}V${k(i + r)}A${k(r)} ${k(r)} 0 0 1 ${k(i + r)} ${k(i)}Z`;
  }
  if (el.shape === 'ellipse') { const rx = iw / 2, ry = ih / 2, cx = w / 2, cy = h / 2; return `M${k(cx - rx)} ${k(cy)}A${k(rx)} ${k(ry)} 0 1 1 ${k(cx + rx)} ${k(cy)}A${k(rx)} ${k(ry)} 0 1 1 ${k(cx - rx)} ${k(cy)}Z`; }
  if (el.shape === 'triangle') return `M${k(w / 2)} ${k(i)}L${k(w - i)} ${k(h - i)}L${k(i)} ${k(h - i)}Z`;
  if (el.shape === 'diamond') return `M${k(w / 2)} ${k(i)}L${k(w - i)} ${k(h / 2)}L${k(w / 2)} ${k(h - i)}L${k(i)} ${k(h / 2)}Z`;
  if (SHAPES[el.shape]) return translatePath(scalePath(shapeD(el), iw / 100, ih / 100), i);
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
// sw – grubość obrysu (już ograniczona do kształtu); pathAt(t) – dokładny obrys przesunięty o t od krawędzi zewnętrznej (kształty wielokątne), inaczej outlinePath.
// Ostre narożniki: łączenie „miter” – odcinek przechodzący przez róg wypełnia go aż do samego narożnika. Kształty wielokątne mają dokładne ścieżki
// równoległe do krawędzi, więc szpic trafia dokładnie w róg (bez limitu); kontener i własne kształty – miter ze zwykłym limitem, tak jak rysowany jest sam obrys.
/* Położenie efektu (flowAlign, jak wyrównanie obrysu w programach graficznych) – gdy efekt jest grubszy od obrysu, cała ścieżka animacji przesuwa się tak, by odcinek był w całości widoczny:
   center (domyślnie) – środek efektu na środku obrysu, rośnie w obie strony; inside – zewnętrzna krawędź efektu na krawędzi kształtu, rośnie do środka;
   outside – wewnętrzna krawędź efektu na wewnętrznej krawędzi obrysu, rośnie na zewnątrz (nie zasłania wnętrza kształtu).
   Efekt nie grubszy od obrysu leży na środku obrysu we wszystkich trzech. „Poświata” – zawsze na środku. */
const flowInset = (a, s, fw) => fw <= s ? s / 2 : a === 'inside' ? fw / 2 : a === 'outside' ? s - fw / 2 : s / 2;
function frameFlow(el, w, h, sw, o = {}, pathAt = null) {
  if (!flowOn(el) || flowStill(o)) return "";
  sw = Math.min(Math.max(0, sw), Math.min(w, h) / 2);
  const kind = el.flowKind || 'run', paint = flowPaint(el, w, h, kind), fc = paint.c, fw = flowW(el, Math.max(2, sw || 2)), dir = el.flowDir || 'fwd', rep = flowRep(el);
  const a = kind === 'glow' ? 'center' : el.flowAlign, at = t => pathAt ? pathAt(t) : outlinePath(el, w, h, t);
  const d = at(flowInset(a, sw, fw)); if (!d) return "";
  const dur = flowDur(el, pathLen(d, 2 * (w + h)), FLOW_MOVING.includes(kind));
  const join = pathAt ? 'exact' : +el.radius > 0 ? 'round' : 'miter';
  const wrap = body => flowWrap(paint.defs + (a === 'inside' && fw > sw ? flowInsideMask(el, body, at(sw / 2), sw, join) : body));
  const fx = flowFx(el, d, fw, dur, kind, join, fc); if (fx !== null) return wrap(fx);
  const base = `<path d="${d}" pathLength="100" fill="none" stroke="${fc}" stroke-width="${fw}" stroke-linecap="${flowCap(el)}" stroke-linejoin="${flowJoin(join)}"`;
  const L = FLOW_LEN[el.flowLen] || 16, n = kind === 'multi' ? clamp(Math.round(+el.flowCount || 3), 1, 8) : 1, P = 100 / n, dash = Math.min(L, 90) / n;
  const vals = dir === 'rev' ? ['0', String(P)] : dir === 'pp' ? [P, 0, P] : [P, 0];
  const seg = (v, extra = '') => `${base} stroke-dasharray="${dash.toFixed(2)} ${(P - dash).toFixed(2)}"${extra}><animate attributeName="stroke-dashoffset" values="${v.join(';')}" dur="${dir === 'pp' ? dur * 2 : dur}s" ${flowBegin(el)} ${rep}${flowSpl(el, v.length)}/></path>`;
  if (kind === 'double') { const half = Math.min(L, 48) / 2, v = dir === 'rev' ? ['0', '50'] : dir === 'pp' ? ['50', '0', '50'] : ['50', '0']; return wrap(`${base} stroke-dasharray="${half.toFixed(2)} ${(50 - half).toFixed(2)}"><animate attributeName="stroke-dashoffset" values="${v.join(';')}" dur="${dir === 'pp' ? dur * 2 : dur}s" ${flowBegin(el)} ${rep}${flowSpl(el, v.length)}/></path>`); }
  return wrap(seg(vals));
}
/* „Do wewnątrz”: efekt grubszy niż sam kształt (np. 200 px w małym trójkącie) nie może wyjść poza kształt – maska = wnętrze kształtu (linia środkowa obrysu dm wypełniona
   + pas obrysu sw wokół niej); działa dla każdego kształtu (wielokąty, elipsa, kontener, własne kształty) */
function flowInsideMask(el, body, dm, sw, join) {
  const id = 'fm' + String(el.id || 'x').replace(/\W/g, ''), eo = el.type !== 'box' && SHAPES[el.shape] && SHAPES[el.shape].eo ? ' fill-rule="evenodd"' : '', B = 'x="-10000" y="-10000" width="20000" height="20000"';
  return `<defs><mask id="${id}" maskUnits="userSpaceOnUse" ${B}><path d="${dm}" fill="#fff"${eo}/><path d="${dm}" fill="none" stroke="#fff" stroke-width="${sw}" stroke-linejoin="${flowJoin(join)}"/></mask></defs><g mask="url(#${id})">${body}</g>`;
}

/* =====================================================================
   Klatki animacji (animowany GIF): stan animacji SMIL w chwili t zapisany na stałe w atrybutach.
   Obraz SVG wczytany do <img> / canvas pokazuje tylko stan początkowy, więc każdą klatkę „zamrażamy” sami.
   ===================================================================== */
const smilSec = s => { s = String(s || '0').trim(); return s.endsWith('ms') ? (parseFloat(s) || 0) / 1000 : parseFloat(s) || 0; };
// wszystkie <animate> i <animateMotion> w drzewie (localName – elementy SVG w dokumencie HTML)
const smilNodes = root => [...root.getElementsByTagName('*')].filter(n => n.localName === 'animate' || n.localName === 'animateMotion');
// krzywa łagodna (keySplines): y dla x na krzywej Béziera (0,0)–(x1,y1)–(x2,y2)–(1,1)
function smilBez(x1, y1, x2, y2, x) {
  const B = (a, b, s) => 3 * a * s * (1 - s) * (1 - s) + 3 * b * s * s * (1 - s) + s * s * s;
  let lo = 0, hi = 1, s = x; for (let i = 0; i < 24; i++) { s = (lo + hi) / 2; if (B(x1, x2, s) < x) lo = s; else hi = s; }
  return B(y1, y2, s);
}
// wartość pośrednia: liczby, kolory #rgb / #rrggbb; inne – skokowo
function smilLerp(a, b, u) {
  const hx = s => { s = s.replace('#', ''); if (s.length === 3) s = s.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)); };
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(a) && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(b)) { const A = hx(a), C = hx(b); return '#' + A.map((v, i) => Math.round(v + (C[i] - v) * u).toString(16).padStart(2, '0')).join(''); }
  const x = parseFloat(a), y = parseFloat(b); return isFinite(x) && isFinite(y) ? String(+(x + (y - x) * u).toFixed(4)) : u < .5 ? a : b;
}
// wartość animacji w chwili p (0–1 obiegu) wg values / keyTimes / calcMode / keySplines
function smilAt(vals, p, mode, kt, ks) {
  const n = vals.length; if (n < 2) return vals[0];
  const K = kt ? kt.split(';').map(Number) : vals.map((_, i) => mode === 'discrete' ? i / n : i / (n - 1));
  if (mode === 'discrete') { let i = 0; for (let j = 0; j < n; j++) if (K[j] <= p) i = j; return vals[i]; }
  let i = 0; while (i < n - 2 && p >= K[i + 1]) i++;
  let u = K[i + 1] > K[i] ? clamp((p - K[i]) / (K[i + 1] - K[i]), 0, 1) : 1;
  if (mode === 'spline' && ks) { const s = (ks.split(';')[i] || '').trim().split(/[\s,]+/).map(Number); if (s.length === 4) u = smilBez(s[0], s[1], s[2], s[3], u); }
  return smilLerp(vals[i], vals[i + 1], u);
}
/* Zatrzymuje animacje w drzewie root w chwili t (s). T > 0 = długość pętli GIF-a: czas obiegu każdej powtarzanej animacji jest lekko dopasowany
   (T / liczba całych obiegów), żeby ostatnia klatka płynnie przechodziła w pierwszą. */
function smilFreeze(root, t, T) {
  for (const a of smilNodes(root)) {
    const par = a.parentNode, motion = a.localName === 'animateMotion', once = a.getAttribute('repeatCount') !== 'indefinite';
    let dur = smilSec(a.getAttribute('dur')), begin = smilSec(a.getAttribute('begin'));
    if (T > 0 && !once && dur > 0) { const d2 = T / Math.max(1, Math.round(T / dur)); begin *= d2 / dur; dur = d2; }
    const lt = t - begin, p = lt < 0 || !(dur > 0) ? null : once && lt >= dur ? (a.getAttribute('fill') === 'freeze' ? 1 : null) : (lt % dur) / dur;
    a.remove();
    if (p === null || !par) continue;
    const vals = (motion ? a.getAttribute('keyPoints') || '0;1' : a.getAttribute('values') || '').split(';').map(s => s.trim());
    const v = smilAt(vals, p, a.getAttribute('calcMode'), a.getAttribute('keyTimes'), a.getAttribute('keySplines'));
    if (!motion) { par.setAttribute(a.getAttribute('attributeName'), v); continue; }
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', a.getAttribute('path') || '');
    const L = path.getTotalLength(), l = clamp(+v || 0, 0, 1) * L, q = path.getPointAtLength(l), rot = a.getAttribute('rotate');
    let ang = 0;
    if (rot === 'auto' || rot === 'auto-reverse') { const q1 = path.getPointAtLength(Math.max(0, l - .5)), q2 = path.getPointAtLength(Math.min(L, l + .5)); ang = Math.atan2(q2.y - q1.y, q2.x - q1.x) * 180 / Math.PI + (rot === 'auto-reverse' ? 180 : 0); }
    par.setAttribute('transform', `translate(${+q.x.toFixed(2)} ${+q.y.toFixed(2)})${ang ? ` rotate(${+ang.toFixed(2)})` : ''}`);
  }
}
/* Długość pętli animowanego GIF-a (s) dla animacji w drzewie root: krótka pętla, w której każda powtarzana animacja wykonuje całe obiegi
   (najwyżej ok. 3% zmiany prędkości), najwyżej 10 s; animacje jednokrotne – do końca. 0 = brak animacji. */
function smilCycle(root) {
  const rep = [], ends = [];
  smilNodes(root).forEach(a => { const d = smilSec(a.getAttribute('dur')); if (!(d > 0)) return; if (a.getAttribute('repeatCount') === 'indefinite') rep.push(+d.toFixed(3)); else ends.push(smilSec(a.getAttribute('begin')) + d); });
  const ds = [...new Set(rep)]; let best = null;
  ds.forEach(d => { for (let k = 1; k === 1 || k * d <= 10; k++) {
    const T = k * d, err = Math.max(...ds.map(x => Math.abs(Math.max(1, Math.round(T / x)) * x / T - 1)));
    const score = err + T / 100; if (!best || score < best.score) best = { T, score };
  } });
  return Math.min(20, Math.max(best ? best.T : 0, ends.length ? Math.max(...ends) + .5 : 0));
}
