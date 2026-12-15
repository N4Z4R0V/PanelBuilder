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
