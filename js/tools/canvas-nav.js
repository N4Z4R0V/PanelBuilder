'use strict';
/* =====================================================================
   NAWIGACJA PO PŁÓTNIE: linijki, prowadnice, pomiar odległości, przesuwanie widoku (Spacja / środkowy przycisk), zoom Ctrl+kółko
   ===================================================================== */
const rulerH = $('#ruler-h'), rulerV = $('#ruler-v');
let mouseP = null;
function drawRulers() {
  const a = area.getBoundingClientRect(), r = board.getBoundingClientRect(), z = ui.zoom, dpr = window.devicePixelRatio || 1;
  const cs = getComputedStyle(document.documentElement), tk = n => `rgb(${cs.getPropertyValue('--ink-' + n).trim().replace(/\s+/g, ',')})`;
  const cBg = tk(850), cPanel = tk(700), cMajor = tk(400), cMinor = tk(500), cText = tk(300);
  [[rulerH, true], [rulerV, false]].forEach(([cv, h]) => {
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d'), len = h ? W : H, th = 20;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = cBg; ctx.fillRect(0, 0, W, H);
    const o = h ? r.left - a.left : r.top - a.top, size = (h ? panel.width : panel.height) * z;
    ctx.fillStyle = cPanel; if (h) ctx.fillRect(o, 0, size, th); else ctx.fillRect(0, o, th, size);
    const steps = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000], step = steps.find(s => s * z >= 70) || 5000;
    const sub = step <= 5 ? 1 : step / 5;
    ctx.font = '10px Segoe UI, sans-serif'; ctx.textBaseline = 'alphabetic';
    for (let v = Math.floor(-o / z / sub) * sub; o + v * z < len; v += sub) {
      const p = Math.round(o + v * z) + .5; if (p < 0) continue;
      const major = v % step === 0, t = major ? 12 : 5;
      ctx.strokeStyle = major ? cMajor : cMinor; ctx.beginPath();
      if (h) { ctx.moveTo(p, th); ctx.lineTo(p, th - t); } else { ctx.moveTo(th, p); ctx.lineTo(th - t, p); }
      ctx.stroke();
      if (major) {
        ctx.fillStyle = cText;
        if (h) ctx.fillText(v, p + 3, 10);
        else { ctx.save(); ctx.translate(10, p - 3); ctx.rotate(-Math.PI / 2); ctx.fillText(v, 0, 0); ctx.restore(); }
      }
    }
    (panel.guides || []).forEach(g => {
      if ((g.a === 'v') !== h) return;
      const p = Math.round(o + g.p * z) + .5; ctx.fillStyle = '#06b6d4';
      if (h) ctx.fillRect(p - 1, th - 6, 3, 6); else ctx.fillRect(th - 6, p - 1, 6, 3);
    });
    if (mouseP) {
      const p = Math.round(o + (h ? mouseP.x : mouseP.y) * z) + .5; ctx.strokeStyle = '#f43f5e'; ctx.beginPath();
      if (h) { ctx.moveTo(p, 0); ctx.lineTo(p, th); } else { ctx.moveTo(0, p); ctx.lineTo(th, p); }
      ctx.stroke();
    }
  });
}
new ResizeObserver(drawRulers).observe(area);
area.addEventListener('scroll', drawRulers);
area.addEventListener('pointermove', e => {
  mouseP = toPanel(e);
  $('#coords').textContent = `X ${Math.round(mouseP.x)}  Y ${Math.round(mouseP.y)}`;
  requestAnimationFrame(drawRulers);
});
area.addEventListener('pointerleave', () => { mouseP = null; $('#coords').textContent = ''; drawRulers(); });

function guideMove(e) {
  drag.cx = e.clientX; drag.cy = e.clientY;
  const g = (panel.guides || [])[drag.gi]; if (!g) return;
  const p = toPanel(e); g.p = Math.round(g.a === 'v' ? p.x : p.y);
  const n = board.querySelector(`.ug[data-gi="${drag.gi}"]`);
  if (n) n.style[g.a === 'v' ? 'left' : 'top'] = g.p + 'px';
  drawRulers();
}
[[rulerH, 'h'], [rulerV, 'v']].forEach(([cv, ax]) => cv.addEventListener('pointerdown', e => {
  if (ui.live || e.button !== 0) return;
  e.preventDefault(); panel.guides = panel.guides || []; panel.guides.push({ a:ax, p:-9999 });
  const gi = panel.guides.length - 1; renderBoard();
  drag = { mode:'guide', gi, moved:true, sx:e.clientX, sy:e.clientY, cx:e.clientX, cy:e.clientY }; guideMove(e);
}));

/* Pomiar odległości (czerwone etykiety jak w narzędziach projektowych) podczas przesuwania / zmiany rozmiaru */
function measure(list) {
  const mv = list.filter(e => !ANN.includes(e.type));
  if (!mv.length) {   // adnotacje: tylko etykieta z wymiarami
    const b = bbox(list.filter(e => !isLine(e)).length ? list.filter(e => !isLine(e)) : list);
    board.insertAdjacentHTML('beforeend', `<div class="gl lb sz" style="left:${b.x + b.w / 2}px;top:${b.y + b.h + 14 / ui.zoom}px">${Math.round(b.w)} × ${Math.round(b.h)}</div>`); return;
  }
  const bb = bbox(mv), R = bb.x + bb.w, B = bb.y + bb.h, cx = bb.x + bb.w / 2, cy = bb.y + bb.h / 2;
  const others = elements.filter(o => !isHid(o) && !list.includes(o) && !selIds.includes(o.id) && !ANN.includes(o.type));
  const ov = (a1, a2, b1, b2) => a1 < b2 && a2 > b1;
  let L = 0, Rr = panel.width, T = 0, Bt = panel.height;
  others.forEach(o => {
    if (ov(o.y, o.y + o.h, bb.y, B)) { if (o.x + o.w <= bb.x) L = Math.max(L, o.x + o.w); if (o.x >= R) Rr = Math.min(Rr, o.x); }
    if (ov(o.x, o.x + o.w, bb.x, R)) { if (o.y + o.h <= bb.y) T = Math.max(T, o.y + o.h); if (o.y >= B) Bt = Math.min(Bt, o.y); }
  });
  let html = '';
  const lab = (x, y, t, cls = '') => `<div class="gl lb ${cls}" style="left:${x}px;top:${y}px">${t}</div>`;
  const hl = (xa, xb, y) => { const d = Math.round(xb - xa); if (d > 0) html += `<div class="gl" style="left:${xa}px;top:${y}px;width:${xb - xa}px;height:calc(1px * var(--iz))"></div>` + lab((xa + xb) / 2, y, d); };
  const vl = (ya, yb, x) => { const d = Math.round(yb - ya); if (d > 0) html += `<div class="gl" style="left:${x}px;top:${ya}px;height:${yb - ya}px;width:calc(1px * var(--iz))"></div>` + lab(x, (ya + yb) / 2, d); };
  hl(L, bb.x, cy); hl(R, Rr, cy); vl(T, bb.y, cx); vl(B, Bt, cx);
  html += lab(cx, B + 14 / ui.zoom, `${Math.round(bb.w)} × ${Math.round(bb.h)}`, 'sz');
  board.insertAdjacentHTML('beforeend', html);
}

/* Przesuwanie widoku: środkowy przycisk myszy lub Spacja + przeciąganie */
let spaceDown = false, pan = null;
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(document.activeElement.tagName)) return;
  e.preventDefault(); spaceDown = true; area.classList.add('pan');
});
document.addEventListener('keyup', e => { if (e.code === 'Space') { spaceDown = false; area.classList.remove('pan'); } });
area.addEventListener('pointerdown', e => {
  if (e.button === 1 || (e.button === 0 && spaceDown)) { e.preventDefault(); e.stopPropagation(); pan = { x:e.clientX, y:e.clientY, l:area.scrollLeft, t:area.scrollTop }; area.classList.add('pan'); }
}, true);
document.addEventListener('pointermove', e => { if (pan) { area.scrollLeft = pan.l - (e.clientX - pan.x); area.scrollTop = pan.t - (e.clientY - pan.y); } });
document.addEventListener('pointerup', () => { if (pan) { pan = null; if (!spaceDown) area.classList.remove('pan'); } });
area.addEventListener('wheel', e => {
  if (!e.ctrlKey) return; e.preventDefault();
  const r = board.getBoundingClientRect(), px = (e.clientX - r.left) / ui.zoom, py = (e.clientY - r.top) / ui.zoom;
  setZoom(ui.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1));
  const r2 = board.getBoundingClientRect();
  area.scrollLeft += r2.left + px * ui.zoom - e.clientX; area.scrollTop += r2.top + py * ui.zoom - e.clientY;
}, { passive:false });

/* Telefon / tablet: zoom płótna dwoma palcami (zamiast powiększania całej strony). Drugi palec przerywa
   trwające przeciąganie jednym palcem, a środek szczypnięcia zostaje w miejscu (zoom + przesuwanie widoku). */
const touches = new Map();
let pinch = null;
const pinchGeom = () => { const [a, b] = [...touches.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; };
function pinchAbort() {
  // cofa ewentualny ułamek ruchu zrobiony pierwszym palcem, zanim pojawił się drugi
  if (drag && drag.items && (drag.mode === 'move' || drag.mode === 'resize')) drag.items.forEach(i => Object.assign(i.el, { x:i.x, y:i.y, w:i.w, h:i.h, rot:i.rot }));
  if (drag) { drag = null; marquee.style.display = 'none'; clearGuides(); renderBoard(); }
}
document.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return;
  touches.set(e.pointerId, { x:e.clientX, y:e.clientY });
  if (touches.size !== 2 || !area.contains(e.target)) return;
  e.preventDefault(); e.stopPropagation(); pinchAbort();
  const g = pinchGeom(), r = board.getBoundingClientRect();
  pinch = { d0:g.d, z0:ui.zoom, px:(g.mx - r.left) / ui.zoom, py:(g.my - r.top) / ui.zoom };
}, true);
document.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, { x:e.clientX, y:e.clientY });
  if (!pinch || touches.size !== 2) return;
  const g = pinchGeom();
  setZoom(pinch.z0 * g.d / pinch.d0);
  const r2 = board.getBoundingClientRect();
  area.scrollLeft += r2.left + pinch.px * ui.zoom - g.mx; area.scrollTop += r2.top + pinch.py * ui.zoom - g.my;
}, true);
const touchEnd = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; };
document.addEventListener('pointerup', touchEnd, true);
document.addEventListener('pointercancel', touchEnd, true);
// przeglądarka nie może przejąć gestu dwóch palców (zoom strony / przewijanie)
['touchstart', 'touchmove'].forEach(t => document.addEventListener(t, e => { if (e.touches.length > 1 && !e.target.closest('textarea, input, select')) e.preventDefault(); }, { passive:false }));
document.addEventListener('gesturestart', e => e.preventDefault());
