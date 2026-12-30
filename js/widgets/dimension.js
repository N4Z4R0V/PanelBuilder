'use strict';
/* =====================================================================
   WYMIAR (rysunek techniczny): linia wymiarowa z grotami, liniami pomocniczymi i liczbą liczoną z długości odcinka.
   Element działa jak linia (dwa końce, uchwyty, przyciąganie do krawędzi elementów przy rysowaniu). Skala rysunku (panel.drawScale)
   zamienia piksele na jednostki: „1:1” = papier w rzeczywistym rozmiarze (96 DPI, 1 px = 0,2646 mm), „1:5” = rysunek pomniejszony 5×.
   ===================================================================== */
const DRAW_SCALES = ['1:1', '1:2', '1:5', '1:10', '1:20', '1:50', '1:100', '2:1', '5:1', '10:1'];
/* ile jednostek (mm) przypada na 1 px panelu; brak skali = 1 px = 1 jednostka */
function dimUnitsPerPx() {
  const m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(String(panel.drawScale || ''));
  return m ? (25.4 / 96) * (+m[2] / +m[1]) : 1;
}
function dimLength(el) { const [x1, y1, x2, y2] = lineEnds(el); return Math.hypot(x2 - x1, y2 - y1); }
function dimValue(el) {
  const dec = clamp(Math.round(+el.dec) || 0, 0, 4), v = dimLength(el) * dimUnitsPerPx() * (el.type === 'dimrad' && el.dia ? 2 : 1);
  try { return v.toLocaleString(panelLoc(), { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: false }); } catch (_) { return v.toFixed(dec); }
}
/* tekst wymiaru: własny (wpisany) albo zmierzony, z przedrostkiem (⌀, R), jednostką i tolerancją */
function dimText(el) {
  const base = String(el.text || '').trim() || dimValue(el);
  return [String(el.prefix || (el.type === 'dimrad' ? (el.dia ? '⌀' : 'R') : '')) + base + String(el.unit || ''), String(el.tol || '').trim()].filter(Boolean).join(' ');
}
/* punkty charakterystyczne elementów: narożniki, środki krawędzi i środek (elipsa: środek i 4 punkty na obwodzie), końce i środek linii */
function dimPoints(ignore) {
  const P = [];
  elements.forEach(e => {
    if (e === ignore || e.type === 'pen' || isHid(e)) return;
    if (isLine(e)) { if (e.type !== 'line') return; const [x1, y1, x2, y2] = lineEnds(e); P.push([x1, y1], [(x1 + x2) / 2, (y1 + y2) / 2], [x2, y2]); return; }   // do linii się przyciąga, ale nie kotwiczy
    const xs = [e.x, e.x + e.w / 2, e.x + e.w], ys = [e.y, e.y + e.h / 2, e.y + e.h], ell = e.type === 'shape' && e.shape === 'ellipse';
    xs.forEach((x, i) => ys.forEach((y, j) => { if (!ell || i === 1 || j === 1) P.push([x, y, e, (x - e.x) / Math.max(1, e.w), (y - e.y) / Math.max(1, e.h)]); }));
  });
  return P;
}
function dimNearPoint(px, py, ignore) {
  const R = 10 / (ui.zoom || 1); let best = null, bd = R;
  dimPoints(ignore).forEach(p => { const d = Math.hypot(p[0] - px, p[1] - py); if (d < bd) { bd = d; best = p; } });
  return best;
}
/* widoczne punkty przyciągania przy narzędziach rysowania i podczas przeciągania końców: kółka wokół kursora, najbliższy podświetlony */
const DIM_TOOLS = ['dim', 'dimang', 'dimrad'];
const SNAP_TOOLS = [...DIM_TOOLS, 'line', 'arrow', 'elbow', 'scurve', 'poly', 'spline', 'rect', 'ellipse', 'shapes'];
function dimDots(px, py, ignore) {
  const z = ui.zoom || 1, s = 9 / z, near = 150 / z, act = dimNearPoint(px, py, ignore);
  let h = board.querySelector('#snapdots');
  if (!h) { h = document.createElement('div'); h.id = 'snapdots'; h.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:99999'; board.appendChild(h); }
  h.innerHTML = dimPoints(ignore).filter(p => Math.hypot(p[0] - px, p[1] - py) < near).map(p => {
    const on = act && act[0] === p[0] && act[1] === p[1], k = on ? 1.5 : 1;
    return `<i style="position:absolute;left:${p[0] - s * k / 2}px;top:${p[1] - s * k / 2}px;width:${s * k}px;height:${s * k}px;box-sizing:border-box;border:${1.5 / z}px solid ${on ? '#ea580c' : '#2563eb'};border-radius:50%;background:${on ? '#fb923c' : '#fff'}"></i>`;
  }).join('');
}
function dimDotsOff() { const h = board.querySelector('#snapdots'); if (h) h.remove(); }
/* przyciąganie: najpierw konkretny punkt (narożnik, środek, koniec linii) z kotwicą {id, u, v}; dla wymiarów także osie (osobno X i Y) */
function snapPt(tool, px, py, ignore) {
  const np = dimNearPoint(px, py, ignore);
  if (np) return { p:[np[0], np[1]], a: np[2] ? { id:np[2].id, u:+np[3].toFixed(5), v:+np[4].toFixed(5) } : null };
  return { p: DIM_TOOLS.includes(tool) ? dimAxisSnap(px, py, ignore) : [px, py], a:null };
}
function dimSnap(px, py, ignore) { return snapPt('dim', px, py, ignore).p; }
function dimAxisSnap(px, py, ignore) {
  const R = 7 / (ui.zoom || 1); let bx = null, by = null, dx = R, dy = R;
  elements.forEach(e => {
    if (e === ignore || e.type === 'pen' || isHid(e)) return;
    let xs, ys;
    if (isLine(e)) {   // osie i linie pomocnicze (zwykła „Linia”): końce i środek; osie pionowa / pozioma dają swoją współrzędną
      if (e.type !== 'line') return;
      const [x1, y1, x2, y2] = lineEnds(e); xs = [x1, (x1 + x2) / 2, x2]; ys = [y1, (y1 + y2) / 2, y2];
    } else { xs = [e.x, e.x + e.w / 2, e.x + e.w]; ys = [e.y, e.y + e.h / 2, e.y + e.h]; }
    xs.forEach(x => { if (Math.abs(x - px) < dx) { dx = Math.abs(x - px); bx = x; } });
    ys.forEach(y => { if (Math.abs(y - py) < dy) { dy = Math.abs(y - py); by = y; } });
  });
  return [bx === null ? px : bx, by === null ? py : by];
}
/* kotwice końców linii / wymiaru: k = 0 początek, 1 koniec, 2 trzeci punkt kąta */
function setAnchor(el, k, a) {
  el.an = (el.an || []).filter(x => x.k !== k);
  if (a) el.an.push({ k, ...a });
  if (!el.an.length) delete el.an;
}
/* ---------- Kąt z trzech punktów: wierzchołek, koniec ramienia 1, trzeci punkt (ruchomy za kursorem tuż po narysowaniu) ---------- */
function setP3(el, pt, a) { el.q3x = Math.round(pt[0] - el.x); el.q3y = Math.round(pt[1] - el.y); setAnchor(el, 2, a); }
function afterDrawDim(d, el) {   // wywołane z finishDraw po narysowaniu elementu
  if (el && isLine(el)) {
    const an = []; if (d.a0) an.push({ k:0, ...d.a0 }); if (d.a1) an.push({ k:1, ...d.a1 });
    if (an.length) el.an = an;
  } else if (el && el.type === 'shape' && d.a0) {   // figura narysowana od punktu innej figury: przykleja się do niej
    el.an = [{ ...d.a0, bu:clamp((d.ox - el.x) / Math.max(1, el.w), 0, 1), bv:clamp((d.oy - el.y) / Math.max(1, el.h), 0, 1) }];
  }
  if (el && el.type === 'dimang') {
    const [x1, y1, x2, y2] = lineEnds(el), L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 3;
    setP3(el, [x1 + Math.cos(a) * L, y1 + Math.sin(a) * L], null); ui.third = el.id;
    toast('Wskaż trzeci punkt kąta (klik) – drugie ramię');
  }
}
function finishThird() { ui.third = null; dimDotsOff(); commit(); refresh(); }
document.addEventListener('pointerdown', e => {
  if (!ui.third) return;
  if (!area.contains(e.target) || e.button !== 0) { finishThird(); return; }
  e.preventDefault(); e.stopPropagation(); finishThird();
}, true);
document.addEventListener('keydown', e => { if (ui.third && e.key === 'Escape') finishThird(); }, true);
document.addEventListener('pointermove', e => {
  if (ui.third) {   // trzeci punkt kąta podąża za kursorem i przyciąga się do punktów
    const el = byId(ui.third); if (!el) { ui.third = null; return; }
    const p = toPanel(e), s = e.altKey ? { p:[p.x, p.y], a:null } : snapPt('dimang', p.x, p.y, el);
    setP3(el, s.p, s.a); refreshEl(el); if (!e.altKey) dimDots(p.x, p.y, el); return;
  }
  const handle = drag && drag.mode === 'resize' && ['p1', 'p2', 'p3'].includes(drag.dir);
  if (e.altKey || !(SNAP_TOOLS.includes(ui.tool) || handle)) { dimDotsOff(); return; }
  if (!area.contains(e.target) && !drag) return;
  const p = toPanel(e); dimDots(p.x, p.y, drag && drag.mode === 'draw' ? drag.el : handle ? drag.items[0].el : ui.poly ? ui.poly.el : null);
});
area.addEventListener('pointerleave', () => { if (!ui.third) dimDotsOff(); });
document.addEventListener('pointerup', () => { if (!ui.third && !SNAP_TOOLS.includes(ui.tool)) dimDotsOff(); });
PB.register('dim', {
  name:'Wymiar', pl:'Wymiar (linia wymiarowa z liczbą)', icon:'dim',
  caps:{ ann:1, editable:false },
  defaults: { w:200, h:20, fx:false, fy:false, stroke:'#111827', strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:40, ah:10, side:1, dec:0 },
  acts: ['dimflip'],
  onAction(els, act) { if (act === 'dimflip') els.forEach(x => { x.side = x.side === -1 ? 1 : -1; }); },
  render(el, c) {
    const { wrap, svg, sw } = c, sp = dimPaint(el, c), col = sp.paint, g = lineGeo(el), L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1);
    if (L < 1) return wrap(svg(''));
    /* Końce elementu = mierzone punkty (uchwyty i zaznaczenie leżą na detalu). Linia wymiarowa jest odsunięta o „ext” px w bok
       (prostopadle do mierzonego odcinka, jak w CAD), a linie pomocnicze łączą mierzone punkty z linią wymiarową – także dla kątów. */
    const ux = (g.x2 - g.x1) / L, uy = (g.y2 - g.y1) / L, s = el.side === -1 ? -1 : 1, nx = uy * s, ny = -ux * s;   // n = kierunek odsunięcia (domyślnie w górę / w prawo)
    const off = clamp(+el.ext || 0, 0, 2000), over = Math.max(6, sw * 1.5), gap = off > 0 ? Math.min(Math.max(4, sw), off / 2) : 0, ah = Math.min(Math.max(4, +el.ah || 10, sw * 4), L / 3);
    const f = n => +n.toFixed(2);
    const ax = g.x1 + nx * off, ay = g.y1 + ny * off, bx2 = g.x2 + nx * off, by2 = g.y2 + ny * off;   // końce linii wymiarowej
    let out = `<line x1="${f(ax + ux * ah * .9)}" y1="${f(ay + uy * ah * .9)}" x2="${f(bx2 - ux * ah * .9)}" y2="${f(by2 - uy * ah * .9)}" stroke="${col}" stroke-width="${sw}"/><line x1="${f(ax)}" y1="${f(ay)}" x2="${f(bx2)}" y2="${f(by2)}" stroke="transparent" stroke-width="16" style="pointer-events:stroke"/>`;
    if (off > 0) [[g.x1, g.y1], [g.x2, g.y2]].forEach(([x, y]) => {
      out += `<line x1="${f(x + nx * gap)}" y1="${f(y + ny * gap)}" x2="${f(x + nx * (off + over))}" y2="${f(y + ny * (off + over))}" stroke="${col}" stroke-width="${Math.max(1, sw * .75)}"/>`;
    });
    [[ax, ay, 1], [bx2, by2, -1]].forEach(([x, y, k]) => {   // groty (wąskie, pełne) skierowane na zewnątrz
      const bx = x + ux * ah * k, by = y + uy * ah * k;
      out += `<polygon points="${f(x)},${f(y)} ${f(bx + nx * Math.max(ah / 6, sw * .9))},${f(by + ny * Math.max(ah / 6, sw * .9))} ${f(bx - nx * Math.max(ah / 6, sw * .9))},${f(by - ny * Math.max(ah / 6, sw * .9))}" fill="${col}"/>`;
    });
    let ang = Math.atan2(uy, ux) * 180 / Math.PI; if (ang > 89.5) ang -= 180; else if (ang <= -90) ang += 180;   // tekst zawsze czytelny
    const fs = Math.max(6, +el.fontSize || 14), toff = fs * .7 + sw, mx = (ax + bx2) / 2 + nx * toff, my = (ay + by2) / 2 + ny * toff;
    out += `<text x="${f(mx)}" y="${f(my)}" text-anchor="middle" dominant-baseline="central" transform="rotate(${f(ang)} ${f(mx)} ${f(my)})" fill="${col}" style="font-family:'${esc(el.fontFamily || 'Arial')}',sans-serif;font-size:${fs}px;font-weight:${el.fontWeight === '700' ? 700 : 400}">${esc(dimText(el))}</text>`;
    const tw = dimText(el).length * fs * .6 / 2;
    return wrap(svg(sp.defs([[g.x1, g.y1], [g.x2, g.y2], [ax, ay], [bx2, by2]]) + dimBox(c, [[g.x1, g.y1], [g.x2, g.y2], [ax, ay], [bx2, by2], [mx - tw, my - fs], [mx + tw, my + fs]], true) + out));
  }
});

/* ---------- Wymiar kąta: wierzchołek = początek, ramię 1 = odcinek do drugiego końca, ramię 2 = ramię 1 obrócone o „ang” stopni ---------- */
const angRad = el => (+el.ang || 0) * Math.PI / 180;
/* kąt w radianach: z trzeciego punktu (q3x, q3y – względem elementu), a bez niego z pola „ang” */
function angA(el) {
  if (el.q3x === undefined) return angRad(el);
  const [x1, y1, x2, y2] = lineEnds(el);
  let d = Math.atan2(el.y + el.q3y - y1, el.x + el.q3x - x1) - Math.atan2(y2 - y1, x2 - x1);
  while (d > Math.PI) d -= 2 * Math.PI; while (d <= -Math.PI) d += 2 * Math.PI;
  return el.refl ? (d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI) : d;
}
function angText(el) {
  const dec = clamp(Math.round(+el.dec) || 0, 0, 4), v = Math.abs(angA(el)) * 180 / Math.PI;
  let n; try { n = v.toLocaleString(panelLoc(), { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: false }); } catch (_) { n = v.toFixed(dec); }
  return [String(el.text || '').trim() || n + '°', String(el.tol || '').trim()].filter(Boolean).join(' ');
}
PB.register('dimang', {
  name:'Kąt', pl:'Wymiar kąta (łuk ze stopniami)', icon:'dimang',
  caps:{ ann:1, editable:false },
  defaults: { w:140, h:24, fx:false, fy:false, stroke:'#111827', strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:60, ah:10, ang:60, dec:0 },
  acts: ['dimflip', 'dimmanual'],
  onAction(els, act) {
    if (act === 'dimflip') els.forEach(x => { if (x.q3x !== undefined) x.refl = !x.refl; else x.ang = -(+x.ang || 0); });
    if (act === 'dimmanual') els.forEach(x => { if (x.q3x === undefined) return; x.ang = +(angA(x) * 180 / Math.PI).toFixed(1); delete x.q3x; delete x.q3y; delete x.refl; setAnchor(x, 2, null); });
  },
  render(el, c) {
    const { wrap, svg, sw } = c, sp = dimPaint(el, c), col = sp.paint, g = lineGeo(el), L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1);
    if (L < 1) return wrap(svg(''));
    const f = n => +n.toFixed(2), a1 = Math.atan2(g.y2 - g.y1, g.x2 - g.x1), A = angA(el), a2 = a1 + A, s = A >= 0 ? 1 : -1;
    const R = clamp(+el.ext || 60, 10, 3000), arm = Math.max(L, R + 8), vx = g.x1, vy = g.y1;
    const pt = (a, r) => [vx + Math.cos(a) * r, vy + Math.sin(a) * r];
    const [e1x, e1y] = pt(a1, arm), [e2x, e2y] = pt(a2, arm), [s1x, s1y] = pt(a1, R), [s2x, s2y] = pt(a2, R);
    let out = !el.arms ? '' : `<line x1="${f(vx)}" y1="${f(vy)}" x2="${f(e1x)}" y2="${f(e1y)}" stroke="${col}" stroke-width="${Math.max(1, sw * .75)}"/><line x1="${f(vx)}" y1="${f(vy)}" x2="${f(e2x)}" y2="${f(e2y)}" stroke="${col}" stroke-width="${Math.max(1, sw * .75)}"/>`;
    out += `<path d="M${f(s1x)} ${f(s1y)}A${f(R)} ${f(R)} 0 ${Math.abs(A) > Math.PI ? 1 : 0} ${s > 0 ? 1 : 0} ${f(s2x)} ${f(s2y)}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
    out += `<path d="M${f(s1x)} ${f(s1y)}A${f(R)} ${f(R)} 0 ${Math.abs(A) > Math.PI ? 1 : 0} ${s > 0 ? 1 : 0} ${f(s2x)} ${f(s2y)}" fill="none" stroke="transparent" stroke-width="16" style="pointer-events:stroke"/>`;
    const ah = Math.min(Math.max(4, +el.ah || 10, sw * 4), R * Math.abs(A) / 3);
    [[s1x, s1y, a1, -s], [s2x, s2y, a2, s]].forEach(([x, y, a, k]) => {   // groty styczne do łuku, skierowane na zewnątrz
      const ux = -Math.sin(a) * k, uy = Math.cos(a) * k, nx = -uy, ny = ux, bx = x - ux * ah, by = y - uy * ah;
      out += `<polygon points="${f(x)},${f(y)} ${f(bx + nx * Math.max(ah / 6, sw * .9))},${f(by + ny * Math.max(ah / 6, sw * .9))} ${f(bx - nx * Math.max(ah / 6, sw * .9))},${f(by - ny * Math.max(ah / 6, sw * .9))}" fill="${col}"/>`;
    });
    const fs = Math.max(6, +el.fontSize || 14), am = a1 + A / 2, [tx, ty] = pt(am, R + fs * 1.1 + sw);
    out += `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" dominant-baseline="central" fill="${col}" style="font-family:'${esc(el.fontFamily || 'Arial')}',sans-serif;font-size:${fs}px">${esc(angText(el))}</text>`;
    const atw = angText(el).length * fs * .6 / 2, arcPts = [0, .25, .5, .75, 1].map(k => pt(a1 + A * k, R));
    return wrap(svg(sp.defs([...arcPts, [tx - atw, ty], [tx + atw, ty], ...(el.arms ? [[vx, vy], [e1x, e1y], [e2x, e2y]] : [])]) + dimBox(c, [[vx, vy], [e1x, e1y], [e2x, e2y], [tx - atw, ty - fs], [tx + atw, ty + fs], ...arcPts], true) + out));
  }
});

/* ---------- Wymiar promienia / średnicy: początek = środek okręgu, koniec = punkt na okręgu; jeden grot (na okręgu), napis na wyprowadzeniu ---------- */
PB.register('dimrad', {
  name:'Promień', pl:'Wymiar promienia (strzałka z jednej strony)', icon:'dimrad',
  caps:{ ann:1, editable:false },
  defaults: { w:100, h:60, fx:false, fy:false, stroke:'#111827', strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:40, ah:10, dia:false, dec:0 },
  render(el, c) {
    const { wrap, svg, sw } = c, sp = dimPaint(el, c), col = sp.paint, g = lineGeo(el), L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1);
    if (L < 1) return wrap(svg(''));
    const f = n => +n.toFixed(2), ux = (g.x2 - g.x1) / L, uy = (g.y2 - g.y1) / L, ext = clamp(+el.ext || 0, 0, 2000), ah = Math.min(Math.max(4, +el.ah || 10, sw * 4), L);
    const ex = g.x2 + ux * ext, ey = g.y2 + uy * ext, fs = Math.max(6, +el.fontSize || 14), nx = -uy, ny = ux;
    /* jak w CAD: wyprowadzenie leży na zewnątrz okręgu, grot dotyka okręgu od zewnątrz, napis stoi wzdłuż linii za jej końcem; środek (początek elementu) tylko wyznacza kierunek */
    let out = `<line x1="${f(g.x2)}" y1="${f(g.y2)}" x2="${f(ex)}" y2="${f(ey)}" stroke="${col}" stroke-width="${sw}"/><line x1="${f(g.x2)}" y1="${f(g.y2)}" x2="${f(ex)}" y2="${f(ey)}" stroke="transparent" stroke-width="16" style="pointer-events:stroke"/>`;
    const bx = g.x2 + ux * ah, by = g.y2 + uy * ah;   // grot: ostrze w punkcie (x2, y2), skierowane do okręgu
    out += `<polygon points="${f(g.x2)},${f(g.y2)} ${f(bx + nx * Math.max(ah / 6, sw * .9))},${f(by + ny * Math.max(ah / 6, sw * .9))} ${f(bx - nx * Math.max(ah / 6, sw * .9))},${f(by - ny * Math.max(ah / 6, sw * .9))}" fill="${col}"/>`;
    const txt = dimText(el), tw = txt.length * fs * .6, d = 4 + sw + tw / 2, tx = ex + ux * d, ty = ey + uy * d;
    let ang = Math.atan2(uy, ux) * 180 / Math.PI; if (ang > 90) ang -= 180; else if (ang <= -90) ang += 180;
    out += `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" dominant-baseline="central" transform="rotate(${f(ang)} ${f(tx)} ${f(ty)})" fill="${col}" style="font-family:'${esc(el.fontFamily || 'Arial')}',sans-serif;font-size:${fs}px;font-weight:${el.fontWeight === '700' ? 700 : 400}">${esc(txt)}</text>`;
    const r2 = tw / 2 + fs;
    return wrap(svg(sp.defs([[g.x2, g.y2], [ex, ey], [tx + ux * tw / 2, ty + uy * tw / 2]]) + dimBox(c, [[g.x1, g.y1], [g.x2, g.y2], [ex, ey], [tx - r2, ty - r2], [tx + r2, ty + r2]], true) + out));
  }
});

// linie, groty i napis wymiaru mają jeden kolor albo jeden gradient; rozpina się on na tym, co widać (pts), bo linie i napis leżą poza ramką elementu
function dimPaint(el, c) {
  if (!el.sgOn) return { paint:c.col, defs:() => '' };
  const id = fxId(el) + 'g';
  return { paint:`url(#${id})`, defs:pts => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys);
    return `<defs>${gradSvg(gradOf(el), id, { box:{ x, y, w:Math.max(...xs) - x, h:Math.max(...ys) - y } })}</defs>`;
  } };
}

/* Ramka zaznaczenia / najechania obejmuje cały wymiar (linia odsunięta, groty, napis), nie tylko mierzone punkty;
   jest też przezroczystym polem klikania. W eksporcie jej nie ma. */
function dimBox(c, pts, hit) {
  if (c.exp || c.o.snap) return '';
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), P = 8;
  const x = Math.min(...xs) - P, y = Math.min(...ys) - P, w = Math.max(...xs) - Math.min(...xs) + 2 * P, h = Math.max(...ys) - Math.min(...ys) + 2 * P;
  return `<rect class="dimbox" x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${+w.toFixed(1)}" height="${+h.toFixed(1)}" fill="${hit ? 'transparent' : 'none'}" stroke="none"${hit ? ' style="pointer-events:all"' : ''}/>`;
}
