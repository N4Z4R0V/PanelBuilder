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
/* przyciąganie końców wymiaru do krawędzi i środków elementów (osobno w osi X i Y), żeby liczba zgadzała się z narysowanym detalem */
function dimSnap(px, py, ignore) {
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
PB.register('dim', {
  name:'Wymiar', pl:'Wymiar (linia wymiarowa z liczbą)', icon:'dim',
  caps:{ ann:1, editable:false },
  defaults: { w:200, h:20, fx:false, fy:false, stroke:'#111827', strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:40, ah:10, side:1, dec:0 },
  acts: ['dimflip'],
  onAction(els, act) { if (act === 'dimflip') els.forEach(x => { x.side = x.side === -1 ? 1 : -1; }); },
  render(el, c) {
    const { wrap, svg, col, sw } = c, g = lineGeo(el), L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1);
    if (L < 1) return wrap(svg(''));
    /* Końce elementu = mierzone punkty (uchwyty i zaznaczenie leżą na detalu). Linia wymiarowa jest odsunięta o „ext” px w bok
       (prostopadle do mierzonego odcinka, jak w CAD), a linie pomocnicze łączą mierzone punkty z linią wymiarową – także dla kątów. */
    const ux = (g.x2 - g.x1) / L, uy = (g.y2 - g.y1) / L, s = el.side === -1 ? -1 : 1, nx = uy * s, ny = -ux * s;   // n = kierunek odsunięcia (domyślnie w górę / w prawo)
    const off = clamp(+el.ext || 0, 0, 2000), over = 6, gap = off > 0 ? Math.min(4, off / 2) : 0, ah = Math.min(Math.max(4, +el.ah || 10), L / 3);
    const f = n => +n.toFixed(2);
    const ax = g.x1 + nx * off, ay = g.y1 + ny * off, bx2 = g.x2 + nx * off, by2 = g.y2 + ny * off;   // końce linii wymiarowej
    let out = `<line x1="${f(ax)}" y1="${f(ay)}" x2="${f(bx2)}" y2="${f(by2)}" stroke="${col}" stroke-width="${sw}"/><line x1="${f(ax)}" y1="${f(ay)}" x2="${f(bx2)}" y2="${f(by2)}" stroke="transparent" stroke-width="16" style="pointer-events:stroke"/>`;
    if (off > 0) [[g.x1, g.y1], [g.x2, g.y2]].forEach(([x, y]) => {
      out += `<line x1="${f(x + nx * gap)}" y1="${f(y + ny * gap)}" x2="${f(x + nx * (off + over))}" y2="${f(y + ny * (off + over))}" stroke="${col}" stroke-width="${Math.max(1, sw * .75)}"/>`;
    });
    [[ax, ay, 1], [bx2, by2, -1]].forEach(([x, y, k]) => {   // groty (wąskie, pełne) skierowane na zewnątrz
      const bx = x + ux * ah * k, by = y + uy * ah * k;
      out += `<polygon points="${f(x)},${f(y)} ${f(bx + nx * ah / 6)},${f(by + ny * ah / 6)} ${f(bx - nx * ah / 6)},${f(by - ny * ah / 6)}" fill="${col}"/>`;
    });
    let ang = Math.atan2(uy, ux) * 180 / Math.PI; if (ang > 89.5) ang -= 180; else if (ang <= -90) ang += 180;   // tekst zawsze czytelny
    const fs = Math.max(6, +el.fontSize || 14), toff = fs * .7 + sw, mx = (ax + bx2) / 2 + nx * toff, my = (ay + by2) / 2 + ny * toff;
    out += `<text x="${f(mx)}" y="${f(my)}" text-anchor="middle" dominant-baseline="central" transform="rotate(${f(ang)} ${f(mx)} ${f(my)})" fill="${col}" style="font-family:${esc(el.fontFamily || 'Arial')},sans-serif;font-size:${fs}px;font-weight:${el.fontWeight === '700' ? 700 : 400}">${esc(dimText(el))}</text>`;
    const tw = dimText(el).length * fs * .6 / 2;
    return wrap(svg(dimBox(c, [[g.x1, g.y1], [g.x2, g.y2], [ax, ay], [bx2, by2], [mx - tw, my - fs], [mx + tw, my + fs]], true) + out));
  }
});

/* ---------- Wymiar kąta: wierzchołek = początek, ramię 1 = odcinek do drugiego końca, ramię 2 = ramię 1 obrócone o „ang” stopni ---------- */
const angRad = el => (+el.ang || 0) * Math.PI / 180;
function angText(el) {
  const dec = clamp(Math.round(+el.dec) || 0, 0, 4), v = Math.abs(+el.ang || 0);
  let n; try { n = v.toLocaleString(panelLoc(), { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: false }); } catch (_) { n = v.toFixed(dec); }
  return [String(el.text || '').trim() || n + '°', String(el.tol || '').trim()].filter(Boolean).join(' ');
}
PB.register('dimang', {
  name:'Kąt', pl:'Wymiar kąta (łuk ze stopniami)', icon:'dimang',
  caps:{ ann:1, editable:false },
  defaults: { w:140, h:24, fx:false, fy:false, stroke:'#111827', strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:60, ah:10, ang:60, dec:0 },
  acts: ['dimflip'],
  onAction(els, act) { if (act === 'dimflip') els.forEach(x => { x.ang = -(+x.ang || 0); }); },
  render(el, c) {
    const { wrap, svg, col, sw } = c, g = lineGeo(el), L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1);
    if (L < 1) return wrap(svg(''));
    const f = n => +n.toFixed(2), a1 = Math.atan2(g.y2 - g.y1, g.x2 - g.x1), A = angRad(el), a2 = a1 + A, s = A >= 0 ? 1 : -1;
    const R = clamp(+el.ext || 60, 10, 3000), arm = Math.max(L, R + 8), vx = g.x1, vy = g.y1;
    const pt = (a, r) => [vx + Math.cos(a) * r, vy + Math.sin(a) * r];
    const [e1x, e1y] = pt(a1, arm), [e2x, e2y] = pt(a2, arm), [s1x, s1y] = pt(a1, R), [s2x, s2y] = pt(a2, R);
    let out = !el.arms ? '' : `<line x1="${f(vx)}" y1="${f(vy)}" x2="${f(e1x)}" y2="${f(e1y)}" stroke="${col}" stroke-width="${Math.max(1, sw * .75)}"/><line x1="${f(vx)}" y1="${f(vy)}" x2="${f(e2x)}" y2="${f(e2y)}" stroke="${col}" stroke-width="${Math.max(1, sw * .75)}"/>`;
    out += `<path d="M${f(s1x)} ${f(s1y)}A${f(R)} ${f(R)} 0 ${Math.abs(A) > Math.PI ? 1 : 0} ${s > 0 ? 1 : 0} ${f(s2x)} ${f(s2y)}" fill="none" stroke="${col}" stroke-width="${sw}"/>`;
    out += `<path d="M${f(s1x)} ${f(s1y)}A${f(R)} ${f(R)} 0 ${Math.abs(A) > Math.PI ? 1 : 0} ${s > 0 ? 1 : 0} ${f(s2x)} ${f(s2y)}" fill="none" stroke="transparent" stroke-width="16" style="pointer-events:stroke"/>`;
    const ah = Math.min(Math.max(4, +el.ah || 10), R * Math.abs(A) / 3);
    [[s1x, s1y, a1, -s], [s2x, s2y, a2, s]].forEach(([x, y, a, k]) => {   // groty styczne do łuku, skierowane na zewnątrz
      const ux = -Math.sin(a) * k, uy = Math.cos(a) * k, nx = -uy, ny = ux, bx = x - ux * ah, by = y - uy * ah;
      out += `<polygon points="${f(x)},${f(y)} ${f(bx + nx * ah / 6)},${f(by + ny * ah / 6)} ${f(bx - nx * ah / 6)},${f(by - ny * ah / 6)}" fill="${col}"/>`;
    });
    const fs = Math.max(6, +el.fontSize || 14), am = a1 + A / 2, [tx, ty] = pt(am, R + fs * 1.1 + sw);
    out += `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" dominant-baseline="central" fill="${col}" style="font-family:${esc(el.fontFamily || 'Arial')},sans-serif;font-size:${fs}px">${esc(angText(el))}</text>`;
    const atw = angText(el).length * fs * .6 / 2, arcPts = [0, .25, .5, .75, 1].map(k => pt(a1 + A * k, R));
    return wrap(svg(dimBox(c, [[vx, vy], [e1x, e1y], [e2x, e2y], [tx - atw, ty - fs], [tx + atw, ty + fs], ...arcPts], true) + out));
  }
});

/* ---------- Wymiar promienia / średnicy: początek = środek okręgu, koniec = punkt na okręgu; jeden grot (na okręgu), napis na wyprowadzeniu ---------- */
PB.register('dimrad', {
  name:'Promień', pl:'Wymiar promienia (strzałka z jednej strony)', icon:'dimrad',
  caps:{ ann:1, editable:false },
  defaults: { w:100, h:60, fx:false, fy:false, stroke:'#111827', strokeWidth:1.5, dash:'solid', fontSize:14, fontFamily:'Arial', ext:40, ah:10, dia:false, dec:0 },
  render(el, c) {
    const { wrap, svg, col, sw } = c, g = lineGeo(el), L = Math.hypot(g.x2 - g.x1, g.y2 - g.y1);
    if (L < 1) return wrap(svg(''));
    const f = n => +n.toFixed(2), ux = (g.x2 - g.x1) / L, uy = (g.y2 - g.y1) / L, ext = clamp(+el.ext || 0, 0, 2000), ah = Math.min(Math.max(4, +el.ah || 10), L);
    const ex = g.x2 + ux * ext, ey = g.y2 + uy * ext, fs = Math.max(6, +el.fontSize || 14), nx = -uy, ny = ux;
    /* jak w CAD: wyprowadzenie leży na zewnątrz okręgu, grot dotyka okręgu od zewnątrz, napis stoi wzdłuż linii za jej końcem; środek (początek elementu) tylko wyznacza kierunek */
    let out = `<line x1="${f(g.x2)}" y1="${f(g.y2)}" x2="${f(ex)}" y2="${f(ey)}" stroke="${col}" stroke-width="${sw}"/><line x1="${f(g.x2)}" y1="${f(g.y2)}" x2="${f(ex)}" y2="${f(ey)}" stroke="transparent" stroke-width="16" style="pointer-events:stroke"/>`;
    const bx = g.x2 + ux * ah, by = g.y2 + uy * ah;   // grot: ostrze w punkcie (x2, y2), skierowane do okręgu
    out += `<polygon points="${f(g.x2)},${f(g.y2)} ${f(bx + nx * ah / 6)},${f(by + ny * ah / 6)} ${f(bx - nx * ah / 6)},${f(by - ny * ah / 6)}" fill="${col}"/>`;
    const txt = dimText(el), tw = txt.length * fs * .6, d = 4 + sw + tw / 2, tx = ex + ux * d, ty = ey + uy * d;
    let ang = Math.atan2(uy, ux) * 180 / Math.PI; if (ang > 90) ang -= 180; else if (ang <= -90) ang += 180;
    out += `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" dominant-baseline="central" transform="rotate(${f(ang)} ${f(tx)} ${f(ty)})" fill="${col}" style="font-family:${esc(el.fontFamily || 'Arial')},sans-serif;font-size:${fs}px;font-weight:${el.fontWeight === '700' ? 700 : 400}">${esc(txt)}</text>`;
    const r2 = tw / 2 + fs;
    return wrap(svg(dimBox(c, [[g.x1, g.y1], [g.x2, g.y2], [ex, ey], [tx - r2, ty - r2], [tx + r2, ty + r2]], true) + out));
  }
});

/* Ramka zaznaczenia / najechania obejmuje cały wymiar (linia odsunięta, groty, napis), nie tylko mierzone punkty;
   jest też przezroczystym polem klikania. W eksporcie jej nie ma. */
function dimBox(c, pts, hit) {
  if (c.exp || c.o.snap) return '';
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), P = 8;
  const x = Math.min(...xs) - P, y = Math.min(...ys) - P, w = Math.max(...xs) - Math.min(...xs) + 2 * P, h = Math.max(...ys) - Math.min(...ys) + 2 * P;
  return `<rect class="dimbox" x="${+x.toFixed(1)}" y="${+y.toFixed(1)}" width="${+w.toFixed(1)}" height="${+h.toFixed(1)}" fill="${hit ? 'transparent' : 'none'}" stroke="none"${hit ? ' style="pointer-events:all"' : ''}/>`;
}
