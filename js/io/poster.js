'use strict';
/* =====================================================================
   WYDRUK NA KARTKACH: plakat z kilku kartek i kilka kart na jednym arkuszu
   Plakat: panel większy od papieru drukuje się na kilku kartkach A4 lub A3 do sklejenia
   Domowe drukarki nie drukują do krawędzi, więc każda kartka ma biały margines, a sąsiednie kartki powtarzają wąski pas obrazu (zakładkę) na klej.
   Znaki cięcia i numery leżą tylko na marginesie, poza obrazem.
   ===================================================================== */
const PST_MARGIN = 10, PST_MAX = 100, PST_PAPER = { A4:[210, 297], A3:[297, 420] };   // milimetry; najwięcej kartek w jednym plakacie
let pstOpt = { paper:'A4', mode:'sheets', n:2, cm:60, overlap:10, marks:true };   // ostatni wybór zostaje do zamknięcia programu
/* podział na kartki; wymiary w mm. Ułożenie kartek (pionowo / poziomo) dobiera się samo */
function pstPlan(o) {
  const PW = panel.width * 25.4 / 96, PH = panel.height * 25.4 / 96, ov = o.overlap;
  const plans = [false, true].map(land => {
    const [a, b] = PST_PAPER[o.paper], W = land ? b : a, H = land ? a : b, uw = W - PST_MARGIN * 2, uh = H - PST_MARGIN * 2;
    const w = o.mode === 'sheets' ? o.n * uw - (o.n - 1) * ov : o.mode === 'real' ? PW : o.cm * 10, h = w * PH / PW, cut = (v, u) => Math.max(1, Math.ceil((v - ov) / (u - ov) - .001));   // .001: zaokrąglenia nie mogą dołożyć pustej kartki
    const cols = cut(w, uw), rows = cut(h, uh);
    return { land, W, H, uw, uh, w, h, ov, cols, rows, count:cols * rows, k:w / PW, fill:w * h / (cols * rows * uw * uh) };
  });
  return plans.sort((a, b) => (o.mode === 'sheets' ? 0 : a.count - b.count) || b.fill - a.fill)[0];
}
function pstMarks(p, c, r, title) {
  const M = PST_MARGIN, x1 = M + Math.min(p.uw, p.w - c * (p.uw - p.ov)), y1 = M + Math.min(p.uh, p.h - r * (p.uh - p.ov)), L = [], f = v => +v.toFixed(2);
  const ln = (a, b, d, e, dash) => L.push(`<path d="M${f(a)} ${f(b)}L${f(d)} ${f(e)}"${dash ? ' stroke-dasharray="1 .8"' : ''}/>`), v = (x, dash) => { ln(x, M - 5, x, M - 1, dash); ln(x, y1 + 1, x, y1 + 5, dash); }, h = (y, dash) => { ln(M - 5, y, M - 1, y, dash); ln(x1 + 1, y, x1 + 5, y, dash); };
  v(M); v(x1); h(M); h(y1);
  if (c < p.cols - 1) v(M + p.uw - p.ov, true);   // tu sięga krawędź następnej kartki
  if (r < p.rows - 1) h(M + p.uh - p.ov, true);
  const text = PB.i18n.t(`Kartka ${r * p.cols + c + 1} z ${p.count}, rząd ${r + 1}, kolumna ${c + 1}`) + (title ? ' · ' + title.slice(0, 60) : '');
  return `<svg viewBox="0 0 ${p.W} ${p.H}"><g stroke="#64748b" stroke-width=".2" fill="none">${L.join('')}</g><text x="${M + 3}" y="${f(y1 + 4.5)}" font-size="2.8" fill="#64748b">${esc(text)}</text></svg>`;
}
/* zdjęcia idą odnośnikiem zamiast pełną treścią: panel powtarza się na kartkach, a okno wydruku działa obok programu */
const pstBlobs = html => imgKeys(elements).reduce((s, k) => blobs[k] && s.includes(imgs[k]) ? s.split(imgs[k]).join(blobs[k]) : s, html);
// wysokość odrobinę mniejsza od kartki, bo zaokrąglenie mogłoby dołożyć pustą stronę
const pstCss = (paper, p) => `@page{size:${paper} ${p.land ? 'landscape' : 'portrait'};margin:0}html,body{margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif}.ps{position:relative;width:${p.W}mm;height:${p.H - .3}mm;overflow:hidden;contain:strict;break-after:page;page-break-after:always}.ps:last-child{break-after:auto;page-break-after:auto}.panel-container{position:relative;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
const pstDoc = (css, body) => `<!DOCTYPE html><html lang="${panelLoc().slice(0, 2)}"><head><meta charset="UTF-8"><title>${esc(panel.title)}</title><style>${fontCss([...elements, ...allElements()])}${css}</style></head><body>${body}</body></html>`;
function pstHtml(o) {
  const p = pstPlan(o), px = mm => mm * 96 / 25.4, one = pstBlobs(panelContainerHtml('', true)); let body = '';
  for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++)
    body += `<div class="ps"><div class="pw"><div style="position:absolute;left:0;top:0;transform-origin:0 0;transform:translate(${px(-c * (p.uw - p.ov)).toFixed(3)}px,${px(-r * (p.uh - p.ov)).toFixed(3)}px) scale(${p.k.toFixed(6)})">${one}</div></div>${o.marks ? pstMarks(p, c, r, panel.title) : ''}</div>\n`;
  return pstDoc(pstCss(o.paper, p) + `.ps>svg{position:absolute;left:0;top:0;width:${p.W}mm;height:${p.H}mm}.pw{position:absolute;left:${PST_MARGIN}mm;top:${PST_MARGIN}mm;width:${p.uw}mm;height:${p.uh}mm;overflow:hidden}.panel-container{width:${panel.width}px;height:${panel.height}px;background:${safeColor(panel.bgColor, '#fff')}}`, body);
}
/* okno ustawień wydruku wspólne dla plakatu i kilku kart na arkuszu; o = ustawienia zmieniane w polach, show(q) odświeża podgląd i mówi, czy można drukować */
const pstSel = (o, k, name, opts) => `<label class="fld" data-pstrow="${k}"><span class="lbl">${name}</span><select class="field" data-pst="${k}">${opts.map(([v, n]) => `<option value="${v}" ${String(o[k]) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
const pstNum = (o, k, name, min, max) => `<label class="fld" data-pstrow="${k}"><span class="lbl">${name}</span><input class="field" type="number" data-pst="${k}" min="${min}" max="${max}" value="${o[k]}"></label>`;
const pstCheck = (o, k, name) => `<label class="flex items-center gap-2 text-xs text-ink-200"><input type="checkbox" class="accent-brand" data-pst="${k}" ${o[k] ? 'checked' : ''}>${name}</label>`;
function pstModal({ title, fields, note, o, show, go, ok = 'Drukuj / zapisz PDF' }) {   // go() zwraca stronę do wydruku albo nic, gdy samo zapisuje plik
  const back = document.activeElement, m = document.createElement('div'); m.id = 'pst-modal'; m.className = 'fixed inset-0 z-[190] flex items-center justify-center bg-black/60 p-4';
  m.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${title}" class="max-h-[92vh] w-[640px] max-w-full overflow-y-auto rounded-xl border border-ink-600 bg-ink-900 p-4 shadow-2xl">
    <div class="mb-3 flex items-center justify-between"><h2 class="text-sm font-bold text-ink-50">${title}</h2><button type="button" class="ib" data-pstx title="Zamknij (Esc)" aria-label="Zamknij">${ic('x', 'w-4 h-4')}</button></div>
    <div class="grid gap-4 sm:grid-cols-2"><div class="flex flex-col gap-3">${fields}</div>
      <div class="flex min-h-[220px] flex-wrap items-center justify-center gap-2 rounded-lg border border-ink-700 bg-ink-950 p-2" id="pst-view" aria-hidden="true"></div></div>
    <p id="pst-info" role="status" class="mt-3 text-xs text-ink-200"></p>
    <p id="ser-warn" class="mt-1 text-[11px] leading-snug text-amber-300"></p><p id="pst-note" class="mt-1 text-[11px] leading-snug text-ink-500">${note}</p>
    <div class="mt-3 flex justify-end gap-2"><button type="button" class="btn" data-pstx>Anuluj</button><button type="button" class="btn btn-on" id="pst-ok">${ok}</button></div></div>`;
  const q = s => m.querySelector(s), close = () => { m.remove(); if (back && back.isConnected) back.focus({ preventScroll:true }); };
  const fresh = () => { const ok = show(q), b = q('#pst-ok'); b.disabled = !ok; b.classList.toggle('opacity-50', !ok); q('#pst-info').classList.toggle('text-red-400', !ok); };
  const run = () => { if (q('#pst-ok').disabled) return; const r = go(); close(); if (r) printHtml(r.html, true, { w:r.W * 96 / 25.4, h:r.H * 96 / 25.4 }); };
  m.addEventListener('input', e => {
    const k = e.target.dataset.pst; if (!k) return;
    if (e.target.type === 'checkbox') o[k] = e.target.checked; else if (e.target.type === 'number') { const v = parseFloat(e.target.value); if (!isFinite(v)) return; o[k] = clamp(k === 'n' ? Math.round(v) : v, +e.target.min, +e.target.max); } else o[k] = e.target.value;
    fresh();
  });
  m.addEventListener('change', e => { const k = e.target.dataset.pst; if (e.target.type === 'number') e.target.value = o[k]; });   // wartość spoza zakresu wraca do dozwolonej
  m.addEventListener('click', e => { e.stopPropagation(); if (e.target === m || e.target.closest('[data-pstx]')) close(); else if (e.target.closest('#pst-ok')) run(); });
  m.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); run(); }
    else if (e.key === 'Tab') { const l = [...m.querySelectorAll('button, input, select')].filter(n => !n.disabled && n.offsetParent), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
    e.stopPropagation();   // litery i Delete nie mogą trafić do płótna
  });
  document.body.appendChild(m); fresh(); q('select').focus();
}
const pstPic = () => { try { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(panelSvg(visibleEls(), true)); } catch (err) { console.error(err); return ''; } };
function openPoster() {
  if ($('#pst-modal') || ui.live) return;
  if (!elements.length) return toast('Panel jest pusty – nie ma czego drukować');
  const o = pstOpt = { ...pstOpt }, pic = pstPic();
  pstModal({
    title:'Plakat z kilku kartek', o, note:'Drukuj w skali 100%, bez marginesów. Odetnij lewy i górny margines kartki i naklej ją na sąsiednią do kreskowanych znaków.',
    fields:pstSel(o, 'paper', 'Papier w drukarce', [['A4', 'A4'], ['A3', 'A3']]) + pstSel(o, 'mode', 'Wielkość plakatu', [['sheets', 'Liczba kartek w poziomie'], ['cm', 'Szerokość w centymetrach'], ['real', 'Prawdziwy rozmiar panelu (1:1)']]) +
      pstNum(o, 'n', 'Kartek w poziomie', 1, 10) + pstNum(o, 'cm', 'Szerokość plakatu (cm)', 5, 500) + pstNum(o, 'overlap', 'Zakładka na klej (mm)', 0, 40) + pstCheck(o, 'marks', 'Znaki cięcia i numery kartek'),
    show(q) {
      ['n', 'cm'].forEach(k => q(`[data-pstrow=${k}]`).classList.toggle('hidden', o.mode !== (k === 'n' ? 'sheets' : 'cm')));
      const p = pstPlan(o), many = p.count > PST_MAX, d = v => (v / 10).toLocaleString(PB.i18n.lang, { minimumFractionDigits:1, maximumFractionDigits:1 });
      q('#pst-info').textContent = many ? `Za dużo kartek: ${p.count}. Najwięcej można wydrukować ${PST_MAX}` : `Kartki: ${p.count} (${p.cols} × ${p.rows}), plakat ${d(p.w)} × ${d(p.h)} cm`;
      const W = p.cols * (p.uw - p.ov) + p.ov, H = p.rows * (p.uh - p.ov) + p.ov, s = Math.min(270 / W, 210 / H); let g = '';
      if (!many) for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) g += `<rect x="${c * (p.uw - p.ov)}" y="${r * (p.uh - p.ov)}" width="${p.uw}" height="${p.uh}" fill="none" stroke="#2563eb" stroke-width="${1.2 / s}"/>`;
      q('#pst-view').innerHTML = `<svg width="${W * s}" height="${H * s}" viewBox="0 0 ${W} ${H}" style="overflow:visible"><rect width="${W}" height="${H}" fill="#fff"/><image href="${pic}" width="${p.w}" height="${p.h}" preserveAspectRatio="none"/>${g}</svg>`;
      return !many;
    },
    go:() => { const p = pstPlan(o); return { html:pstHtml(o), W:p.W, H:p.H }; }
  });
}

/* ---------- KILKA KART NA ARKUSZU (2–9 na stronie albo broszura do złożenia na pół) ---------- */
const NUP_GRID = { 1:[1, 1], 2:[1, 2], 4:[2, 2], 6:[2, 3], 8:[2, 4], 9:[3, 3] }, NUP_FOOT = 6;   // kolumny i wiersze na kartce pionowej; pas na stopkę (mm)
let nupOpt = { paper:'A4', per:'2', gap:6, frame:true };
const nupTabs = () => { stashTab(); return tabs.filter(t => t.elements.length); };
/* rozmieszczenie: pola na stronie w mm i strony = listy numerów kart (null = puste miejsce) */
function nupPlan(o, list) {
  const [a, b] = PST_PAPER[o.paper], M = PST_MARGIN, fold = o.per === 'fold', n = list.length, foot = list.some(t => String(t.panel.pdfFoot || '').trim() || t.panel.pdfNum === true) ? NUP_FOOT : 0;
  const plans = (fold ? [true] : [false, true]).map(land => {
    const W = land ? b : a, H = land ? a : b, g = fold ? M * 2 : o.gap, real = o.per === 'real', rw = real ? Math.max(...list.map(t => t.panel.width)) * 25.4 / 96 : 0, rh = real ? Math.max(...list.map(t => t.panel.height)) * 25.4 / 96 + foot : 0;
    const [c0, r0] = fold ? [1, 2] : NUP_GRID[o.per] || [], many = (v, u) => Math.floor((v - M * 2 + g) / (u + g) + .001), cols = real ? many(W, rw) : land ? r0 : c0, rows = real ? many(H, rh) : land ? c0 : r0;   // w broszurze odstęp to marginesy po obu stronach zgięcia
    const cw = real ? rw : (W - M * 2 - g * (cols - 1)) / cols, ch = real ? rh : (H - M * 2 - g * (rows - 1)) / rows, cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([M + c * (cw + g), M + r * (ch + g)]);
    const k = list.map(t => Math.min(cw / t.panel.width, (ch - foot) / t.panel.height));
    return { land, W, H, cw, ch, cells, foot, k, fill:real ? cells.length : list.reduce((s, t, i) => s + t.panel.width * t.panel.height * k[i] * k[i], 0) };
  });
  const p = plans.sort((x, y) => y.fill - x.fill)[0], at = i => i < n ? i : null; p.pages = []; if (!p.cells.length) return p;   // prawdziwy rozmiar większy od kartki
  if (fold) { const N = Math.ceil(n / 4) * 4; for (let i = 0; i < N / 2; i += 2) p.pages.push([at(N - 1 - i), at(i)], [at(i + 1), at(N - 2 - i)]); }   // przód kartki: ostatnia i pierwsza, tył: druga i przedostatnia
  else for (let i = 0; i < n; i += p.cells.length) p.pages.push(p.cells.map((_, j) => at(i + j)));
  return p;
}
function nupHtml(o, list = nupTabs()) {
  const p = nupPlan(o, list), px = mm => mm * 96 / 25.4, f = v => +v.toFixed(3), foot = String(panel.pdfFoot || '').trim(), num = panel.pdfNum === true, keep = { panel, elements }; let css = '', html = [];
  try {
    html = list.map((t, i) => {
      panel = t.panel; elements = t.elements;
      css += `.pp${i}{width:${panel.width}px;height:${panel.height}px;background:${safeColor(panel.bgColor, '#fff')}}`;
      return { body:pstBlobs(panelContainerHtml('', true).replace('class="panel-container"', `class="panel-container pp${i}"`)), num:num ? pxt('page').replace('{n}', i + 1).replace('{N}', list.length) : '' };
    });
  } finally { panel = keep.panel; elements = keep.elements; }
  const put = (i, [x, y]) => {
    if (i === null) return '';
    const k = p.k[i], w = list[i].panel.width * k, h = list[i].panel.height * k;
    return `<div class="pc" style="left:${f(x + (p.cw - w) / 2)}mm;top:${f(y + (p.ch - p.foot - h) / 2)}mm;width:${f(w)}mm;height:${f(h)}mm"><div style="position:absolute;left:0;top:0;transform-origin:0 0;transform:scale(${px(k).toFixed(6)})">${html[i].body}</div></div>` +
      (p.foot ? `<div class="pf" style="left:${f(x)}mm;top:${f(y + p.ch - p.foot + 1.5)}mm;width:${f(p.cw)}mm"><span>${esc(foot)}</span><span>${esc(html[i].num)}</span></div>` : '');
  };
  css = pstCss(o.paper, p) + `.pc{position:absolute;overflow:hidden}${o.frame ? '.pc::after{content:"";position:absolute;inset:0;border:.2mm solid #94a3b8}' : ''}.pf{position:absolute;display:flex;justify-content:space-between;gap:4mm;font:7pt/1.3 'Segoe UI',Arial,sans-serif;color:#475569;white-space:nowrap}.pf span:first-child{overflow:hidden;text-overflow:ellipsis}.pf span:last-child{flex:none}` + css;
  return { W:p.W, H:p.H, html:pstDoc(css, p.pages.map(s => `<div class="ps">${s.map((i, j) => put(i, p.cells[j])).join('')}</div>`).join('\n')) };
}
function openNup() {
  if ($('#pst-modal') || ui.live) return;
  const list = nupTabs(); if (list.length < 2) return toast('Do wydruku na jednym arkuszu potrzebne są co najmniej dwie niepuste karty');
  const o = nupOpt = { ...nupOpt }, pics = {}, pic = i => { if (pics[i] === undefined) { const keep = { panel, elements }; try { panel = list[i].panel; elements = list[i].elements; pics[i] = pstPic(); } finally { panel = keep.panel; elements = keep.elements; } } return pics[i]; };
  const FLAT = 'Drukuj w skali 100%, bez marginesów. Karty idą w kolejności z paska kart, a puste są pomijane.', FOLD = 'Drukuj dwustronnie z odwracaniem wzdłuż krótkiej krawędzi, w skali 100%. Złóż kartki na pół i zszyj na zgięciu.';
  pstModal({
    title:'Kilka kart na arkuszu', o, note:FLAT, go:() => nupHtml(o),
    fields:pstSel(o, 'paper', 'Papier w drukarce', [['A4', 'A4'], ['A3', 'A3']]) + pstSel(o, 'per', 'Układ', [['2', '2 na stronie'], ['4', '4 na stronie'], ['6', '6 na stronie'], ['8', '8 na stronie'], ['9', '9 na stronie'], ['fold', 'Broszura do złożenia']]) +
      pstNum(o, 'gap', 'Odstęp między kartami (mm)', 0, 30) + pstCheck(o, 'frame', 'Ramka wokół kart'),
    show(q) {
      const p = nupPlan(o, list), fold = o.per === 'fold', two = p.pages.slice(0, fold ? 2 : 1), s = Math.min((two.length > 1 ? 125 : 270) / p.W, 210 / p.H);
      q('[data-pstrow=gap]').classList.toggle('hidden', fold); q('#pst-note').textContent = fold ? FOLD : FLAT;
      q('#pst-info').textContent = fold ? `Karty: ${list.length}, kartki do złożenia: ${p.pages.length / 2}` : `Karty: ${list.length}, strony wydruku: ${p.pages.length}`;
      q('#pst-view').innerHTML = two.map(pg => `<svg width="${p.W * s}" height="${p.H * s}" viewBox="0 0 ${p.W} ${p.H}"><rect width="${p.W}" height="${p.H}" fill="#fff"/>${fold ? `<path d="M${p.W / 2} 0V${p.H}" stroke="#94a3b8" stroke-width="${1 / s}" stroke-dasharray="${4 / s}"/>` : ''}${pg.map((i, j) => {
        if (i === null) return '';
        const w = list[i].panel.width * p.k[i], h = list[i].panel.height * p.k[i], x = p.cells[j][0] + (p.cw - w) / 2, y = p.cells[j][1] + (p.ch - p.foot - h) / 2;
        return `<image href="${pic(i)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${o.frame ? '#94a3b8' : 'none'}" stroke-width="${1 / s}"/>`;
      }).join('')}</svg>`).join('');
      return true;
    }
  });
}
