'use strict';
/* =====================================================================
   TRWAŁE USUWANIE TREŚCI POD ZASŁONĄ (narzędzie „Ukryj”)
   Sama zasłona tylko przykrywa: w HTML, PDF, SVG i JSON treść pod nią zostaje w pliku. Tutaj zmienia się sam projekt, więc dane znikają
   z każdego formatu naraz: element z treścią pod zasłoną staje się obrazem z dziurą, a zasłona – gotową łatą, która nie da się odczytać.
   ===================================================================== */
const RED_SKIP = ['shape', 'divider', 'line', 'arrow', 'highlight', 'blur'];   // same figury: nie ma w nich danych, a tło strony ma zostać edytowalne
const RED_BACK = ['box', 'window'];   // tło pod innymi elementami: danymi są tylko napisy
const RED_KEEP = ['id', 'aiId', 'layer', 'groupId', 'locked', 'hidden', 'opacity', 'tabOf', 'startOff', 'ifId', 'ifOp', 'ifVal'];
/* kształt zasłony na płótnie w skali s; grow – zapas (px) */
function redPath(ctx, b, s, grow = 0) {
  const w = (b.w + (BLUR_PAD + grow) * 2) * s, h = (b.h + (BLUR_PAD + grow) * 2) * s;
  ctx.setTransform(1, 0, 0, 1, (b.x + b.w / 2) * s, (b.y + b.h / 2) * s); ctx.rotate((+b.rot || 0) * Math.PI / 180);
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(Math.max(0, +b.radius || 0) * s, w / 2, h / 2)); ctx.setTransform(1, 0, 0, 1, 0, 0);
}
/* prostokąt (px panelu) obejmujący obrócony element */
function redBox(e, pad = 0) {
  const a = (+e.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), w = e.w + pad * 2, h = e.h + pad * 2, W = w * c + h * n, H = w * n + h * c, cx = e.x + e.w / 2, cy = e.y + e.h / 2;
  const x = Math.max(0, Math.floor(cx - W / 2)), y = Math.max(0, Math.floor(cy - H / 2));
  return { x, y, w:Math.min(panel.width, Math.ceil(cx + W / 2)) - x, h:Math.min(panel.height, Math.ceil(cy + H / 2)) - y };
}
const redHit = (a, b) => a.w > 0 && a.h > 0 && b.w > 0 && b.h > 0 && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const redCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
/* wycinek płótna pod zasłoną (reszta przezroczysta) */
function redCut(c, s, b, grow) {
  const r = redBox(b, BLUR_PAD + 2), full = redCanvas(r.w * s, r.h * s), ctx = full.getContext('2d');
  redPath(ctx, { ...b, x:b.x - r.x, y:b.y - r.y }, s, grow); ctx.clip(); ctx.drawImage(c, -r.x * s, -r.y * s);
  return { r, c:full, ctx };
}
const redPixels = k => k.c.getContext('2d').getImageData(0, 0, k.c.width, k.c.height).data;
/* łata: wygląda jak zasłona, ale pola koloru są przetasowane, więc z mozaiki ani rozmycia nie da się odtworzyć liter */
function redPatch(c, s, b) {
  const mode = b.mode || 'gauss', fx = blurFx({ ...b, power:Math.max(100, +b.power || 100) }), k = redCut(c, s, b, 1), B = Math.max(2, fx.block * s);
  const small = redCanvas(Math.ceil(k.c.width / B), Math.ceil(k.c.height / B)), sc = small.getContext('2d'), d = sc.createImageData(small.width, small.height), src = redPixels(k), sum = new Float64Array(small.width * small.height * 4), tot = [0, 0, 0, 0];
  for (let y = 0, i = 0; y < k.c.height; y++) for (let x = 0; x < k.c.width; x++, i += 4) if (src[i + 3] > 200) { const n = (Math.floor(y / B) * small.width + Math.floor(x / B)) * 4; for (let j = 0; j < 3; j++) { sum[n + j] += src[i + j]; tot[j] += src[i + j]; } sum[n + 3]++; tot[3]++; }
  const mean = tot[3] ? [0, 1, 2].map(j => tot[j] / tot[3]) : [200, 200, 200], mix = mode === 'pixel' ? .8 : .3, px = [];   // rozmycie ma być gładkie, więc pola są bliżej średniej
  for (let n = 0; n < sum.length; n += 4) if (sum[n + 3] > B * B / 8) px.push(mean.map((m, j) => m + (sum[n + j] / sum[n + 3] - m) * mix));
  if (!px.length) px.push(mean);
  const rnd = crypto.getRandomValues(new Uint32Array(px.length)); for (let i = px.length - 1; i > 0; i--) { const j = rnd[i] % (i + 1); [px[i], px[j]] = [px[j], px[i]]; }
  for (let i = 0, n = 0; i < d.data.length; i += 4) { const p = px[n++ % px.length]; d.data[i] = p[0]; d.data[i + 1] = p[1]; d.data[i + 2] = p[2]; d.data[i + 3] = 255; }
  sc.putImageData(d, 0, 0);
  k.ctx.imageSmoothingEnabled = mode !== 'pixel'; k.ctx.drawImage(small, 0, 0, small.width * B, small.height * B);
  if (mode === 'frost') { k.ctx.fillStyle = 'rgba(255,255,255,.35)'; k.ctx.fillRect(0, 0, k.c.width, k.c.height); }
  return { r:k.r, url:k.c.toDataURL('image/png'), w:k.c.width, h:k.c.height };
}
/* element bez treści pod zasłonami: null = nic pod nimi nie ma, { gone } = nic z niego nie zostało, inaczej obraz */
async function redElement(e, covers) {
  const img = e.type === 'image' && e.nw ? e.nw / (e.w / (+e.cw || 1)) : 0, s0 = clamp(Math.max(3, img), 1, 8), one = { ...e, opacity:100, startOff:false };
  const { c, s } = await panelCanvas([one], false, s0), back = RED_BACK.includes(e.type) ? (await panelCanvas([{ ...one, label:'', url:'' }], false, s0)).c : null;
  const hit = covers.filter(b => {
    const p = redPixels(redCut(c, s, b, 0)), q = back && redPixels(redCut(back, s, b, 0));
    for (let i = 0; i < p.length; i += 4) if (q ? Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) + Math.abs(p[i + 3] - q[i + 3]) > 12 : p[i + 3]) return true;
    return e.type === 'html';   // własny kod może mieć treść, której obraz nie pokazuje
  });
  if (!hit.length) return null;
  const ctx = c.getContext('2d'), scan = () => {
    const d = ctx.getImageData(0, 0, c.width, c.height).data, W = c.width; let x0 = W, y0 = c.height, x1 = -1, y1 = -1, solid = 0;
    for (let y = 0, i = 3; y < c.height; y++) for (let x = 0; x < W; x++, i += 4) if (d[i] > 2) { if (d[i] > 250) solid++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    return { x0, y0, x1, y1, full:solid === (x1 - x0 + 1) * (y1 - y0 + 1) };
  };
  const jpg = e.type === 'image' && /^data:image\/(jpeg|webp)/.test(imgSrc(e, true)) && scan().full;   // zdjęcie bez przezroczystości zostaje w JPEG; dziurę i tak przykrywa łata
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'destination-out'; hit.forEach(b => { redPath(ctx, b, s); ctx.fill(); });
  const { x0, y0, x1, y1 } = scan(); if (x1 < 0) return { gone:true };
  const x = Math.floor(x0 / s), y = Math.floor(y0 / s), w = Math.min(panel.width, Math.ceil((x1 + 1) / s)) - x, h = Math.min(panel.height, Math.ceil((y1 + 1) / s)) - y, out = redCanvas(w * s, h * s), o = out.getContext('2d');
  if (jpg) { o.fillStyle = '#9ca3af'; o.fillRect(0, 0, out.width, out.height); }
  o.drawImage(c, -x * s, -y * s);
  return { x, y, w, h, nw:out.width, nh:out.height, url:jpg ? out.toDataURL('image/jpeg', .95) : out.toDataURL('image/png') };
}
let redBusy = false;
async function redactBlurs(list) {
  const covers = (list || elements).filter(e => e.type === 'blur' && !isOut(e) && inPanel(e));
  if (redBusy) return; if (!covers.length) return toast('Na tej karcie nie ma zasłon narzędzia „Ukryj”');
  const all = elements.slice(), at = e => all.indexOf(e), under = all.map(e => [e, RED_SKIP.includes(e.type) || (RED_BACK.includes(e.type) && !String(e.label || '').trim() && e.type === 'box') ? [] : covers.filter(b => at(b) > at(e) && redHit(redBox(e, 60), redBox(b, BLUR_PAD)))]).filter(x => x[1].length);
  // zdjęcia z adresu www przeglądarka nie pozwala przerobić; lepiej nic nie zmieniać niż zostawić dane i obiecać, że zniknęły
  if (under.some(([e, c]) => e.type === 'image' && e.src && !/^(pbimg:|data:)/.test(e.src) && c.some(b => redHit(redBox(e), redBox(b, BLUR_PAD))))) return toast('Pod zasłoną jest zdjęcie z adresu www – wstaw je do projektu z pliku i spróbuj ponownie');
  redBusy = true; toast('Usuwam treść pod zasłoną…');
  const from = hist[hi], tab = activeTab;
  try {
    const patch = new Map(), made = new Map(), vis = visibleEls();
    for (const b of covers) if (b.mode !== 'solid') { const { c, s } = await panelCanvas(vis.filter(e => at(e) < at(b)), true, 2); patch.set(b, redPatch(c, s, b)); }
    for (const [e, c] of under) { const r = await redElement(e, c); if (r) made.set(e, r); }
    if (from !== hist[hi] || tab !== activeTab) return toast('Projekt zmienił się w trakcie – spróbuj ponownie');
    const keep = e => Object.fromEntries(RED_KEEP.filter(k => e[k] !== undefined).map(k => [k, e[k]])), shared = [...made.keys()].some(e => e.shared);
    const pic = (e, r) => { const key = 'img_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); regImg(key, r.url); return mk('image', { ...keep(e), src:'pbimg:' + key, fit:'fill', nw:r.nw, nh:r.nh, x:r.x, y:r.y, w:r.w, h:r.h, label:'', bgColor:'transparent', borderWidth:0, radius:0 }); };
    elements = all.flatMap(e => {
      const r = made.get(e), p = patch.get(e);
      if (r) return r.gone ? [] : [pic(e, r)];
      if (p) return [{ ...pic(e, { ...p.r, nw:p.w, nh:p.h, url:p.url }), opacity:100 }];
      if (covers.includes(e)) return [mk('box', { ...keep(e), opacity:100, x:e.x - BLUR_PAD, y:e.y - BLUR_PAD, w:e.w + BLUR_PAD * 2, h:e.h + BLUR_PAD * 2, rot:+e.rot || 0, radius:+e.radius || 0, bgColor:e.maskColor || '#000000', borderWidth:0, label:'' })];
      return [e];
    });
    selIds = selIds.filter(id => byId(id)); commit(); refresh();
    const pics = [...made.values()].filter(r => !r.gone).length;
    toast(shared ? 'Usunięto treść pod zasłoną. Na innych kartach wspólne elementy zostały bez zmian – sprawdź je' : pics ? `Usunięto treść pod zasłoną. Elementy zamienione na obraz: ${pics}` : 'Usunięto treść pod zasłoną');
  } catch (err) { console.error(err); toast('Nie udało się usunąć treści – projekt bez zmian'); }
  finally { redBusy = false; }
}
