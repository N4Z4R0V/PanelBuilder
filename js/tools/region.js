'use strict';
/* =====================================================================
   ZAZNACZANIE OBSZARU (prostokąt / lasso), pasek obszaru, wytnij / zamaluj, usuń tło, przycinanie obrazu, schowek
   ===================================================================== */
const rbar = $('#rbar');
const ptsBox = pts => { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w:Math.max(...xs) - x, h:Math.max(...ys) - y }; };
function regionSvg() {
  const r = ui.region; if (!r || ui.live) return '';
  const pts = r.pts.map(p => p.map(v => Math.round(v * 10) / 10).join(',')).join(' ');
  return `<svg class="rgn" width="${panel.width}" height="${panel.height}" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none;z-index:97">` +
    `<polygon points="${pts}" fill="rgba(59,130,246,.14)" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke"/>` +
    `<polygon class="ants" points="${pts}" fill="none" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"/></svg>`;
}
function updRegion() { const o = board.querySelector('.rgn'); if (o) o.remove(); board.insertAdjacentHTML('beforeend', regionSvg()); }
function startRegion(e) {
  e.preventDefault();
  const p = toPanel(e); ui.region = null; updRegion(); renderRegionBar();
  drag = { mode:'region', kind:ui.tool, sx:e.clientX, sy:e.clientY, ox:clamp(p.x, 0, panel.width), oy:clamp(p.y, 0, panel.height), pts:[], moved:false };
}
function regionMove(e) {
  const p = toPanel(e), x = clamp(p.x, 0, panel.width), y = clamp(p.y, 0, panel.height), d = drag;
  if (d.kind === 'rsel') {
    let px = x, py = y;
    if (e.shiftKey) { const s = Math.max(Math.abs(px - d.ox), Math.abs(py - d.oy)); px = clamp(d.ox + (px < d.ox ? -s : s), 0, panel.width); py = clamp(d.oy + (py < d.oy ? -s : s), 0, panel.height); }
    d.pts = [[d.ox, d.oy], [px, d.oy], [px, py], [d.ox, py]];
  } else {
    if (!d.pts.length) d.pts.push([d.ox, d.oy]);
    const l = d.pts[d.pts.length - 1];
    if (Math.hypot(x - l[0], y - l[1]) > 2 / ui.zoom) d.pts.push([x, y]);
  }
  ui.region = { kind:d.kind, pts:d.pts.slice() }; updRegion();
}
function finishRegion(d) {
  const r = ui.region, b = r && r.pts.length > 2 ? ptsBox(r.pts) : null;
  if (!b || b.w < 4 || b.h < 4) ui.region = null;
  refresh();
}
function renderRegionBar() {
  const r = ui.region;
  if (!r || ui.live || (drag && drag.mode === 'region')) { rbar.classList.add('hidden'); rbar.classList.remove('flex'); return; }
  const z = ui.zoom, b = ptsBox(r.pts), bt = 'btn btn-sm';
  rbar.innerHTML = `<button class="${bt}" data-act="rg:copy" title="Kopiuj zaznaczony fragment (Ctrl+C)">${ic('copy', 'w-4 h-4')} Kopiuj</button>` +
    `<button class="${bt}" data-act="rg:cut" title="Wytnij fragment ze zdjęcia (Ctrl+X) – zostanie przezroczysta dziura">${ic('cut', 'w-4 h-4')} Wytnij</button>` +
    `<button class="${bt}" data-act="rg:paste" title="Wstaw ze schowka (Ctrl+V)">${ic('paste', 'w-4 h-4')} Wstaw</button>` +
    `<button class="${bt}" data-act="rg:paint" title="Zamaluj zaznaczony fragment zdjęcia kolorem tła pobranym z krawędzi zaznaczenia (np. usunięcie starego przycisku)">${ic('fill', 'w-4 h-4')} Zamaluj</button>` +
    `<button class="${bt} !px-1.5" data-act="rg:paintc" title="Zamaluj aktualnym kolorem rysowania"><span class="inline-block h-3.5 w-3.5 rounded-sm border border-ink-500" style="background:${esc(dc())}"></span></button>` +
    `<div class="sep mx-0.5"></div><button class="${bt} ${ui.regionImg ? 'btn-on' : ''}" data-act="rg:img" title="Kopiuj / wycinaj tylko zdjęcia – bez adnotacji i innych elementów">Tylko zdjęcie</button>` +
    `<button class="ib" data-act="rg:clear" title="Odznacz obszar (Esc)">${ic('x', 'w-4 h-4')}</button>`;
  rbar.classList.remove('hidden'); rbar.classList.add('flex');
  const w = rbar.offsetWidth, h = rbar.offsetHeight;
  let top = (b.y + b.h) * z + 10; if (top + h > panel.height * z + 40) top = b.y * z - h - 10;
  rbar.style.left = Math.max(-40, Math.min(b.x * z, panel.width * z - w + 40)) + 'px'; rbar.style.top = top + 'px';
}
function regionInspector() {
  const r = ui.region, b = r ? ptsBox(r.pts) : null;
  return head(ui.tool === 'lasso' ? 'Lasso' : 'Zaznaczenie prostokątne', 'M / S') +
    `<div class="flex flex-col gap-3 p-3.5 text-[11px] leading-snug text-ink-400">
      <p>${ui.tool === 'lasso' ? 'Przeciągnij myszą, rysując dowolny kształt wokół fragmentu.' : 'Przeciągnij myszą, aby zaznaczyć prostokąt (Shift = kwadrat).'}</p>
      ${b ? `<p class="font-mono text-ink-300">Obszar: ${Math.round(b.x)}, ${Math.round(b.y)} · ${Math.round(b.w)} × ${Math.round(b.h)} px</p>
        <div class="grid grid-cols-2 gap-2"><button class="btn" data-act="rg:copy">${ic('copy')} Kopiuj</button><button class="btn" data-act="rg:cut">${ic('cut')} Wytnij</button><button class="btn" data-act="rg:paint" title="Zamaluj kolorem z krawędzi zaznaczenia">${ic('fill')} Zamaluj</button><button class="btn" data-act="rg:paintc" title="Zamaluj aktualnym kolorem rysowania">Zamaluj kolorem</button><button class="btn col-span-2" data-act="rg:paste">${ic('paste')} Wstaw ze schowka</button></div>` : ''}
      ${F.check('Tylko zdjęcia (bez adnotacji)', 'regionImg', ui.regionImg).replace('data-prop="regionImg"', 'data-prop="regionImg" data-scope="ui"')}
      <p>Kopiowanie trafia do schowka systemowego jako obraz PNG, więc można go wkleić też do innych programów. „Wytnij” robi przezroczystą dziurę w zdjęciu pod zaznaczeniem. Przycisk „Wstaw” (lub Ctrl+V) wkleja fragment jako nowy obraz.</p>
    </div>`;
}
const sysWrite = async blob => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png':blob })]); return true; } catch { return false; } };
// rasteryzacja fragmentu panelu (wielokąt pts) – zwraca PNG
async function raster(pts, kind, list, bgOn) {
  const k = clamp(Math.max(1, ...list.filter(e => e.type === 'image' && e.nw).map(e => e.nw / (e.w / (+e.cw || 1)))), 1, 3);
  const { c, s } = await panelCanvas(list, bgOn, k), b = ptsBox(pts), out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(b.w * s)); out.height = Math.max(1, Math.round(b.h * s));
  const ctx = out.getContext('2d');
  if (kind === 'lasso') { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo']((x - b.x) * s, (y - b.y) * s)); ctx.closePath(); ctx.clip(); }
  ctx.drawImage(c, b.x * s, b.y * s, b.w * s, b.h * s, 0, 0, out.width, out.height);
  const blob = await new Promise(r => out.toBlob(r, 'image/png')); if (!blob) throw new Error('canvas');
  return { blob, url:out.toDataURL('image/png'), pw:out.width, ph:out.height, w:Math.round(b.w), h:Math.round(b.h) };
}
// wymazuje obszar (wielokąt w układzie panelu) z pikseli obrazu → przezroczysta dziura
// mode: brak = wymaż (przezroczysta dziura), 'auto' = zamaluj kolorem z krawędzi zaznaczenia, inaczej = zamaluj podanym kolorem
async function eraseFromImage(el, pts, mode) {
  const src = imgSrc(el, true); if (!src) return false;
  if (+el.rot) { const a = -el.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), ox = el.x + el.w / 2, oy = el.y + el.h / 2; pts = pts.map(([x, y]) => [ox + (x - ox) * c - (y - oy) * s, oy + (x - ox) * s + (y - oy) * c]); }   // zaznaczenie w układzie nieobróconego zdjęcia
  const bb = ptsBox(pts); if (bb.x > el.x + el.w || bb.x + bb.w < el.x || bb.y > el.y + el.h || bb.y + bb.h < el.y) return false;
  const im = await loadImg(src), nw = im.naturalWidth, nh = im.naturalHeight;
  const cw = +el.cw || 1, ch = +el.ch || 1, cx = +el.cx || 0, cy = +el.cy || 0;
  let fn;
  if (cw < 1 || ch < 1 || el.fit === 'fill') fn = (px, py) => [((px - el.x) / el.w * cw + cx) * nw, ((py - el.y) / el.h * ch + cy) * nh];
  else { const s = el.fit === 'contain' ? Math.min(el.w / nw, el.h / nh) : Math.max(el.w / nw, el.h / nh), ox = (el.w - nw * s) / 2, oy = (el.h - nh * s) / 2; fn = (px, py) => [(px - el.x - ox) / s, (py - el.y - oy) / s]; }
  const c = document.createElement('canvas'); c.width = nw; c.height = nh;
  const ctx = c.getContext('2d', { willReadFrequently:true }); ctx.drawImage(im, 0, 0);
  const mp = pts.map(([x, y]) => fn(x, y));
  if (mode) {
    let col = mode;
    if (mode === 'auto') {   // mediana kolorów z punktów tuż poza krawędzią zaznaczenia
      const cxm = mp.reduce((a, q) => a + q[0], 0) / mp.length, cym = mp.reduce((a, q) => a + q[1], 0) / mp.length, ch = [[], [], []];
      for (let i = 0; i < mp.length; i++) {
        const [x1, y1] = mp[i], [x2, y2] = mp[(i + 1) % mp.length], n = Math.max(1, Math.min(40, Math.round(Math.hypot(x2 - x1, y2 - y1) / 4)));
        for (let k = 0; k < n; k++) {
          let x = x1 + (x2 - x1) * k / n, y = y1 + (y2 - y1) * k / n; const d = Math.hypot(x - cxm, y - cym) || 1;
          x = Math.round(x + (x - cxm) / d * 3); y = Math.round(y + (y - cym) / d * 3);
          if (x < 0 || y < 0 || x >= nw || y >= nh) continue;
          const px = ctx.getImageData(x, y, 1, 1).data; if (px[3] < 10) continue; ch[0].push(px[0]); ch[1].push(px[1]); ch[2].push(px[2]);
        }
      }
      const med = a => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 255; };
      col = `rgb(${med(ch[0])},${med(ch[1])},${med(ch[2])})`;
    }
    ctx.fillStyle = col;
  } else ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); mp.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a, b)); ctx.closePath(); ctx.fill();
  const key = 'img_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  regImg(key, c.toDataURL('image/png')); el.src = 'pbimg:' + key; el.nw = nw; el.nh = nh; return true;
}
// Usuwanie jednolitego tła (np. białego) ze wstawionego obrazu: wypełnienie od krawędzi po podobnych kolorach → przezroczystość
async function removeBg(el, tol) {
  try {
    const src = imgSrc(el, true); if (!src) return toast('Brak obrazu');
    const im = await loadImg(src), w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently:true }); ctx.drawImage(im, 0, 0);
    const id = ctx.getImageData(0, 0, w, h), d = id.data, th = (tol / 100) * 441, th2 = th * th;
    const at = (x, y) => (y * w + x) * 4;
    const corners = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].map(([x, y]) => d.slice(at(x, y), at(x, y) + 3));
    const bg = [0, 1, 2].map(i => { const a = corners.map(q => q[i]).sort((p, q) => p - q); return a[2]; });   // mediana narożników
    const near = i => { const dr = d[i] - bg[0], dg = d[i + 1] - bg[1], db = d[i + 2] - bg[2]; return d[i + 3] > 0 && dr * dr + dg * dg + db * db <= th2; };
    const seen = new Uint8Array(w * h), stack = [];
    const push = (x, y) => { const k = y * w + x; if (!seen[k] && near(k * 4)) { seen[k] = 1; stack.push(k); } };
    for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); } for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
    let n = 0;
    while (stack.length) { const k = stack.pop(), x = k % w, y = (k / w) | 0; d[k * 4 + 3] = 0; n++; if (x > 0) push(x - 1, y); if (x < w - 1) push(x + 1, y); if (y > 0) push(x, y - 1); if (y < h - 1) push(x, y + 1); }
    if (!n) return toast('Nie znaleziono tła do usunięcia – zwiększ tolerancję');
    ctx.putImageData(id, 0, 0);
    const key = 'img_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    regImg(key, c.toDataURL('image/png')); el.src = 'pbimg:' + key; el.nw = w; el.nh = h; commit(); refresh(); toast('Usunięto tło (tolerancja ' + tol + '%)');
  } catch (err) { console.error(err); toast('Nie udało się usunąć tła (obraz z zewnętrznego adresu?)'); }
}
async function paintRegion(color) {
  const r = ui.region; if (!r) return;
  let n = 0; for (const el of elements.filter(e => e.type === 'image' && !isHid(e))) { try { if (await eraseFromImage(el, r.pts, color)) n++; } catch (err) { console.error(err); } }
  if (n) { commit(); refresh(); toast('Zamalowano zaznaczony fragment'); } else toast('W zaznaczeniu nie ma zdjęcia');
}
async function doCopy(cut, whole) {
  try {
    if (ui.region) {
      const r = ui.region, onlyImg = ui.regionImg && !whole, list = onlyImg ? visibleEls().filter(e => e.type === 'image') : visibleEls();
      const res = await raster(r.pts, r.kind, list, !onlyImg);
      ui.buf = res; ui.lastKind = 'region'; ui.lastSize = res.blob.size;
      const ok = await sysWrite(res.blob);
      if (cut) {
        let n = 0; for (const el of elements.filter(e => e.type === 'image' && !isHid(e))) { try { if (await eraseFromImage(el, r.pts)) n++; } catch (err) { console.error(err); } }
        if (n) { commit(); refresh(); }
        toast(n ? 'Wycięto fragment – wklej go przyciskiem „Wstaw”' : 'W zaznaczeniu nie ma zdjęcia – skopiowano bez wycinania');
      } else toast(ok ? 'Skopiowano fragment do schowka' : 'Skopiowano (schowek systemowy niedostępny – „Wstaw” działa w edytorze)');
      return;
    }
    const sel = selected();
    if (sel.length) {
      clipboard = JSON.parse(JSON.stringify(sel)); clipTab = activeTab; pasteN = 0; ui.lastKind = 'els'; ui.lastSize = -1;
      const b = bbox(sel), x1 = Math.max(0, b.x), y1 = Math.max(0, b.y), x2 = Math.min(panel.width, b.x + b.w), y2 = Math.min(panel.height, b.y + b.h);
      const pic = x2 - x1 > 1 && y2 - y1 > 1 ? raster([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], 'rsel', sel.filter(e => !isHid(e)), false).catch(e => { pbWarn('auto-kopiowanie zaznaczenia', e); }) : null;
      if (cut) deleteSel();   // przed czekaniem na obraz: w tym czasie można już zaznaczyć lub wkleić coś innego
      if (pic) { const res = await pic; if (res) { ui.lastSize = res.blob.size; await sysWrite(res.blob); } }
      toast(cut ? 'Wycięto elementy' : 'Skopiowano elementy'); return;
    }
    if (whole) await copyPanelImage();
  } catch (err) { console.error(err); toast('Nie udało się skopiować w tej przeglądarce'); }
}
// cały panel jako obraz PNG do schowka (niezależnie od zaznaczenia) – do wklejenia w mailu, komunikatorze, dokumencie
async function copyPanelImage() {
  try {
    const res = await raster([[0, 0], [panel.width, 0], [panel.width, panel.height], [0, panel.height]], 'rsel', visibleEls(), true);
    ui.buf = res; ui.lastKind = 'panel'; ui.lastSize = res.blob.size;
    toast(await sysWrite(res.blob) ? 'Skopiowano cały panel jako obraz' : 'Skopiowano panel (schowek systemowy niedostępny)');
  } catch (err) { console.error(err); toast('Nie udało się skopiować w tej przeglądarce'); }
}
function pasteElements() {
  if (!clipboard.length) return false;
  pasteN++; const copies = cloneEls(clipboard, 16 * pasteN, clipTab !== activeTab); elements.push(...copies); commit(); setSel(copies.map(c => c.id)); return true;
}
// wklejenie tego, co skopiowano w edytorze (elementy albo wycinek) – bez odczytu schowka systemowego
function pasteInternal() {
  if (ui.lastKind === 'els' && pasteElements()) return true;
  if (ui.buf) { placeImage(ui.buf.url, ui.buf.pw, ui.buf.ph, 'wycinek', null, null, { w:ui.buf.w, h:ui.buf.h }); return true; }
  return false;
}
/* Odczyt schowka przyciskiem (navigator.clipboard.read) wymaga zgody przeglądarki – jej okna nie da się ominąć ani zmienić.
   Dlatego: zgoda jest → wklejamy od razu; brak zgody → nasze okienko z podpowiedzią Ctrl+V (wklejanie skrótem nie wymaga zgody)
   i przyciskiem, który świadomie wywołuje pytanie przeglądarki (Chrome zapamiętuje odpowiedź). Firefox: bez zmian (własny dymek „Wklej”). */
const clipReadState = async () => { try { return (await navigator.permissions.query({ name:'clipboard-read' })).state; } catch { return ''; } };
let pasteHelpClose = null;
function pasteHelp(denied) {
  if (pasteHelpClose) pasteHelpClose();
  const has = clipboard.length || ui.buf, d = document.createElement('div');
  d.id = 'paste-help'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Wklej ze schowka');
  d.className = 'fixed z-[300] w-[360px] max-w-[calc(100vw-16px)] rounded-xl border border-ink-600 bg-ink-900 p-4 text-xs text-ink-200 shadow-2xl';
  d.style.cssText = 'left:50%;top:96px;transform:translateX(-50%)';
  d.innerHTML = `<div class="mb-2 flex items-center gap-2 text-sm font-semibold text-ink-50">${ic('paste', 'w-4 h-4')}<span>Wklej ze schowka</span></div>` +
    `<p class="mb-2 leading-relaxed text-ink-300">Naciśnij Ctrl+V – zrzut ekranu, obraz lub tabela z Excela wklei się od razu, bez pytania przeglądarki.</p>` +
    (denied ? `<p class="mb-2 leading-relaxed text-ink-400">Wklejanie przyciskiem jest zablokowane w ustawieniach strony w przeglądarce (ikona obok adresu).</p>` : '') +
    `<div class="mt-3 flex flex-wrap justify-end gap-2">${has ? '<button type="button" class="btn" data-ph="els">Wklej skopiowane w edytorze</button>' : ''}` +
    `${denied ? '' : '<button type="button" class="btn" data-ph="allow" title="Przeglądarka raz zapyta o zgodę na odczyt schowka – potem przycisk wkleja od razu">Wklejaj jednym kliknięciem</button>'}` +
    `<button type="button" class="btn btn-on" data-ph="close">Zamknij</button></div>`;
  document.body.appendChild(d);
  const close = () => { removeEventListener('keydown', onKey, true); document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('paste', onPaste); d.remove(); pasteHelpClose = null; };
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  const onDown = e => { if (!d.contains(e.target)) close(); };
  const onPaste = () => setTimeout(close, 0);   // Ctrl+V obsługuje zwykła obsługa wklejania (export-import.js); okienko tylko się zamyka
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-ph]'); if (!b) return;
    close();
    if (b.dataset.ph === 'allow') pasteClipboard(true);
    else if (b.dataset.ph === 'els') { ui.tool = 'select'; ui.region = null; if (!pasteInternal()) toast('Schowek jest pusty'); }
  });
  addEventListener('keydown', onKey, true); document.addEventListener('pointerdown', onDown, true); document.addEventListener('paste', onPaste);
  pasteHelpClose = close;
  d.querySelector('[data-ph="close"]').focus();
}
async function pasteClipboard(ask) {
  if (!ask && navigator.clipboard && navigator.clipboard.read) {
    const st = await clipReadState();
    if (st === 'prompt' || st === 'denied') { pasteHelp(st === 'denied'); return; }
  }
  ui.tool = 'select'; ui.region = null;
  try {
    for (const it of await navigator.clipboard.read()) {
      const read = async k => it.types.includes(k) ? (await it.getType(k)).text() : '', cells = csvClip(await read('text/html'), await read('text/plain')); if (cells) { csvPaste(cells); return; }
      const t = it.types.find(x => /^image\//.test(x)); if (!t) continue;
      const blob = await it.getType(t);
      if (ui.lastKind === 'els' && clipboard.length && blob.size === ui.lastSize) break;
      const same = ui.buf && ui.buf.blob.size === blob.size;
      await insertImageFile(new File([blob], 'schowek.png', { type:t }), null, null, same ? { w:ui.buf.w, h:ui.buf.h } : null); return;
    }
  } catch {}
  if (pasteInternal()) return;
  refresh(); toast('Schowek jest pusty');
}

/* --- przycinanie obrazu (jak „Przytnij obraz” w Prezentacjach Google) --- */
function startCrop(id) {
  const el = byId(id); if (!el || el.type !== 'image' || !imgSrc(el, false)) return;
  const cw = +el.cw || 1, ch = +el.ch || 1, fw = el.w / cw, fh = el.h / ch;
  ui.crop = { id, fx:el.x - (+el.cx || 0) * fw, fy:el.y - (+el.cy || 0) * fh, fw, fh, x:el.x, y:el.y, w:el.w, h:el.h };
  selIds = [id]; refresh(); toast('Przycinanie: przeciągnij uchwyty · Enter lub klik poza obrazem – zatwierdź · Esc – anuluj');
}
// „Cały obraz”: okno przycinania obejmuje cały oryginał (bez zatwierdzania – można dalej poprawiać)
function cropFull() {
  const c = ui.crop; if (!c) return;
  Object.assign(c, { x:Math.round(c.fx), y:Math.round(c.fy), w:Math.round(c.fw), h:Math.round(c.fh) }); renderCrop();
}
function endCrop(apply) {
  const c = ui.crop; if (!c) return;
  ui.crop = null;
  const el = byId(c.id);
  if (apply && el && (c.x !== el.x || c.y !== el.y || c.w !== el.w || c.h !== el.h)) {
    el.cx = +((c.x - c.fx) / c.fw).toFixed(5); el.cy = +((c.y - c.fy) / c.fh).toFixed(5);
    el.cw = +(c.w / c.fw).toFixed(5); el.ch = +(c.h / c.fh).toFixed(5);
    // przycięte zdjęcie ma inny środek obrotu: przesunięcie zostawia widoczny fragment na swoim miejscu
    const a = (+el.rot || 0) * Math.PI / 180, mx = c.x + c.w / 2 - el.x - el.w / 2, my = c.y + c.h / 2 - el.y - el.h / 2;
    el.x = Math.round(c.x + mx * (Math.cos(a) - 1) - my * Math.sin(a)); el.y = Math.round(c.y + mx * Math.sin(a) + my * (Math.cos(a) - 1)); el.w = c.w; el.h = c.h;
    commit();
  }
  refresh();
}
function renderCrop() {
  const c = ui.crop, el = byId(c.id); if (!el) return;
  $('#cropov')?.remove();
  const src = esc(imgSrc(el, false)), hs = ['nw','n','ne','e','se','s','sw','w'].map(d => `<i class="hdl chdl" data-h="${d}"></i>`).join('');
  board.insertAdjacentHTML('beforeend',
    `<div id="cropov" style="position:absolute;inset:0;z-index:50;">` +
    `<img src="${src}" style="position:absolute;max-width:none;pointer-events:none;opacity:.35;left:${c.fx}px;top:${c.fy}px;width:${c.fw}px;height:${c.fh}px;">` +
    `<div id="cropwin" style="position:absolute;left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;cursor:move;outline:${ui.zoom < 1 ? 2 / ui.zoom : 2}px solid #fff;box-shadow:0 0 0 ${1 / ui.zoom}px #000;">` +
    `<div style="position:absolute;inset:0;overflow:hidden;pointer-events:none;"><img src="${src}" style="position:absolute;max-width:none;left:${c.fx - c.x}px;top:${c.fy - c.y}px;width:${c.fw}px;height:${c.fh}px;"></div>${hs}</div>` +
    `</div>`);
  cropBar();
}
/* pasek pod oknem przycinania: Zatwierdź / Cały obraz / Anuluj + wymiar. Leży w pływającym pasku narzędzi (#ftb) obok planszy,
   a nie na planszy – plansza to treść użytkownika, której tłumaczenie interfejsu nie dotyka. */
function cropBar() {
  const c = ui.crop; if (!c) return;
  const full = c.x === Math.round(c.fx) && c.y === Math.round(c.fy) && c.w === Math.round(c.fw) && c.h === Math.round(c.fh);
  ftb.innerHTML = `<div id="cropbar" class="flex items-center gap-1 text-xs text-ink-200">` +
    `<button type="button" class="btn btn-on !h-7" data-act="cropend:ok" title="Enter">${ic('check', 'w-4 h-4')} Zatwierdź</button>` +
    `<button type="button" class="btn !h-7" data-act="cropend:full" ${full ? 'disabled' : ''} title="Pokaż cały oryginał – potem możesz przyciąć od nowa">Cały obraz</button>` +
    `<button type="button" class="btn !h-7" data-act="cropend:cancel" title="Esc">Anuluj</button>` +
    `<span class="px-1.5 text-[11px] text-ink-400">${c.w} × ${c.h} px</span></div>`;
  ftb.classList.remove('hidden'); ftb.classList.add('flex');
  const z = ui.zoom;
  ftb.style.left = Math.max(-40, Math.min(c.x * z, panel.width * z - ftb.offsetWidth + 40)) + 'px';
  ftb.style.top = (c.y + c.h) * z + 12 + 'px';
}
function cropMove(e) {
  const c = ui.crop, d = drag.dir, dx = (e.clientX - drag.sx) / ui.zoom, dy = (e.clientY - drag.sy) / ui.zoom, M = 16;
  let x = drag.x0, y = drag.y0, w = drag.w0, h = drag.h0;
  const L = c.fx, T = c.fy, R = c.fx + c.fw, B = c.fy + c.fh;
  if (d === 'move') { x = clamp(x + dx, L, R - w); y = clamp(y + dy, T, B - h); }
  else {
    if (d.includes('e')) w = clamp(w + dx, M, R - x);
    if (d.includes('s')) h = clamp(h + dy, M, B - y);
    if (d.includes('w')) { const nx = clamp(x + dx, L, x + w - M); w += x - nx; x = nx; }
    if (d.includes('n')) { const ny = clamp(y + dy, T, y + h - M); h += y - ny; y = ny; }
  }
  Object.assign(c, { x:Math.round(x), y:Math.round(y), w:Math.round(w), h:Math.round(h) });
  renderCrop();
}
/* edycja hipertekstu (contenteditable): Ctrl+B/I/U, Ctrl+K = link */
