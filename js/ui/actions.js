'use strict';
/* =====================================================================
   AKCJE (delegowane data-act)
   ===================================================================== */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const [k, p, ...r] = a.dataset.act.split(':'), v = r.join(':');
  const els = selected();
  const wr = PB.dispatchAction(els, k, p, v);   // akcje widgetĂłw (tbl:*, tc:*, calnav:*, iconset:* â€¦)
  if (wr !== null) { if (wr) { commit(); refresh(); } return; }  switch (k) {
    case 'ltab': ui.ltab = p; renderLeftTabs(); return;
    case 'tool': setTool(p); if (p === 'shapes') toggleShapePop(a); else { shapePop.classList.add('hidden'); grpPop.classList.add('hidden'); } return;
    case 'rich': richCmd(p); return;
    case 'variant': els.forEach(x => { if (x.type === 'text' || x.type === 'heading') applyVariant(x, p); }); break;
    case 'case': {
      if (p === 'menu') { ui.caseMenu = !ui.caseMenu; renderFtb(); return; }
      ui.caseMenu = false;
      els.forEach(x => {
        if (x.type === 'table') {
          const rg = tcRange(x), R = tblRows(x); if (!rg) return;
          for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) R[r][c] = caseConv(p, R[r][c]);
          x.rows = R;
        } else if (HAS_TEXT.includes(x.type)) { x.label = caseConv(p, x.label); if (x.uppercase) x.uppercase = false; }
      });
      break;
    }
    case 'ly': if (layerOp(p, v)) break; return;
    case 'elmv': if (moveElOrder(p, v)) break; return;
    case 'theme': applyPanelTheme(p); return;
    case 'themeann': toggleThemeAnn(); return;
    case 'group': groupSel(); return;
    case 'ungroup': ungroupSel(); return;
    case 'connect': connectSel(); return;
    case 'addchild': addChild(); return;
    case 'unlink': els.forEach(x => { delete x.fromId; delete x.toId; }); break;
    case 'straighten': els.forEach(x => { delete x.ox; delete x.oy; }); break;
    case 'panel': {
      if (p === 'margin') { const m = clamp(Math.round(+($('#margin-val') || {}).value) || 0, 0, 1000); if (!m) return toast('Podaj margines większy niż 0 px'); ui.margin = m; panel.width += 2 * m; panel.height += 2 * m; elements.forEach(x => { x.x += m; x.y += m; }); panel.guides = (panel.guides || []).map(g => ({ ...g, p: g.p + m })); }
      else if (p === 'fit') {
        const list = elements.filter(x => !isHid(x)); if (!list.length) return toast('Brak elementów do dopasowania');
        const bb = bbox(list), m = 0;
        elements.forEach(x => { x.x -= bb.x - m; x.y -= bb.y - m; }); panel.guides = (panel.guides || []).map(g => ({ ...g, p: g.p - (g.a === 'v' ? bb.x : bb.y) + m }));
        panel.width = clamp(Math.round(bb.w + 2 * m), 1, 3840); panel.height = clamp(Math.round(bb.h + 2 * m), 1, 3840);
      }
      break;
    }
    case 'clearguides': panel.guides = []; break;
    case 'resetrot': els.forEach(x => { x.rot = 0; }); break;
    case 'crop': if (els[0]) startCrop(els[0].id); return;
    case 'qs': qsColor(p, true); return;
    case 'insertimg': pickImage(null); return;
    case 'pin': ui.sticky = !ui.sticky; syncToolbar(); return;
    case 'png': if (p) localStorage.setItem('panelbuilder_pngscale', p); closeSaveMenu(); exportPng(); return;
    case 'svg': exportSvg(); return;
    case 'dljsonall': saveAllJson(); return;
    case 'dljson': saveBlob(new Blob([projectJson()], { type:'application/json' }), fileBase() + '.json').then(ok => ok && toast('Zapisano plik JSON')); return;
    case 'dlhtml': saveBlob(new Blob([exportHtml()], { type:'text/html' }), fileBase() + '.html').then(ok => ok && toast('Zapisano plik HTML')); return;
    case 'fragcopy': copyText(exportFragment()).then(ok => toast(ok ? 'Skopiowano fragment HTML – wklej go w kod swojej strony' : 'Nie udało się skopiować – użyj „Fragment HTML” (plik)')); return;
    case 'fragdl': saveBlob(new Blob([exportFragment()], { type:'text/html' }), fileBase() + '-fragment.html').then(ok => ok && toast('Zapisano fragment HTML')); return;
    case 'ifrcopy': copyText(exportIframe()).then(ok => toast(ok ? 'Skopiowano kod iframe – wklej go w kod swojej strony' : 'Nie udało się skopiować – użyj „Iframe” (plik)')); return;
    case 'ifrdl': saveBlob(new Blob([exportIframe()], { type:'text/html' }), fileBase() + '-iframe.html').then(ok => ok && toast('Zapisano kod iframe')); return;
    case 'pdf': exportPdf(p); return;
    case 'pdfall': exportPdfAll(p); return;
    case 'cbcopy': doCopy(false, true); return;
    case 'cbpaste': pasteClipboard(); return;
    case 'rg':
      if (p === 'copy') doCopy(false, false); else if (p === 'cut') doCopy(true, false); else if (p === 'paste') pasteClipboard();
      else if (p === 'paint' || p === 'paintc') paintRegion(p === 'paint' ? 'auto' : dc());
      else if (p === 'img') { ui.regionImg = !ui.regionImg; renderRegionBar(); renderInspector(); }
      else if (p === 'clear') { ui.region = null; refresh(); }
      return;
    case 'swapheads': els.forEach(x => { [x.headStart, x.headEnd] = [x.headEnd, x.headStart]; }); break;
    case 'img': {
      const x = els[0]; if (!x) return;
      if (p === 'pick') { pickImage(x.id); return; }
      if (p === 'crop') { startCrop(x.id); return; }
      if (p === 'uncrop') {
        const cw = +x.cw || 1, ch = +x.ch || 1, fw = x.w / cw, fh = x.h / ch;
        x.x = Math.round(x.x - (+x.cx || 0) * fw); x.y = Math.round(x.y - (+x.cy || 0) * fh); x.w = Math.round(fw); x.h = Math.round(fh);
        delete x.cx; delete x.cy; delete x.cw; delete x.ch; break;
      }
      if (p === 'avatar') {   // okrągłe zdjęcie profilowe: kwadrat, środek kadru (cx/cy/cw/ch), radius 999
        const side = Math.round(Math.min(x.w, x.h)), mx = x.x + x.w / 2, my = x.y + x.h / 2;
        if (x.nw && x.nh) {
          const cw = +x.cw || 1, ch = +x.ch || 1, s = Math.min(cw * x.nw, ch * x.nh), ncw = s / x.nw, nch = s / x.nh;
          x.cx = (+x.cx || 0) + (cw - ncw) / 2; x.cy = (+x.cy || 0) + (ch - nch) / 2; x.cw = ncw; x.ch = nch;
        }
        x.w = x.h = side; x.x = Math.round(mx - side / 2); x.y = Math.round(my - side / 2); x.radius = 999; x.fit = 'cover';
        break;
      }
      if (p === 'rmbg') { removeBg(x, +ui.rmbgTol >= 0 ? +ui.rmbgTol : 20); return; }
      if (p === 'fitpanel') { panel.width = clamp(Math.round(x.w), 1, 3840); panel.height = clamp(Math.round(x.h), 1, 3840); x.x = 0; x.y = 0; }
      else if (!x.nw) { toast('Brak informacji o rozmiarze oryginału'); return; }
      else if (p === 'ratio') x.h = Math.max(8, Math.round(x.w * x.nh / x.nw));
      else if (p === 'orig') { x.w = x.nw; x.h = x.nh; }
      break;
    }
    case 'toggle': {
      if (p === 'bold') { const nv = els[0].fontWeight === '700' ? '400' : '700'; els.forEach(x => x.fontWeight = nv); }
      else { const nv = !els[0][p]; els.forEach(x => x[p] = nv); }
      break;
    }
    case 'set': els.forEach(x => { x[p] = v; if (x.type === 'table' && p === 'textAlign') { x.colAlign = tblRows(x)[0].map(() => v); x.cells = Object.fromEntries(Object.entries(x.cells || {}).map(([k, s]) => { const n = { ...s }; delete n.a; return [k, n]; })); } }); break;
    case 'align': alignSel(p); break;
    case 'dist': distribute(p); break;
    case 'size': sameSize(p); break;
    case 'grid': gridDup(); return;
    case 'savecomp': saveComponent(); return;
    case 'z': zOrder(p); break;
    case 'lock': { const nv = !els[0].locked; els.forEach(x => x.locked = nv); break; }
    case 'lockid': { const x = byId(p); x.locked = !x.locked; break; }
    case 'vis': { const x = byId(p); x.hidden = !x.hidden; if (x.hidden) selIds = selIds.filter(i => i !== x.id); break; }
    case 'dup': duplicateSel(); return;
    case 'del': deleteSel(); return;
    case 'preset': { const [w, h] = p === 'swap' ? [panel.height, panel.width] : p.split('x').map(Number); panel.width = w; panel.height = h; break; }
    default: return;
  }
  commit(); refresh();
  if (k === 'preset' || (k === 'img' && p === 'fitpanel')) fitZoom();
});

// Edycja pól (inspektor + pasek nad elementem)
function applyField(t, final) {
  const prop = t.dataset.prop; if (!prop) return;
  const isPanel = t.dataset.scope === 'panel';
  const targets = isPanel ? [panel] : t.dataset.scope === 'draw' ? [ui.draw] : t.dataset.scope === 'ui' ? [ui] : selected();
  if (!targets.length) return;
  let v;
  if (t.type === 'checkbox') v = t.checked;
  else if (t.dataset.num !== undefined) {
    v = parseFloat(t.value);
    if (isNaN(v)) return;
    const min = t.min !== '' ? +t.min : -Infinity, max = t.max !== '' ? +t.max : Infinity;
    if (!final && (v < min || v > max)) return;
    v = clamp(v, min, max);
    if (final) t.value = v;
  } else v = t.value;
  if (prop === 'width' || prop === 'height') v = Math.round(v);
  if (prop === 'strokeWidth' && !isPanel) targets.forEach(x => setStrokeWidth(x, v)); else targets.forEach(x => x[prop] = v);
  if (t.dataset.scope === 'draw') syncToolbar();
  if (t.dataset.scope === 'ui') renderRegionBar();

  // synchronizacja powiązanych pól (kolor ↔ tekst, pasek ↔ inspektor)
  $$(`[data-prop="${prop}"]`).forEach(o => {
    if (o === t || (o.dataset.scope || '') !== (t.dataset.scope || '')) return;
    if (o.type === 'color') { if (/^#[0-9a-f]{3,6}$/i.test(String(v))) o.value = toHex(v); }
    else if (o.type === 'checkbox') o.checked = !!v; else o.value = v;
  });
  renderBoard(); renderLayers(); renderStatus();
  if (!isPanel) positionFtb(); else if (prop === 'width' || prop === 'height') positionFtb();
}
document.addEventListener('input', e => { if (e.target.closest('#inspector, #ftb')) applyField(e.target, false); });
document.addEventListener('change', e => {
  const t = e.target; if (!t.closest('#inspector, #ftb')) return;
  if (t.matches('[data-preset]')) {
    const m = { h1:[32,'700'], h2:[24,'700'], h3:[19,'700'], p:[14,'400'] }[t.value];
    selected().forEach(x => { x.fontSize = m[0]; x.fontWeight = m[1]; if (x.type === 'heading') x.level = t.value === 'p' ? 'h3' : t.value; });
    commit(); refresh(); return;
  }
  if (!t.dataset.prop) return;
  applyField(t, true); commit();
  if (t.type === 'checkbox' || t.tagName === 'SELECT') { renderInspector(); renderFtb(); }
});

/* ---------- Menu kontekstowe (prawy przycisk myszy) zamiast menu przeglądarki ---------- */
const ctxMenu = document.createElement('div');
ctxMenu.id = 'ctx-menu'; ctxMenu.className = 'fixed z-[200] hidden min-w-[210px] rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
document.body.appendChild(ctxMenu);
const closeCtx = () => ctxMenu.classList.add('hidden');
function openCtx(x, y, items) {
  const row = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800';
  ctxMenu.innerHTML = items.map(i => i === '-' ? '<div class="my-1 border-t border-ink-700"></div>'
    : `<button class="${row}${i.danger ? ' !text-red-400' : ''}" ${i.act ? `data-act="${i.act}"` : `data-ctx="${i.ctx}"`}>${i.icon ? ic(i.icon, 'w-4 h-4') : '<span class="w-4"></span>'}<span class="flex-1">${i.t}</span>${i.k ? `<span class="text-[10px] text-ink-500">${i.k}</span>` : ''}</button>`).join('');
  ctxMenu.classList.remove('hidden');
  ctxMenu.style.left = Math.max(4, Math.min(x, innerWidth - ctxMenu.offsetWidth - 4)) + 'px';
  ctxMenu.style.top = Math.max(4, Math.min(y, innerHeight - ctxMenu.offsetHeight - 4)) + 'px';
}
document.addEventListener('contextmenu', e => {
  if (ui.live) return;
  const t = e.target; if (!t.closest) return;
  if (t.closest('input, textarea, select, [contenteditable="true"], #ctx-menu')) { if (t.closest('#ctx-menu')) e.preventDefault(); return; }
  if (!t.closest('#area, #board')) return;
  e.preventDefault();
  if (ui.tool !== 'select') { closeCtx(); return; }
  const n = t.closest('.el'), el = n && byId(n.dataset.id);
  if (el && !selIds.includes(el.id)) setSel(grp([el.id])); else if (!el) setSel([]);
  const els = selected();
  if (!els.length) {
    openCtx(e.clientX, e.clientY, [
      { t:'Wklej', k:'Ctrl+V', icon:'paste', act:'cbpaste' }, { t:'Wstaw zdjęcie…', icon:'camera', act:'insertimg' }, '-',
      { t:'Zaznacz wszystko', k:'Ctrl+A', ctx:'selall' }, { t:'Dopasuj do okna', icon:'fit', ctx:'fit' }
    ]);
    return;
  }
  const one = els.length === 1, locked = els.every(isLock);
  openCtx(e.clientX, e.clientY, [
    { t:'Duplikuj', k:'Ctrl+D', icon:'copy', act:'dup' }, { t:'Kopiuj', k:'Ctrl+C', ctx:'copy' }, { t:'Wklej', k:'Ctrl+V', act:'cbpaste' }, '-',
    { t:'Na wierzch', act:'z:front' }, { t:'Na spód', act:'z:back' }, '-',
    ...(els.length > 1 ? [{ t:'Grupuj', k:'Ctrl+G', act:'group' }] : []),
    ...(els.some(x => x.groupId) ? [{ t:'Rozgrupuj', k:'Ctrl+Shift+G', act:'ungroup' }] : []),
    { t:locked ? 'Odblokuj' : 'Zablokuj', act:'lock' },
    { t:'Powiel w siatce…', act:'grid' }, { t:'Zapisz jako komponent…', act:'savecomp' },
    ...(one && linkable(els[0]) ? [{ t:'Potomek', k:'Tab', icon:'plus', act:'addchild' }] : []), '-',
    { t:'Usuń', k:'Delete', icon:'trash', act:'del', danger:true }
  ]);
});
document.addEventListener('click', e => {
  const c = e.target.closest('[data-ctx]');
  if (c) {
    const k = c.dataset.ctx;
    if (k === 'selall') setSel(elements.filter(x => !isHid(x)).map(x => x.id));
    else if (k === 'fit') fitZoom();
    else if (k === 'copy') doCopy(false, false);
  }
  if (e.target.closest('#ctx-menu')) closeCtx();
});
document.addEventListener('pointerdown', e => { if (!(e.target.closest && e.target.closest('#ctx-menu'))) closeCtx(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCtx(); });
window.addEventListener('blur', closeCtx);
