'use strict';
/* =====================================================================
   PLAKAT Z KARTEK: panel większy od papieru drukuje się na kilku kartkach A4 lub A3 do sklejenia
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
function pstHtml(o) {
  const p = pstPlan(o), px = mm => mm * 96 / 25.4; let one = panelContainerHtml('', true), body = '';
  Object.keys(imgs).forEach(k => { if (blobs[k] && one.includes(imgs[k])) one = one.split(imgs[k]).join(blobs[k]); });   // panel powtarza się na każdej kartce, więc zdjęcia idą odnośnikiem zamiast pełną treścią
  for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++)
    body += `<div class="ps"><div class="pw"><div style="position:absolute;left:0;top:0;transform-origin:0 0;transform:translate(${px(-c * (p.uw - p.ov)).toFixed(3)}px,${px(-r * (p.uh - p.ov)).toFixed(3)}px) scale(${p.k.toFixed(6)})">${one}</div></div>${o.marks ? pstMarks(p, c, r, panel.title) : ''}</div>\n`;
  // wysokość odrobinę mniejsza od kartki, bo zaokrąglenie mogłoby dołożyć pustą stronę
  const css = `@page{size:${o.paper} ${p.land ? 'landscape' : 'portrait'};margin:0}html,body{margin:0;padding:0;font-family:'Segoe UI',Arial,sans-serif}.ps{position:relative;width:${p.W}mm;height:${p.H - .3}mm;overflow:hidden;contain:strict;break-after:page;page-break-after:always}.ps:last-child{break-after:auto;page-break-after:auto}.pw{position:absolute;left:${PST_MARGIN}mm;top:${PST_MARGIN}mm;width:${p.uw}mm;height:${p.uh}mm;overflow:hidden}.ps>svg{position:absolute;left:0;top:0;width:${p.W}mm;height:${p.H}mm}.panel-container{position:relative;overflow:hidden;width:${panel.width}px;height:${panel.height}px;background:${safeColor(panel.bgColor, '#fff')};-webkit-print-color-adjust:exact;print-color-adjust:exact}`;
  return `<!DOCTYPE html><html lang="${panelLoc().slice(0, 2)}"><head><meta charset="UTF-8"><title>${esc(panel.title)}</title><style>${css}</style></head><body>${body}</body></html>`;
}
function openPoster() {
  if ($('#pst-modal') || ui.live) return;
  if (!elements.length) return toast('Panel jest pusty – nie ma czego drukować');
  const back = document.activeElement, o = pstOpt = { ...pstOpt }, m = document.createElement('div'); m.id = 'pst-modal'; m.className = 'fixed inset-0 z-[190] flex items-center justify-center bg-black/60 p-4';
  const sel = (k, name, opts) => `<label class="fld"><span class="lbl">${name}</span><select class="field" data-pst="${k}">${opts.map(([v, n]) => `<option value="${v}" ${String(o[k]) === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`;
  const num = (k, name, min, max) => `<label class="fld" data-pstrow="${k}"><span class="lbl">${name}</span><input class="field" type="number" data-pst="${k}" min="${min}" max="${max}" value="${o[k]}"></label>`;
  let pic = ''; try { pic = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(panelSvg(visibleEls(), true)); } catch (err) { console.error(err); }
  m.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Plakat z kilku kartek" class="max-h-[92vh] w-[640px] max-w-full overflow-y-auto rounded-xl border border-ink-600 bg-ink-900 p-4 shadow-2xl">
    <div class="mb-3 flex items-center justify-between"><h2 class="text-sm font-bold text-ink-50">Plakat z kilku kartek</h2><button type="button" class="ib" data-pstx title="Zamknij (Esc)" aria-label="Zamknij">${ic('x', 'w-4 h-4')}</button></div>
    <div class="grid gap-4 sm:grid-cols-2"><div class="flex flex-col gap-3">
      ${sel('paper', 'Papier w drukarce', [['A4', 'A4'], ['A3', 'A3']])}
      ${sel('mode', 'Wielkość plakatu', [['sheets', 'Liczba kartek w poziomie'], ['cm', 'Szerokość w centymetrach'], ['real', 'Prawdziwy rozmiar panelu (1:1)']])}
      ${num('n', 'Kartek w poziomie', 1, 10)}${num('cm', 'Szerokość plakatu (cm)', 5, 500)}
      ${num('overlap', 'Zakładka na klej (mm)', 0, 40)}
      <label class="flex items-center gap-2 text-xs text-ink-200"><input type="checkbox" class="accent-brand" data-pst="marks" ${o.marks ? 'checked' : ''}>Znaki cięcia i numery kartek</label></div>
      <div class="flex min-h-[220px] items-center justify-center rounded-lg border border-ink-700 bg-ink-950 p-2" id="pst-view" aria-hidden="true"></div></div>
    <p id="pst-info" role="status" class="mt-3 text-xs text-ink-200"></p>
    <p class="mt-1 text-[11px] leading-snug text-ink-500">Drukuj w skali 100%, bez marginesów. Odetnij lewy i górny margines kartki i naklej ją na sąsiednią do kreskowanych znaków.</p>
    <div class="mt-3 flex justify-end gap-2"><button type="button" class="btn" data-pstx>Anuluj</button><button type="button" class="btn btn-on" id="pst-ok">Drukuj / zapisz PDF</button></div></div>`;
  const q = s => m.querySelector(s), close = () => { m.remove(); if (back && back.isConnected) back.focus({ preventScroll:true }); };
  const show = () => {
    ['n', 'cm'].forEach(k => q(`[data-pstrow=${k}]`).classList.toggle('hidden', o.mode !== (k === 'n' ? 'sheets' : 'cm')));
    const p = pstPlan(o), many = p.count > PST_MAX, d = v => (v / 10).toLocaleString(PB.i18n.lang, { minimumFractionDigits:1, maximumFractionDigits:1 }), ok = q('#pst-ok');
    q('#pst-info').textContent = many ? `Za dużo kartek: ${p.count}. Najwięcej można wydrukować ${PST_MAX}` : `Kartki: ${p.count} (${p.cols} × ${p.rows}), plakat ${d(p.w)} × ${d(p.h)} cm`; q('#pst-info').classList.toggle('text-red-400', many);
    ok.disabled = many; ok.classList.toggle('opacity-50', many);
    const W = p.cols * (p.uw - p.ov) + p.ov, H = p.rows * (p.uh - p.ov) + p.ov, s = Math.min(270 / W, 210 / H); let g = '';
    if (!many) for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) g += `<rect x="${c * (p.uw - p.ov)}" y="${r * (p.uh - p.ov)}" width="${p.uw}" height="${p.uh}" fill="none" stroke="#2563eb" stroke-width="${1.2 / s}"/>`;
    q('#pst-view').innerHTML = `<svg width="${W * s}" height="${H * s}" viewBox="0 0 ${W} ${H}" style="overflow:visible"><rect width="${W}" height="${H}" fill="#fff"/><image href="${pic}" width="${p.w}" height="${p.h}" preserveAspectRatio="none"/>${g}</svg>`;
  };
  m.addEventListener('input', e => {
    const k = e.target.dataset.pst; if (!k) return;
    if (k === 'marks') o.marks = e.target.checked; else if (e.target.type === 'number') { const v = parseFloat(e.target.value); if (!isFinite(v)) return; o[k] = clamp(k === 'n' ? Math.round(v) : v, +e.target.min, +e.target.max); } else o[k] = e.target.value;
    show();
  });
  m.addEventListener('change', e => { const k = e.target.dataset.pst; if (e.target.type === 'number') e.target.value = o[k]; });   // wartość spoza zakresu wraca do dozwolonej
  const go = () => { const p = pstPlan(o); if (p.count > PST_MAX) return; const html = pstHtml(o); close(); printHtml(html, true, { w:p.W * 96 / 25.4, h:p.H * 96 / 25.4 }); };
  m.addEventListener('click', e => { e.stopPropagation(); if (e.target === m || e.target.closest('[data-pstx]')) close(); else if (e.target.closest('#pst-ok')) go(); });
  m.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); go(); }
    else if (e.key === 'Tab') { const l = [...m.querySelectorAll('button, input, select')].filter(n => !n.disabled && n.offsetParent), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus(); }
    e.stopPropagation();   // litery i Delete nie mogą trafić do płótna
  });
  document.body.appendChild(m); show(); q('select').focus();
}
