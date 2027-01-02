'use strict';
/* =====================================================================
   AKCJE (delegowane data-act)
   ===================================================================== */
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const [k, p, ...r] = a.dataset.act.split(':'), v = r.join(':');
  const els = selected();
  const wr = PB.dispatchAction(els, k, p, v);   // akcje widgetĂłw (tbl:*, tc:*, calnav:*, iconset:* â€¦)
  if (wr !== null) { if (wr) { commit(); refresh(); } return; }
  if (redGuard(a.dataset.act)) return;   // pod zasłoną „Ukryj” mogą być dane: najpierw pytanie, potem ten sam zapis
  switch (k) {
    case 'ltab': ui.ltab = p; renderLeftTabs(); return;
    case 'tool': setTool(p); return;
    case 'rich': richCmd(p); return;
    case 'variant': els.forEach(x => { if (x.type === 'text' || x.type === 'heading') applyVariant(x, p); }); break;
    case 'case': {
      if (p === 'menu') { ui.caseMenu = !ui.caseMenu; renderFtb(); return; }
      ui.caseMenu = false;
      els.forEach(x => {
        if (x.type === 'table') {
          const rg = tcRange(x), R = tblRows(x); if (!rg) return;
          for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) if (!isFx(R[r][c])) R[r][c] = caseConv(p, R[r][c]);   // w formule zmieniłyby się nazwy pól
          x.rows = R;
        } else if (HAS_TEXT.includes(x.type)) { x.label = caseText(x, p); if (x.uppercase) x.uppercase = false; }
      });
      break;
    }
    case 'ly': if (layerOp(p, v)) break; return;
    case 'visedit': ui.hideOff = !ui.hideOff; if (ui.hideOff) { visEditOff(); selIds = selIds.filter(i => !ui.offSet.has(i)); } refresh(); return;
    case 'elmv': if (moveElOrder(p, v)) break; return;
    case 'theme': applyPanelTheme(p); return;
    case 'themeann': toggleThemeAnn(); return;
    case 'themeoff': themeReset(); return;
    case 'themeall': ui.themeAll = !ui.themeAll; renderInspector(); return;
    case 'themeedit': themeEdit(p); return;
    case 'themesave': themeSave(); return;
    case 'themecancel': themeCancel(); return;
    case 'themeexp': themeExport(); return;
    case 'themeimp': pickJson(themeImportText); return;
    case 'themedel': themeDel(p); return;
    case 'clrun': case 'clradd': case 'clrdel': case 'clrall': case 'clrscan': case 'clrshare': if (clrAct(k, p, v)) break; return;
    case 'shared': case 'sharedadd': case 'sharedel': shAct(k); return;
    case 'group': groupSel(); return;
    case 'ungroup': ungroupSel(); return;
    case 'connect': connectSel(); return;
    case 'a11yrun': ui.a11y = a11yAudit(); ui.open.add('p-a11y'); renderInspector(); toast(ui.a11y.length ? 'Znaleziono uwag: ' + ui.a11y.length : 'Nie znaleziono problemów'); return;
    case 'a11yfix': a11yFix(p); return;
    case 'a11ysel': if (byId(p)) setSel([p]); return;
    case 'grpsel': setSel(elements.filter(x => x.groupId === p && !x.hidden).map(x => x.id)); return;
    case 'grpvis': { const m = elements.filter(x => x.groupId === p), hide = m.some(x => !x.hidden); m.forEach(x => { x.hidden = hide; }); if (hide) selIds = selIds.filter(i => !m.some(x => x.id === i)); break; }
    case 'grplock': { const m = elements.filter(x => x.groupId === p), lk = m.some(x => !x.locked); m.forEach(x => { x.locked = lk; }); break; }
    case 'stlcopy': if (els.length === 1) { ui.painter = styleOf(els[0]); toast('Skopiowano wygląd – zaznacz inny element i kliknij „Wklej wygląd”'); renderInspector(); } return;
    case 'stlpaste': if (ui.painter && els.length) { styleApply(els.filter(x => !isLock(x)), ui.painter); els.forEach(refreshEl); commit(); refresh(); toast('Wklejono wygląd'); } return;
    case 'stlsave': {
      const inp = document.getElementById('style-name'), name = inp ? inp.value.trim() : '';
      if (!name || els.length !== 1) return toast('Wpisz nazwę stylu');
      const a = styleLoad().filter(s => s.name !== name); a.push({ name, st: styleOf(els[0]) }); styleStore(a); renderInspector(); toast('Zapisano styl „' + name + '”'); return;
    }
    case 'stluse': { const s = styleLoad()[+p]; if (s && els.length) { styleApply(els.filter(x => !isLock(x)), s.st); commit(); refresh(); toast('Zastosowano styl „' + s.name + '”'); } return; }
    case 'stlexp': styleExport(); return;
    case 'stlimp': styleImport(); return;
    case 'fontadd': fontPick(); return;
    case 'fontdel': if (els.length) fontDrop(els[0].fontFamily); return;
    case 'stlren': ui.styleEdit = +p; renderInspector(); { const f = inspector.querySelector('[data-stlname]'); if (f) { f.focus(); f.select(); } } return;
    case 'stldel': { const a = styleLoad(); a.splice(+p, 1); styleStore(a); renderInspector(); return; }
    case 'shop': if (p === 'release') boolRelease(); else if (selected().length === 1 && selected()[0].boolSrc) boolSwitch(p); else boolApply(p); return;   // operacje na kształtach: union / inter / diff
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
    case 'cropend': if (p === 'full') cropFull(); else endCrop(p === 'ok'); return;
    case 'qs': qsColor(p, true); return;
    case 'insertimg': pickImage(null); return;
    case 'find': openFind(); return;
    case 'shot': takeScreenshot(+p || 0); return;
    case 'panelcopy': copyPanelImage(); return;
    case 'tblabels': setToolbarCompact(!$('#toolbar').classList.contains('compact')); return;
    case 'pin': ui.sticky = !ui.sticky; syncToolbar(); return;
    case 'imgzip': closeSaveMenu(); exportZip(p); return;
    case 'imgout': closeSaveMenu(); exportImage(p || 'png'); return;   // zapis obrazu – osobna nazwa, bo „img:*” to przyciski elementu Obrazek
    case 'svg': exportSvg(); return;
    case 'redact': redactBlurs(els); return;
    case 'filesave': fileSave(); return;
    case 'filesaveas': fileSaveAs(); return;
    case 'dljsonall': saveAllJson(); return;
    case 'dljson': saveBlob(new Blob([projectJson()], { type:'application/json' }), fileBase() + '.json').then(ok => ok && toast('Zapisano plik JSON')); return;
    case 'dlhtml': saveBlob(new Blob([exportHtml()], { type:'text/html' }), fileBase() + '.html').then(ok => ok && toast('Zapisano plik HTML')); return;
    case 'siteopen': openSite(); return;
    case 'present': openPresent(p === 'auto'); return;
    case 'dlsite': saveBlob(new Blob([exportSite()], { type:'text/html' }), fileBase() + '-strona.html').then(ok => ok && toast('Zapisano stronę ze wszystkich kart')); return;
    case 'fragcopy': copyText(exportFragment()).then(ok => toast(ok ? 'Skopiowano fragment HTML – wklej go w kod swojej strony' : 'Nie udało się skopiować – użyj „Fragment HTML” (plik)')); return;
    case 'fragdl': saveBlob(new Blob([exportFragment()], { type:'text/html' }), fileBase() + '-fragment.html').then(ok => ok && toast('Zapisano fragment HTML')); return;
    case 'ifrcopy': copyText(exportIframe()).then(ok => toast(ok ? 'Skopiowano kod iframe – wklej go w kod swojej strony' : 'Nie udało się skopiować – użyj „Iframe” (plik)')); return;
    case 'ifrdl': saveBlob(new Blob([exportIframe()], { type:'text/html' }), fileBase() + '-iframe.html').then(ok => ok && toast('Zapisano kod iframe')); return;
    case 'pdfdl': downloadPdf(/all$/.test(p), /^form/.test(p)); return;
    case 'pdf': exportPdf(p); return;
    case 'pdfall': exportPdfAll(p); return;
    case 'notespdf': notesPdf(); return;
    case 'poster': openPoster(); return;
    case 'nup': openNup(); return;
    case 'screens': openScreens(); return;
    case 'xlsxall': closeSaveMenu(); xlsxSaveAll(); return;
    case 'serial': closeSaveMenu(); openSerial(); return;
    case 'cbcopy': doCopy(false, true); return;
    case 'cbpaste': pasteClipboard(); return;
    case 'rg':
      if (p === 'copy') doCopy(false, false); else if (p === 'cut') doCopy(true, false); else if (p === 'paste') pasteClipboard();
      else if (p === 'paint' || p === 'paintc') paintRegion(p === 'paint' ? 'auto' : dc());
      else if (p === 'img') { ui.regionImg = !ui.regionImg; renderRegionBar(); renderInspector(); }
      else if (p === 'clear') { ui.region = null; refresh(); }
      return;
    case 'pensimp': { const ch = els.filter(x => x.type === 'pen' && !x.poly && simplifyPen(x)); if (!ch.length) return toast('Rysunek ma za mało punktów, aby go uprościć'); break; }   // bazgroły → splajn z kilkoma punktami
    case 'tanmode': {   // tryb klikniętego punktu splajnu: s = gładki, f = niezależny, c = ostry
      const el = els[0], pv = ui.pv; if (els.length !== 1 || !el || !el.spline || !pv || pv.id !== el.id || p === ((el.tm || [])[pv.i] || 's')) return;
      const i = pv.i, n = el.pts.length, cur = (el.tm || [])[i] || 's', closed = penClosed(el), k = fxNum(el.splT, 0, 200, 100) / 100;
      const pad = key => { el[key] = el[key] || []; while (el[key].length < n) el[key].push(null); };
      pad('tm');
      if (p === 'f') {   // zaczyna od obecnego kształtu: obie styczne takie, jakie są teraz
        const P = el.pts.map(([a, b]) => [a * el.w, b * el.h]), T = splineTn(el, el.w, el.h); T.m = null;
        const fr = v => [+(v[0] / el.w).toFixed(4), +(v[1] / el.h).toFixed(4)];
        pad('tn'); pad('ti'); el.tn[i] = fr(splineTan(P, closed, k, i, T)); el.ti[i] = fr(splineIn(P, closed, k, i, T)); el.tm[i] = 'f';
      } else if (p === 'c') el.tm[i] = 'c';
      else { if (cur === 'c' && el.tn) el.tn[i] = null; if (el.ti) el.ti[i] = null; el.tm[i] = null; }
      ['tm', 'ti', 'tn'].forEach(key => { if (el[key] && !el[key].some(Boolean)) delete el[key]; });
      break;
    }
    case 'tanreset': els.forEach(x => { delete x.tn; delete x.ti; delete x.tm; }); ui.pv = null; break;   // splajn: wszystkie styczne znów automatyczne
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
    case 'preset': { const [w, h] = sizePick([PAPER_SIZES, SCREEN_SIZES].find(l => l.some(x => x[1] === p)) || [], p); delete panel.frame; delete panel.screenH; panel.width = w; panel.height = h; break; }
    case 'orient': if (p === 'p' ? panel.width > phH() : panel.width < phH()) phSize(phH(), panel.width); break;
    case 'panelclear': if (panel.bgColor === 'transparent') panel.bgColor = ui.bgBack || '#ffffff'; else { ui.bgBack = panel.bgColor; panel.bgColor = 'transparent'; } break;   // drugie kliknięcie przywraca poprzedni kolor
    case 'phone': phSet(p); break;
    case 'phscr': phScroll(); break;
    default: return;
  }
  commit(); refresh();
  if (k === 'preset' || k === 'orient' || k === 'phone' || k === 'phscr' || (k === 'img' && p === 'fitpanel')) fitZoom();
});

// szybka ścieżka dla efektów wyglądu: przy przeciąganiu suwaka / zmianie liczby odświeża tylko zaznaczone elementy, najwyżej raz na klatkę
// (zamiast przebudowy całej planszy przy każdym zdarzeniu „input” – płynna regulacja także przy ciężkich efektach: rozmycie, cień, szkło)
const FAST_PROP = /^(sh[12][A-Z]|ish[A-Z]|fx(?!Col)[A-Z]\w*|bgBlur|blend|sg[A-Z]\w*|glow[A-Z]|fade[A-Z]\w*|tilt[A-Z]|opacity)$/;
let fastPending = false, fullRaf = 0;
function fastRefresh() {
  if (fastPending) return; fastPending = true;
  requestAnimationFrame(() => { fastPending = false; selected().forEach(refreshEl); positionFtb(); });
}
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
  if (typeof v === 'string' && targets.some(x => typeof x[prop] === 'string' && x[prop] !== v && (isGradient(x[prop]) || isGradient(v)))) clrDirty = true;   // próbka koloru w inspektorze pokazuje gradient
  if (prop === 'stroke' && !t.dataset.scope) targets.forEach(x => { if (x.sgOn) { x.sgOn = false; clrDirty = true; } });   // wybór jednego koloru wyłącza gradient, tak jak przy wypełnieniu
  if ((prop === 'x' || prop === 'y') && !t.dataset.scope) unpin(targets);
  if (prop === 'strokeWidth' && !isPanel) targets.forEach(x => setStrokeWidth(x, v)); else targets.forEach(x => x[prop] = v);
  if (isPanel && PAN_ALL.includes(prop)) { panEdit.add(prop); tabs.forEach(x => { x.panel[prop] = v; }); }   // stopka PDF i pokaz na stronie są wspólne dla wszystkich kart
  if (isPanel && prop === 'shareImg' && $('#share-bad')) $('#share-bad').hidden = !final || !shareBad();   // w trakcie pisania adres zawsze jest niepełny
  if (t.dataset.scope === 'draw') { if (prop === 'color' && ui.draw.grad) { ui.draw.grad = null; clrDirty = true; } syncToolbar(); }
  if (t.dataset.scope === 'ui') renderRegionBar();
  if (prop === 'tabOf' && final) tabShow(targets[0]);   // treść od razu widać w jej zakładce

  // synchronizacja powiązanych pól (kolor ↔ tekst, pasek ↔ inspektor)
  $$(`[data-prop="${prop}"]`).forEach(o => {
    if (o === t || (o.dataset.scope || '') !== (t.dataset.scope || '')) return;
    if (o.type === 'color') { if (/^#[0-9a-f]{3,6}$/i.test(String(v))) o.value = toHex(v); }
    else if (o.type === 'checkbox') o.checked = !!v; else o.value = v;
  });
  if (!t.dataset.scope && /^(w|h|thickness|shape|strokeWidth|borderWidth)$/.test(prop)) fitSliders();   // rozmiar elementu zmienia koniec suwaków obrysu / zaokrąglenia
  if (!final && !isPanel && !t.dataset.scope && FAST_PROP.test(prop)) return fastRefresh();
  const full = () => { renderBoard(); renderLayers(); renderStatus(); if (!isPanel || prop === 'width' || prop === 'height') positionFtb(); };
  if (final) { cancelAnimationFrame(fullRaf); fullRaf = 0; return full(); }
  if (!fullRaf) fullRaf = requestAnimationFrame(() => { fullRaf = 0; full(); });   // przeciąganie suwaka / strzałki: pełne odświeżenie najwyżej raz na klatkę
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
  if (t.type === 'checkbox' || t.tagName === 'SELECT' || clrDirty) { clrDirty = false; renderInspector(); renderFtb(); }
});

