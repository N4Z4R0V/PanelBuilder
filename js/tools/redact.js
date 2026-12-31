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
/* zasłony, pod którymi element naprawdę coś rysuje; use – podstawia kartę, której dotyczy pytanie */
async function redHits(e, covers, s0, grow = 0, use = fn => fn()) {
  const one = { ...e, opacity:100, startOff:false };
  const { c, s } = await use(() => panelCanvas([one], false, s0)), back = RED_BACK.includes(e.type) ? (await use(() => panelCanvas([{ ...one, label:'', url:'' }], false, s0))).c : null;
  const hit = use(() => covers.filter(b => {
    const p = redPixels(redCut(c, s, b, grow)), q = back && redPixels(redCut(back, s, b, grow));
    for (let i = 0; i < p.length; i += 4) if (q ? Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) + Math.abs(p[i + 3] - q[i + 3]) > 12 : p[i + 3]) return true;
    return e.type === 'html' || e.type === 'media' || e.type === 'gallery' || e.type === 'music' || e.type === 'quiz';   // własny kod, film, muzyka, dalsze pytania quizu i przycięte zdjęcia galerii mogą mieć treść, której obraz nie pokazuje
  }));
  return { c, s, hit };
}
/* element bez treści pod zasłonami: null = nic pod nimi nie ma, { gone } = nic z niego nie zostało, inaczej obraz */
async function redElement(e, covers) {
  const img = e.type === 'image' && e.nw ? e.nw / (e.w / (+e.cw || 1)) : 0, { c, s, hit } = await redHits(e, covers, clamp(Math.max(3, img), 1, 8));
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
// zasłony nad każdym elementem, który może mieć pod nimi dane: [[element, zasłony]]
const redUnder = (all, covers) => all.map((e, i) => [e, RED_SKIP.includes(e.type) || (RED_BACK.includes(e.type) && !String(e.label || '').trim() && e.type === 'box') ? [] : covers.filter(b => all.indexOf(b) > i && redHit(redBox(e, 60), redBox(b, BLUR_PAD)))]).filter(x => x[1].length);
const redWeb = ([e, c]) => e.type === 'image' && e.src && !/^(pbimg:|data:)/.test(e.src) && c.some(b => redHit(redBox(e), redBox(b, BLUR_PAD)));   // zdjęcia z adresu www nie da się sprawdzić ani przerobić
const redCovers = list => list.filter(e => e.type === 'blur' && !isOut(e) && inPanel(e));
let redBusy = false;
async function redactBlurs(list) {
  const covers = redCovers(list || elements);
  if (redBusy) return; if (!covers.length) return toast('Na tej karcie nie ma zasłon narzędzia „Ukryj”');
  const all = elements.slice(), at = e => all.indexOf(e), under = redUnder(all, covers);
  // zdjęcia z adresu www przeglądarka nie pozwala przerobić; lepiej nic nie zmieniać niż zostawić dane i obiecać, że zniknęły
  if (under.some(redWeb)) return toast('Pod zasłoną jest zdjęcie z adresu www – wstaw je do projektu z pliku i spróbuj ponownie');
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

/* ---------- pytanie przed zapisem ---------- */
/* Zapisy, w których treść pod zasłoną zostaje w pliku; true = dotyczy wszystkich kart. Obrazy są bezpieczne, bo zasłona jest w nich wtopiona,
   a .json to projekt do dalszej pracy, zapisywany często – pytanie tylko by przeszkadzało. */
const RED_ACTS = { svg:false, dlhtml:false, fragcopy:false, fragdl:false, ifrcopy:false, ifrdl:false, pdf:false, poster:false, serial:false, dlsite:true, pdfall:true, nup:true, notespdf:true };
const redAll = act => { const [k, p = ''] = act.split(':'); return k === 'pdfdl' ? /all$/.test(p) : Object.hasOwn(RED_ACTS, k) ? RED_ACTS[k] : null; };
const redUse = t => fn => { const k = { panel, elements }; panel = t.panel; elements = t.elements; try { return fn(); } finally { panel = k.panel; elements = k.elements; } };
const redHas = t => redUse(t)(() => redCovers(t.elements).length > 0);
/* karty z danymi pod zasłoną; liczy się to, co element rysuje pod nią, a nie sam jego prostokąt (krótki napis w szerokim polu) */
async function redLeaks(cards) {
  const out = [];
  for (const t of cards) {
    const use = redUse(t), L = use(() => { const all = t.elements.filter(e => !isOut(e)); return redUnder(all, redCovers(all)); });
    let leak = use(() => L.some(redWeb));
    for (const [e, c] of L) { if (leak) break; try { leak = (await redHits(e, c, 1, -1, use)).hit.length > 0; } catch (err) { pbWarn('redLeaks', err); leak = true; } }   // nie da się sprawdzić: lepiej zapytać
    if (leak) out.push(t);
  }
  return out;
}
function redModal(names) {
  return new Promise(done => {
    const back = document.activeElement, m = document.createElement('div'); m.id = 'red-modal'; m.className = 'fixed inset-0 z-[195] flex items-center justify-center bg-black/60 p-4';
    m.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="red-t" aria-describedby="red-d" class="w-[440px] max-w-full rounded-xl border border-ink-600 bg-ink-900 p-4 shadow-2xl"><h2 id="red-t" class="text-sm font-semibold text-ink-50">Pod zasłoną są dane</h2>
      <p id="red-d" class="mt-2 text-xs leading-relaxed text-ink-300">Zasłona „Ukryj” tylko przykrywa treść. W tym pliku nadal da się ją odczytać lub skopiować.</p>
      ${names.length ? `<p class="mt-2 max-h-24 overflow-y-auto break-words text-xs text-ink-300"><span>Karty:</span> <b class="text-ink-50" data-no-i18n>${esc(names.join(', '))}</b></p>` : ''}
      <p class="mt-2 text-[11px] leading-snug text-ink-500">Usunięcie zamienia zasłonięte elementy na obraz, na stałe także w projekcie. Cofniesz je przez Ctrl+Z.</p>
      <div class="mt-4 flex flex-wrap justify-end gap-2"><button type="button" class="btn" data-red="">Anuluj</button><button type="button" class="btn" data-red="keep">Zapisz mimo to</button><button type="button" class="btn btn-primary" data-red="clean">Usuń dane i zapisz</button></div></div>`;
    const end = v => { m.remove(); if (back && back.isConnected) back.focus(); done(v); };
    m.addEventListener('click', e => { const b = e.target.closest('[data-red]'); if (b) end(b.dataset.red); else if (e.target === m) end(''); });
    m.addEventListener('keydown', e => {
      e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); end(''); }
      if (e.key === 'Tab') { e.preventDefault(); const l = [...m.querySelectorAll('button')], i = l.indexOf(document.activeElement); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); }
    });
    document.body.appendChild(m); m.querySelector('[data-red=clean]').focus();
  });
}
/* '' = rezygnacja, 'keep' = zapis bez zmian, 'clean' = dane usunięte, można zapisać */
async function redAsk(cards) {
  if ($('#red-modal')) return '';
  stashTab(); const list = cards.filter(redHas), bad = list.length ? await redLeaks(list) : [];
  if (!bad.length) return 'keep';
  const a = await redModal(tabs.length > 1 && cards.length > 1 ? bad.map(t => t.panel.title || '–') : []); if (a !== 'clean') return a;
  const from = activeTab;
  for (const t of bad) { switchTab(t.id); await redactBlurs(); }
  switchTab(from); stashTab();
  return (await redLeaks(bad.map(t => tabs.find(x => x.id === t.id)).filter(Boolean))).length ? '' : a;   // nie udało się usunąć: powód podał już redactBlurs, a plik z danymi nie powstaje
}
let redPass = '', redAsking = false;
/* true = zapis poczeka na odpowiedź; bez zasłon na kartach nic się nie zmienia i zapis rusza od razu */
function redGuard(act) {
  const all = redAll(act); if (all === null || redPass === act) return false;
  stashTab(); const cards = all ? tabs : tabs.filter(t => t.id === activeTab); if (!cards.some(redHas)) return false;
  if (redAsking) return true; redAsking = true;
  redAsk(cards).catch(err => { console.error(err); return 'keep'; }).then(a => { redAsking = false; if (a) { redPass = act; try { cmdAct(act); } finally { redPass = ''; } } });
  return true;
}
