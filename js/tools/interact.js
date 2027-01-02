'use strict';
/* =====================================================================
   INTERAKCJA: przeciąganie z palety, przesuwanie, zmiana rozmiaru i obrót (resizeRot), zaznaczanie, edycja tekstu, skróty klawiszowe
   ===================================================================== */
$('#palette').addEventListener('dragstart', e => {
  const t = e.target.closest('[data-type]'); if (!t) return;
  e.dataTransfer.setData('application/x-pb-type', t.dataset.type); e.dataTransfer.effectAllowed = 'copy';
});
$('#palette').addEventListener('click', e => {
  const t = e.target.closest('[data-type]'); if (!t || ui.live) return;
  const off = (elements.length % 6) * 16;
  addEl(t.dataset.type, panel.width / 2 + off, panel.height / 2 + off);
});
const toPanel = e => { const r = board.getBoundingClientRect(); return { x:(e.clientX - r.left) / ui.zoom, y:(e.clientY - r.top) / ui.zoom }; };
/* Celownik przy przeciąganiu elementu z palety: biały rdzeń z czarną obwódką – czytelny na każdym tle (jasnym, ciemnym, środkowym) */
const dropCross = document.createElement('div');
dropCross.id = 'dropcross';
dropCross.innerHTML = '<svg width="36" height="36" viewBox="-18 -18 36 36" aria-hidden="true"><path d="M-14 0H14M0 -14V14" stroke="#000" stroke-opacity=".85" stroke-width="4" stroke-linecap="round"/><path d="M-14 0H14M0 -14V14" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
document.body.appendChild(dropCross);
const showCross = e => { dropCross.style.display = 'block'; dropCross.style.left = e.clientX + 'px'; dropCross.style.top = e.clientY + 'px'; };
const hideCross = () => { dropCross.style.display = 'none'; board.classList.remove('drop'); };
document.addEventListener('dragend', hideCross);
document.addEventListener('drop', hideCross, true);
window.addEventListener('blur', hideCross);
board.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('application/x-pb-type')) { e.preventDefault(); board.classList.add('drop'); showCross(e); } });
board.addEventListener('dragleave', e => { if (!e.relatedTarget || !board.contains(e.relatedTarget)) hideCross(); });
board.addEventListener('drop', e => {
  hideCross();
  const type = e.dataTransfer.getData('application/x-pb-type'); if (!type || ui.live) return;
  e.preventDefault(); const p = toPanel(e); addEl(type, p.x, p.y);
});

const marquee = $('#marquee');
const pointAt = e => (document.elementsFromPoint(e.clientX, e.clientY).find(n => n.classList && n.classList.contains('el')) || null);

board.addEventListener('pointerdown', e => {
  if (ui.live || e.button !== 0) return;
  const ug = e.target.closest('.ug');
  if (ug && ui.tool === 'select' && !ui.crop) { e.preventDefault(); drag = { mode:'guide', gi:+ug.dataset.gi, moved:true, sx:e.clientX, sy:e.clientY, cx:e.clientX, cy:e.clientY }; return; }
  if (ui.crop) {
    const h = e.target.closest('.chdl'), inWin = e.target.closest('#cropwin');
    if (h || inWin) { e.preventDefault(); const c = ui.crop; drag = { mode:'crop', dir:h ? h.dataset.h : 'move', sx:e.clientX, sy:e.clientY, x0:c.x, y0:c.y, w0:c.w, h0:c.h, moved:true }; }
    else endCrop(true);
    return;
  }
  if (REGION_TOOLS.includes(ui.tool)) { startRegion(e); return; }
  if (ui.tool === 'fill') { e.preventDefault(); fillAt(e); return; }
  if (ui.tool === 'pick') { e.preventDefault(); pickFromBoard(e); return; }
  if (ui.tool !== 'select') { startDraw(e); return; }
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  const node = e.target.closest('.el');
  if (!node) { startMarquee(e); return; }
  const el = byId(node.dataset.id); if (!el) return;
  e.preventDefault();
  const additive = e.shiftKey || e.ctrlKey || e.metaKey || !!ui.multi;
  const gids = e.altKey ? [el.id] : grp([el.id]);   // Alt = pojedynczy element z grupy
  if (additive && !(el.type === 'table' && selIds.length === 1 && selIds[0] === el.id)) { setSel(selIds.includes(el.id) ? selIds.filter(i => !gids.includes(i)) : [...new Set([...selIds, ...gids])]); return; }
  const handle = e.target.closest('.hdl');
  if (!selIds.includes(el.id)) setSel(gids);
  if (isLock(el)) return;
  let hdir = handle?.dataset.h;
  if (hdir && isPoly(el) && /^m\d+$/.test(hdir) && selIds.length === 1) hdir = 'v' + insertVertex(el, +hdir.slice(1));   // kropka na środku odcinka: dodaje punkt i od razu go przeciąga
  let moving = selected().filter(x => !isLock(x));
  if (!handle) {   // kontener z włączonym „Przesuwaj elementy wewnątrz” zabiera elementy leżące w jego granicach
    const carried = new Set(moving.map(x => x.id));
    moving.filter(x => x.type === 'box' && x.carry).forEach(b => elements.forEach(o => {
      if (!carried.has(o.id) && !isHid(o) && !isLock(o) && o !== b && o.x >= b.x && o.y >= b.y && o.x + o.w <= b.x + b.w && o.y + o.h <= b.y + b.h) { carried.add(o.id); moving.push(o); }
    }));
  }
  const items = moving.map(x => ({ el:x, rot:x.rot || 0, x:x.x, y:x.y, w:x.w, h:x.h, tx:x.tx, ty:x.ty, ox:x.ox, oy:x.oy, ends:isLine(x) ? lineEnds(x) : null, q3:x.q3x !== undefined ? [x.q3x, x.q3y] : null, rad:x.radius, sri:(starOf(x) || {}).ri }));
  drag = { mode: handle ? 'resize' : 'move', dir: hdir, sx:e.clientX, sy:e.clientY, items, box: bbox(items.map(i => i.el)), moved:false, mv:new Set(items.map(i => i.el.id)) };
  if (hdir && isPoly(el) && /^v\d+$/.test(hdir) && selIds.length === 1) { drag.v = { i:+hdir.slice(1), U:penAbs(el), c0:[el.x + el.w / 2, el.y + el.h / 2] }; showTan(el, drag.v.i); }   // punkt linii łamanej / splajnu (pokazuje jego styczne)
  const tm = hdir && isPoly(el) && selIds.length === 1 ? /^t(\d+)([oi])$/.exec(hdir) : null;
  if (tm) { const i = +tm[1], P = el.pts.map(([a, b]) => [a * el.w, b * el.h]); drag.tg = { i, side:tm[2], T0:(tm[2] === 'i' ? splineIn : splineTan)(P, penClosed(el), fxNum(el.splT, 0, 200, 100) / 100, i, splineTn(el, el.w, el.h)) }; }   // uchwyt styczny splajnu
});
function startMarquee(e) {
  e.preventDefault();
  const p = toPanel(e);
  drag = { mode:'marquee', sx:e.clientX, sy:e.clientY, ox:p.x, oy:p.y, base: e.shiftKey || ui.multi ? [...selIds] : [], add:e.shiftKey || !!ui.multi, moved:false, ids:[] };
}
area.addEventListener('pointerdown', e => {
  if (ui.live || e.target.closest('#board, #ftb, #rbar') || e.button !== 0) return;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (e.target === area || e.target.closest('#area-inner')) { if (!e.shiftKey && !ui.multi) setSel([]); }
});

document.addEventListener('pointermove', e => {
  if (!drag) return;
  const z = ui.zoom, dx = (e.clientX - drag.sx) / z, dy = (e.clientY - drag.sy) / z;
  if (!drag.moved) { if (Math.hypot(dx, dy) * z < 3) return; drag.moved = true; ftb.classList.add('hidden'); ftb.classList.remove('flex'); }

  if (drag.mode === 'draw') { drawMove(e); return; }
  if (drag.mode === 'region') { regionMove(e); return; }
  if (drag.mode === 'crop') { cropMove(e); return; }
  if (drag.mode === 'guide') { guideMove(e); return; }

  if (drag.mode === 'marquee') {
    const p = toPanel(e), x1 = Math.min(p.x, drag.ox), y1 = Math.min(p.y, drag.oy), x2 = Math.max(p.x, drag.ox), y2 = Math.max(p.y, drag.oy);
    Object.assign(marquee.style, { display:'block', left:x1 * z + 'px', top:y1 * z + 'px', width:(x2 - x1) * z + 'px', height:(y2 - y1) * z + 'px' });
    const hit = elements.filter(el => !isHid(el) && el.x < x2 && el.x + el.w > x1 && el.y < y2 && el.y + el.h > y1).map(el => el.id);
    drag.ids = [...new Set([...drag.base, ...hit])];
    $$('.el', board).forEach(n => n.classList.toggle('sel', drag.ids.includes(n.dataset.id)));
    return;
  }

  clearGuides();
  const gs = ui.grid && !e.altKey ? GRID : 0, sn = v => gs ? Math.round(v / gs) * gs : Math.round(v);

  if (drag.mode === 'move') {
    const b = drag.box; let nx = sn(b.x + dx), ny = sn(b.y + dy);
    if (ui.guides && !e.altKey) {
      const tol = 6 / z, xs = [0, panel.width / 2, panel.width], ys = [0, panel.height / 2, panel.height];
      (panel.guides || []).forEach(g => (g.a === 'v' ? xs : ys).push(g.p));
      elements.forEach(o => { if (selIds.includes(o.id) || drag.mv.has(o.id) || isHid(o)) return; xs.push(o.x, o.x + o.w / 2, o.x + o.w); ys.push(o.y, o.y + o.h / 2, o.y + o.h); });
      const fit = (pos, size, ts) => { let best = null; for (const t of ts) for (const off of [0, size / 2, size]) { const d = t - (pos + off); if (Math.abs(d) <= tol && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, t }; } return best; };
      const fx = fit(nx, b.w, xs); if (fx) { nx = Math.round(nx + fx.d); addGuide('v', fx.t); }
      const fy = fit(ny, b.h, ys); if (fy) { ny = Math.round(ny + fy.d); addGuide('h', fy.t); }
    }
    unpin(drag.items.map(it => it.el), drag.mv);
    drag.items.forEach(it => { it.el.x = Math.round(it.x + nx - b.x); it.el.y = Math.round(it.y + ny - b.y); applyPos(it.el); });
    syncLinks(drag.mv);
    measure(drag.items.map(i => i.el));
  } else {
    const o = drag.items[0], el = o.el, d = drag.dir, MIN = 8;
    if (el.an && !isLine(el)) delete el.an;   // zmiana rozmiaru odpina przyklejoną figurę
    if (drag.v) { dragVertex(e, el, dx, dy); syncGeom(); renderStatus(); return; }
    if (drag.tg) { dragTan(e, el, dx, dy); return; }
    if (d === 'rad' || d === 'sri') { dragParam(o, d, dx, dy); syncGeom(); renderStatus(); return; }
    if (d === 'tail' || d === 'bend' || d === 'p1' || d === 'p2' || d === 'p3') { drag.ctrl = e.ctrlKey || e.metaKey; dragPoint(e, o, d, dx, dy); syncGeom(); renderStatus(); return; }
    if (d === 'rot') {
      rotateMove(e, el); syncGeom(); renderStatus();
      const t = el.rot * Math.PI / 180, off = el.h / 2 + 56 / z, L = document.createElement('div');   // etykieta kąta nad uchwytem
      L.className = 'gl lb sz'; L.textContent = el.rot + '°';
      L.style.left = el.x + el.w / 2 + Math.sin(t) * off + 'px'; L.style.top = el.y + el.h / 2 - Math.cos(t) * off + 'px';
      board.appendChild(L); return;
    }
    const th = o.rot * Math.PI / 180, prop = d.length === 2 && !e.shiftKey && !isLine(el);   // narożnik = równo w obu osiach (Shift = swobodnie)
    if (prop || th) { resizeRot(o, el, d, dx, dy, th, prop, MIN); applyPos(el); syncLinks(new Set([el.id])); measure([el]); if (ANN.includes(el.type)) refreshEl(el); syncGeom(); renderStatus(); return; }
    let x = o.x, y = o.y, w = o.w, h = o.h;
    if (d.includes('e')) w = Math.max(MIN, sn(o.x + o.w + dx) - o.x);
    if (d.includes('s')) h = Math.max(MIN, sn(o.y + o.h + dy) - o.y);
    if (d.includes('w')) { x = Math.min(sn(o.x + dx), o.x + o.w - MIN); w = o.x + o.w - x; }
    if (d.includes('n')) { y = Math.min(sn(o.y + dy), o.y + o.h - MIN); h = o.y + o.h - y; }
    Object.assign(el, { x, y, w, h }); applyPos(el); syncLinks(new Set([el.id]));
    measure([el]);
    if (ANN.includes(el.type)) refreshEl(el);
  }
  syncGeom(); renderStatus();
});
// zmiana rozmiaru z uwzględnieniem obrotu; przeciwległy punkt (kotwica) zostaje w miejscu
function resizeRot(o, el, d, dx, dy, th, prop, MIN) {
  const c = Math.cos(th), s = Math.sin(th), lx = dx * c + dy * s, ly = -dx * s + dy * c;
  const sx = d.includes('e') ? 1 : d.includes('w') ? -1 : 0, sy = d.includes('s') ? 1 : d.includes('n') ? -1 : 0;
  let w = o.w + sx * lx, h = o.h + sy * ly;
  if (prop) { const k = Math.max(w / o.w, h / o.h, MIN / o.w, MIN / o.h); w = o.w * k; h = o.h * k; }
  else { w = sx ? Math.max(MIN, w) : o.w; h = sy ? Math.max(MIN, h) : o.h; }
  const ax = -sx * o.w / 2, ay = -sy * o.h / 2, ocx = o.x + o.w / 2, ocy = o.y + o.h / 2;
  const Ax = ocx + ax * c - ay * s, Ay = ocy + ax * s + ay * c;
  const nx = -sx * w / 2, ny = -sy * h / 2, ncx = Ax - (nx * c - ny * s), ncy = Ay - (nx * s + ny * c);
  Object.assign(el, { x:Math.round(ncx - w / 2), y:Math.round(ncy - h / 2), w:Math.round(w), h:Math.round(h) });
}
function rotateMove(e, el) {
  const r = board.getBoundingClientRect(), z = ui.zoom, cx = r.left + (el.x + el.w / 2) * z, cy = r.top + (el.y + el.h / 2) * z;
  let a = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI + 90;
  a = ((a % 360) + 360) % 360;
  if (e.shiftKey) a = Math.round(a / 15) * 15; else { const m = Math.round(a / 45) * 45; if (Math.abs(a - m) < 2.5) a = m; }
  el.rot = Math.round(a) % 360; applyPos(el);
}
function syncGeom() {
  const e = selected()[0]; if (!e || selIds.length !== 1) return;
  ['x','y','w','h','rot'].forEach(k => { const i = inspector.querySelector(`[data-prop="${k}"]`); if (i) i.value = e[k]; });
}
function endDrag() {
  if (!drag) return;
  const d = drag; drag = null; clearGuides(); marquee.style.display = 'none';
  if (d.mode === 'draw') { finishDraw(d); return; }
  if (d.mode === 'region') { finishRegion(d); return; }
  if (d.mode === 'crop') return;
  if (d.mode === 'guide') {
    const a = area.getBoundingClientRect(), g = panel.guides[d.gi];
    if (g && (g.a === 'h' ? d.cy < a.top + 2 : d.cx < a.left + 2)) panel.guides.splice(d.gi, 1);
    commit(); renderBoard(); return;
  }
  if (d.mode === 'marquee') {
    if (d.moved) setSel(grp(d.ids)); else if (!d.add) setSel([]);
    return;
  }
  let attached = false;
  if (d.mode === 'resize' && (d.dir === 'p1' || d.dir === 'p2') && d.moved && d.ctrl) attached = attachEnd(d.items[0].el, d.dir);   // Ctrl przy puszczeniu = połącz z elementem pod końcem
  if (!d.moved && d.mode === 'move' && d.items.length === 1 && d.items[0].el.type === 'tabs' && tabClick(d.items[0].el, d.sx, d.sy)) return;
  if (d.moved) { commit(); if (attached) refresh(); else { renderFtb(); renderInspector(); } }
}
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);

board.addEventListener('dblclick', e => {
  if (ui.live || ui.tool !== 'select') return;
  const th = e.target.closest && e.target.closest('.hdl.tg');   // dwuklik na uchwycie stycznej: automatyczna krzywizna w tym punkcie
  if (th) { const pe = selected()[0]; if (pe && !isLock(pe)) { const i = +/^t(\d+)/.exec(th.dataset.h)[1]; ['tn', 'ti'].forEach(k => { if (pe[k]) { pe[k][i] = null; if (!pe[k].some(Boolean)) delete pe[k]; } }); if (pe.tm) { delete pe.tm[i]; if (!pe.tm.some(Boolean)) delete pe.tm; } commit(); refreshEl(pe); renderInspector(); } return; }
  const vh = e.target.closest && e.target.closest('.hdl.vtx');   // dwuklik na punkcie linii łamanej / splajnu usuwa go
  if (vh) { const pe = selected()[0]; if (pe && isPoly(pe) && selIds.length === 1 && !isLock(pe)) removeVertex(pe, +vh.dataset.h.slice(1)); return; }
  const node = pointAt(e); if (!node) return;
  const el = byId(node.dataset.id);
  if (el && el.type === 'image' && imgSrc(el, false)) { startCrop(el.id); return; }
  if (el && el.type === 'html') { setSel([el.id]); setInspTab('content'); inspector.querySelector('[data-prop="code"]')?.focus(); return; }
  if (el && el.type === 'table') { if (!isLock(el)) { const h = tblCellAt(el, e); openCellEditor(el, h.r, h.c); } return; }
  editEl(el);
});
function editRich(el, node) {
  const ed = document.createElement('div');
  ed.className = 'inline-edit select-text'; ed.contentEditable = 'true'; ed.style.overflow = 'auto';
  ed.style.cssText += textCss(el); node.classList.add('editing');
  ed.innerHTML = cleanHtml(el.label, 'store');
  node.appendChild(ed); ed.focus();
  const rg = document.createRange(); rg.selectNodeContents(ed); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(rg);
  ui.richEd = ed; let done = false;
  const finish = ok => {
    if (done) return; done = true; ui.richEd = null;
    if (ok) { const v = cleanHtml(ed.innerHTML, 'store'); if (v !== el.label) { el.label = v; commit(); } }
    refresh();
  };
  ed.addEventListener('blur', () => { if (!ui.richHold) finish(true); });   // pytanie o adres linku zabiera fokus, ale nie kończy edycji
  ed.addEventListener('pointerdown', ev => ev.stopPropagation());
  ed.addEventListener('paste', ev => { ev.stopPropagation(); ev.preventDefault(); document.execCommand('insertText', false, (ev.clipboardData || window.clipboardData).getData('text/plain')); });
  ed.addEventListener('keydown', ev => {
    ev.stopPropagation();
    if (ev.key === 'Escape') finish(false);
    else if (ev.key === 'Enter' && ev.ctrlKey) { ev.preventDefault(); finish(true); }
    else if (ev.key.toLowerCase() === 'k' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); richCmd('link'); }
  });
}
function richCmd(p) {
  const ed = ui.richEd;
  if (!ed || !ed.isConnected) { toast('Kliknij dwukrotnie tekst, aby go edytować – potem formatuj zaznaczony fragment'); return; }
  ed.focus();
  if (p === 'link') {
    const sl = getSelection(), saved = sl.rangeCount ? sl.getRangeAt(0).cloneRange() : null;
    const at = saved && saved.startContainer, a = at && (at.nodeType === 1 ? at : at.parentElement).closest('a');
    ui.richHold = true;
    askText('Link we fragmencie tekstu', 'Adres linku', (a && ed.contains(a) && a.getAttribute('href')) || 'https://', { hint:'Puste pole usuwa link' }).then(u => {
      ui.richHold = false; if (!ed.isConnected) return;
      ed.focus(); if (saved) { sl.removeAllRanges(); sl.addRange(saved); }
      if (u !== null) document.execCommand(u.trim() && u.trim() !== 'https://' ? 'createLink' : 'unlink', false, u.trim());
    });
  } else if (p === 'clear') { document.execCommand('removeFormat'); document.execCommand('unlink'); }
  else document.execCommand({ b:'bold', i:'italic', u:'underline' }[p] || 'bold');
}
/* edycja listy w miejscu: prawdziwa lista (kropki / numery), Enter = nowa pozycja */
function editList(el, node) {
  const tg = el.tag, ed = document.createElement(tg);
  const ls = tg === 'ol' ? 'decimal' : el.marker === 'check' ? '"✔  "' : 'disc';
  ed.className = 'inline-edit select-text'; ed.contentEditable = 'true';
  ed.style.cssText += textCss(el) + `display:block;list-style:${ls};padding:2px 6px 2px 1.7em;`;
  const items = String(el.label).split('\n').filter(s => s.trim());
  ed.innerHTML = (items.length ? items : ['']).map(s => `<li>${esc(s)}</li>`).join('');
  node.classList.add('editing'); node.appendChild(ed); ed.focus();
  const rg = document.createRange(); rg.selectNodeContents(ed); rg.collapse(false); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(rg);
  let done = false;
  const finish = ok => {
    if (done) return; done = true;
    if (ok) {
      const li = [...ed.querySelectorAll('li')].map(x => x.innerText.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
      const v = (li.length ? li : ed.innerText.split('\n').map(s => s.trim()).filter(Boolean)).join('\n');
      if (v !== el.label) { el.label = v; commit(); }
    }
    refresh();
  };
  ed.addEventListener('blur', () => finish(true));
  ed.addEventListener('pointerdown', ev => ev.stopPropagation());
  ed.addEventListener('paste', ev => { ev.stopPropagation(); ev.preventDefault(); document.execCommand('insertText', false, (ev.clipboardData || window.clipboardData).getData('text/plain')); });
  ed.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Escape') finish(false); else if (ev.key === 'Enter' && ev.ctrlKey) { ev.preventDefault(); finish(true); } });
}
function editEl(el) {
  if (el && el.type === 'gallery' && !isLock(el)) { galPick(el.id); return; }
  if (el && el.type === 'music' && !isLock(el)) { musPick(el.id); return; }
  if (!el || isLock(el) || NO_EDIT.includes(el.type)) return;
  const node = board.querySelector(`.el[data-id="${el.id}"]`); if (!node) return;
  if (el.type === 'image' && String(el.src).startsWith('pbimg:')) { pickImage(el.id); return; }
  if (el.type === 'text' && el.rich) return editRich(el, node);
  if (el.type === 'text' && (el.tag === 'ul' || el.tag === 'ol')) return editList(el, node);
  const prop = el.type === 'image' ? 'src' : 'label';
  const multi = ['textarea', 'box', 'text', 'callout'].includes(el.type);
  const inp = document.createElement(multi ? 'textarea' : 'input');
  inp.className = 'inline-edit select-text'; inp.value = el[prop] || '';
  inp.style.cssText += textCss(el); node.classList.add('editing'); if (['heading', 'text', 'textarea'].includes(el.type) === false && el.type !== 'callout' && el.type !== 'box') inp.style.whiteSpace = 'nowrap';
  if (el.type === 'image') inp.placeholder = 'Adres URL obrazka…';
  node.appendChild(inp); inp.focus(); inp.select();
  let done = false;
  const finish = ok => { if (done) return; done = true; if (ok && inp.value !== el[prop]) { el[prop] = inp.value; commit(); } refresh(); };
  inp.addEventListener('blur', () => finish(true));
  inp.addEventListener('pointerdown', ev => ev.stopPropagation());
  inp.addEventListener('keydown', ev => {
    ev.stopPropagation();
    if (ev.key === 'Escape') finish(false);
    else if (ev.key === 'Enter' && (!multi || ev.ctrlKey)) { ev.preventDefault(); finish(true); }
  });
}

/* =====================================================================
   SKRÓTY KLAWISZOWE
   ===================================================================== */
// element przesunięty sam odpina się od punktów i elementów, do których był przyczepiony (ids = to, co rusza się razem z nim)
function unpin(els, ids = new Set(els.map(e => e.id))) {
  els.forEach(l => {
    if (l.an) { l.an = l.an.filter(a => ids.has(a.id)); if (!l.an.length) delete l.an; }
    if (isLine(l)) ['fromId', 'toId'].forEach(k => { if (l[k] && !ids.has(l[k])) delete l[k]; });
  });
}
let nudged = false;
document.addEventListener('keydown', e => {
  if (ui.live) { if (e.key === 'Escape') setLive(false); return; }   // w Podglądzie nie ma zaznaczenia, a skróty zmieniałyby panel
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
  if (ui.crop) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); endCrop(e.key === 'Enter'); } return; }   // Enter – zatwierdź, Esc – anuluj
  const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (ctrl && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (ctrl && k === 'y') { e.preventDefault(); redo(); return; }
  if (ctrl && k === 'a') { e.preventDefault(); setSel(elements.filter(x => !isHid(x)).map(x => x.id)); return; }
  if (ctrl && k === 'd') { e.preventDefault(); duplicateSel(); return; }
  if (ctrl && k === 'g') { e.preventDefault(); e.shiftKey ? ungroupSel() : groupSel(); return; }
  if (ctrl && k === 'l') { e.preventDefault(); connectSel(); return; }
  if (ctrl && k === 'b' && selIds.length) { e.preventDefault(); const s = selected(), nv = s[0].fontWeight === '700' ? '400' : '700'; s.forEach(x => x.fontWeight = nv); commit(); refresh(); return; }
  if (ctrl && (k === 'c' || k === 'x')) { if (ui.region || selIds.length) { e.preventDefault(); doCopy(k === 'x', false); } return; }
  if (ctrl && k === 'v') {
    return;   // wklejanie obsługuje zdarzenie „paste” (obrazy i skopiowane elementy)
  }
  const tcx = selIds.length === 1 ? byId(selIds[0]) : null, rg = tcx && tcx.type === 'table' && !isLock(tcx) ? tcRange(tcx) : null;
  if (rg && !ctrl) {   // klawiatura w trybie komórek tabeli
    const R = tblRows(tcx), T = ui.tc;
    const move = (dr, dc) => { const { r, c } = tblStep(tcx, clamp(T.r2, 0, R.length - 1), clamp(T.c2, 0, R[0].length - 1), dr, dc); ui.tc = e.shiftKey ? { ...T, r2:r, c2:c } : { id:tcx.id, r1:r, c1:c, r2:r, c2:c }; refresh(); };
    if (e.key === 'Escape') { ui.tc = null; refresh(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); return move(-1, 0); }
    if (e.key === 'ArrowDown') { e.preventDefault(); return move(1, 0); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); return move(0, -1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); return move(0, 1); }
    if (e.key === 'Tab') { e.preventDefault(); return move(0, e.shiftKey ? -1 : 1); }
    if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); openCellEditor(tcx, rg.r1, rg.c1); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const RR = tblRows(tcx); for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) RR[r][c] = ''; tcx.rows = RR; commit(); refresh(); return; }
    if (e.key.length === 1 && !e.altKey) { e.preventDefault(); openCellEditor(tcx, rg.r1, rg.c1, e.key); return; }
  }
  if (e.key === 'Tab' && !ctrl && !e.altKey && selIds.length === 1 && linkable(byId(selIds[0]))) { e.preventDefault(); addChild(); return; }   // Mind Map: nowy połączony blok potomny
  if (!ctrl && !e.altKey && (ui.shapeChord > Date.now() || ui.tool === 'shapes' || !shapePop.classList.contains('hidden')) && SHAPE_BY_KEY[k]) { ui.shapeChord = 0; ui.shapeKind = SHAPE_BY_KEY[k]; setTool('shapes'); toast('Kształt: ' + SHAPE_NAME[ui.shapeKind]); return; }
  if (!ctrl && !e.altKey && k === 'k') ui.shapeChord = Date.now() + 2500;
  if (!ctrl && !e.altKey && e.key.length === 1 && TOOL_KEYS[k]) { setTool(TOOL_KEYS[k]); return; }
  if (e.key === 'Escape') { if (ui.tool !== 'select') setTool('select'); else setSel([]); return; }
  if ((e.key === 'Delete' || e.key === 'Backspace') && selIds.length) { e.preventDefault(); deleteSel(); return; }
  if (selIds.length && e.key.startsWith('Arrow')) {
    e.preventDefault();
    const step = e.shiftKey ? GRID : 1, els = selected().filter(x => !isLock(x)); unpin(els);
    els.forEach(x => {
      if (e.key === 'ArrowLeft') x.x -= step;
      if (e.key === 'ArrowRight') x.x += step;
      if (e.key === 'ArrowUp') x.y -= step;
      if (e.key === 'ArrowDown') x.y += step;
      applyPos(x);
    });
    syncLinks(els.map(x => x.id)); nudged = true; syncGeom(); positionFtb(); renderStatus();
  }
});
document.addEventListener('keyup', e => { if (nudged && e.key.startsWith('Arrow')) { nudged = false; commit(); } });

