'use strict';
/* =====================================================================
   WŁASNY WYBÓR KOLORU – cpx (Motyw / Własna / Bez koloru / zakraplacz / zapisane kolory)
   ===================================================================== */
const cpx = (() => {
  const SAVE = 'panelbuilder_colors';
  const st = { anchor:null, attrs:null, tab:'theme', h:0, s:0, v:0, el:null };
  const hex2rgb = h => { h = String(h || '#000000').replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h.padEnd(6, '0').slice(0, 6), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  const rgb2hex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
  const rgb2hsv = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let h = 0;
    if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, mx ? d / mx : 0, mx]; };
  const hsv2rgb = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5) * 255, f(3) * 255, f(1) * 255]; };
  const mix = (hex, to, t) => { const a = hex2rgb(hex), b = hex2rgb(to); return rgb2hex(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); };
  const saved = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || []; } catch { return []; } };
  const curHex = () => rgb2hex(...hsv2rgb(st.h, st.s, st.v));
  const live = () => st.anchor && (st.anchor.isConnected ? st.anchor : (st.anchor = refind()));
  function refind() {
    const a = st.attrs || {}; const sel = (st.root || '') + 'input[type=color]' + Object.entries(a).map(([k, v]) => `[${k}="${CSS.escape(v)}"]`).join('');
    return document.querySelector(sel);
  }
  function apply(hex, final) {
    const a = live(); if (!a) return;
    a.value = hex;
    a.dispatchEvent(new Event('input', { bubbles:true }));
    if (final) a.dispatchEvent(new Event('change', { bubbles:true }));
  }
  function setNone() {
    const a = live(); if (!a) return;
    const t = a.parentElement && a.parentElement.querySelector('input[type=text][data-prop]');
    if (!t) return;
    t.value = 'transparent'; t.dispatchEvent(new Event('input', { bubbles:true })); t.dispatchEvent(new Event('change', { bubbles:true }));
  }
  const canNone = () => { const a = st.anchor, t = a && a.parentElement && a.parentElement.querySelector('input[type=text][data-prop]'); return !!t && /^(bgColor|fill\w*|borderColor|headBg|colBg|stripeColor|accentColor)$/i.test(t.dataset.prop); };
  function setFrom(hex) { [st.h, st.s, st.v] = rgb2hsv(...hex2rgb(hex)); }
  // kolory projektu: klik wiąże cechę zaznaczonych elementów (albo punkt gradientu / komórki tabeli) z kolorem z listy
  const swatches = (on, attr) => clrList().map(c => `<button type="button" ${attr}="${c.id}" title="${esc(c.name)}" aria-label="${esc(c.name)}" aria-pressed="${c.id === on}" data-no-i18n class="h-[22px] w-[22px] rounded-full border border-ink-600 hover:scale-110 ${c.id === on ? 'ring-2 ring-brand' : ''}" style="background:${c.c}"></button>`).join('') +
    (on ? `<button type="button" ${attr}="-" title="Odłącz od koloru projektu" class="ib ib-sm">${ic('x', 'w-3.5 h-3.5')}</button>` : `<button type="button" ${attr}="" title="Dodaj ten kolor do kolorów projektu i powiąż" class="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-ink-500 text-[15px] leading-none text-ink-200 hover:border-ink-400 hover:text-ink-50">+</button>`);
  function linkHtml() {
    const a = live(); if (!clrTargets(a).length) return '';
    return `<div class="text-[12px] font-semibold text-ink-200">Kolory projektu</div><div class="mb-1.5 flex flex-wrap items-center gap-1.5">${swatches(clrLinkOf(a), 'data-cp-link')}</div>`;
  }
  function linkTo(id) {
    const a = live(); if (!clrTargets(a).length) return;
    if (id === '-') { clrLink(a, ''); clrDirty = false; commit(); renderInspector(); renderFtb(); return; }
    const c = id ? clrById(id) : clrAdd(a.value); if (!c) return;
    clrLink(a, c.id); setFrom(c.c); apply(c.c, true);
  }
  function linkStop(id) {   // punkt gradientu: powiązanie jest trzymane przy punkcie (k), więc przetrwa dodanie i usunięcie sąsiednich
    const s = st.grad && st.grad.stops[st.gi]; if (!s) return;
    if (id === '-') s.k = ''; else { const c = id ? clrById(id) : clrAdd(toHex(s.c)); if (!c) return; s.k = c.id; s.c = c.c; }
    applyGrad(true); render();
  }
  function paletteHtml() {
    const cols = [['#ffffff', ['#f2f2f2','#d9d9d9','#bfbfbf','#a6a6a6','#8c8c8c']], ['#000000', ['#7f7f7f','#595959','#404040','#262626','#0d0d0d']]];
    ['#4a86c8', '#e0525a', '#f2c21b', '#2cc8c0', '#b6c0cc'].forEach(c => cols.push([c, [mix(c, '#fff', .8), mix(c, '#fff', .6), mix(c, '#fff', .35), mix(c, '#000', .25), mix(c, '#000', .5)]]));
    const sw = c => `<button type="button" data-cp="${c}" title="${c}" class="h-[22px] w-[22px] rounded-[3px] border border-ink-600 hover:scale-110 hover:border-ink-400" style="background:${c}"></button>`;
    const grid = [0, 1, 2, 3, 4, 5].map(r => `<div class="flex gap-1">${cols.map(c => sw(r ? c[1][r - 1] : c[0])).join('')}</div>`).join('');
    const sv = saved();
    return `<div class="flex flex-col gap-1.5 p-3">${linkHtml()}
      <button type="button" data-cp="#111827" class="flex items-center gap-2 rounded-md bg-ink-800 px-2 py-1.5 text-left text-[12px] font-medium text-ink-100 hover:bg-ink-700"><span class="h-5 w-5 rounded-[3px] border border-ink-600" style="background:#111827"></span>Tekst ciemny</button>
      <button type="button" data-cp="#ffffff" class="flex items-center gap-2 rounded-md bg-ink-800 px-2 py-1.5 text-left text-[12px] font-medium text-ink-100 hover:bg-ink-700"><span class="h-5 w-5 rounded-[3px] border border-ink-600" style="background:#fff"></span>Tekst jasny</button>
      <div class="mt-1.5 flex flex-col gap-1">${grid}</div>
      ${canNone() ? `<button type="button" data-cp-none class="mt-1.5 flex items-center gap-2 rounded-md px-1 py-1.5 text-left text-[12px] text-ink-200 hover:bg-ink-800"><span class="relative h-5 w-5 rounded-[3px] border border-ink-500"><svg viewBox="0 0 20 20" class="absolute inset-0"><path d="M2 18L18 2" stroke="#ef4444" stroke-width="1.5"/></svg></span>Bez koloru</button>` : ''}
      <div class="mt-1.5 text-[12px] font-semibold text-ink-200">Dodatkowe kolory</div>
      <div class="flex flex-wrap items-center gap-1">${sv.map(sw).join('')}
        <button type="button" data-cp-tab="custom" title="Dodaj własny kolor" class="flex h-[22px] w-[22px] items-center justify-center rounded-full border border-ink-500 text-[15px] leading-none text-ink-200 hover:border-ink-400 hover:text-ink-50">+</button></div></div>`;
  }
  function customHtml() {
    return `<div class="flex flex-col gap-2.5 p-3">
      <div class="flex gap-2.5"><div data-cp-sv class="relative h-[150px] flex-1 cursor-crosshair rounded-md" style="touch-action:none"><div data-cp-svk class="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"></div></div>
        <div data-cp-hue class="relative h-[150px] w-3 cursor-pointer rounded-full" style="touch-action:none;background:linear-gradient(to bottom,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)"><div data-cp-huek class="pointer-events-none absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"></div></div></div>
      <div class="flex items-center gap-1.5"><span data-cp-prev class="h-8 w-8 shrink-0 rounded-md border border-ink-600"></span><input data-cp-hex spellcheck="false" class="field h-8 min-w-0 flex-1 font-mono text-[12px] uppercase" maxlength="7">
        ${window.EyeDropper ? `<button type="button" data-cp-eye title="Pipeta – pobierz kolor z ekranu" class="ib">${ic('pick', 'w-4 h-4')}</button>` : ''}</div>
      <button type="button" data-cp-save class="btn btn-sm w-full justify-center">Zapisz do motywu</button></div>`;
  }
  /* ---------- zakładka „Gradient” (tylko dla tła / wypełnienia): zapisuje CSS linear-gradient(...) / radial-gradient(...) ---------- */
  const GPRESETS = [['Zachód słońca', 'linear-gradient(135deg, #f97316 0%, #ec4899 100%)'], ['Ocean', 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)'],
    ['Las', 'linear-gradient(135deg, #22c55e 0%, #0d9488 100%)'], ['Fiolet', 'linear-gradient(135deg, #8b5cf6 0%, #ec4899 100%)'],
    ['Złoto', 'linear-gradient(135deg, #fde047 0%, #f59e0b 100%)'], ['Noc', 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)'],
    ['Tęcza', 'linear-gradient(90deg, #ef4444 0%, #f59e0b 33%, #22c55e 66%, #3b82f6 100%)'], ['Poświata', 'radial-gradient(circle, #ffffff 0%, #93c5fd 100%)']];
  const textInp = () => { const a = live(); return a && a.parentElement && a.parentElement.querySelector('input[type=text][data-prop]'); };
  const canGrad = () => { const t = textInp(); return !!t && /^(bgColor|textColor|headBg|colBg|stripeColor)$/.test(t.dataset.prop); };   // textColor: gradient liter (nagłówek, tekst, przycisk, link, plakietka)
  const initGrad = () => { const t = textInp(), g = t && parseGradient(t.value); if (g) clrStops(live(), g.stops.length).forEach((k, i) => { g.stops[i].k = k; }); return g || { type:'linear', angle:90, stops:[{ c:curHex(), p:0 }, { c:mix(curHex(), '#ffffff', .85), p:100 }] }; };
  function applyGrad(final) {
    const t = textInp(); if (!t || !st.grad) return;
    clrTieStops(live(), st.grad.stops.map(s => s.k));
    t.value = gradStr(st.grad); t.dispatchEvent(new Event('input', { bubbles:true })); if (final) t.dispatchEvent(new Event('change', { bubbles:true }));
    const pv = st.el && st.el.querySelector('[data-cp-gprev]'); if (pv) pv.style.background = t.value;
  }
  function gradHtml() {
    const g = st.grad = st.grad || initGrad(), css = gradStr(g), linkable = clrTargets(live()).length > 0;
    return `<div class="flex flex-col gap-2.5 p-3">
      <div data-cp-gprev class="h-10 rounded-md border border-ink-600" style="background:${css}"></div>
      <div class="seg"><button type="button" data-cp-gtype="linear" class="${g.type === 'linear' ? 'on' : ''}">Linearny</button><button type="button" data-cp-gtype="radial" class="${g.type === 'radial' ? 'on' : ''}">Radialny</button></div>
      ${g.type === 'linear' ? `<label class="flex items-center gap-2 text-[11px] text-ink-300">Kąt<input type="range" min="0" max="360" value="${g.angle}" data-cp-gang class="min-w-0 flex-1"><input type="number" min="0" max="360" value="${g.angle}" data-cp-gangn class="field !h-7 !w-14 !px-1 text-center"></label>` : ''}
      <div class="flex flex-col gap-1.5">${g.stops.map((s, i) => `<div class="flex items-center gap-1.5"><input type="color" data-cp-sc="${i}" value="${toHex(s.c)}" class="clr !h-7 !w-9"><input type="number" min="0" max="100" data-cp-sp="${i}" value="${s.p}" class="field !h-7 min-w-0 flex-1 !px-1.5 text-center"><span class="text-[10px] text-ink-400">%</span><button type="button" data-cp-sdel="${i}" title="Usuń punkt" class="ib ib-sm" ${g.stops.length <= 2 ? 'disabled' : ''}>${ic('x', 'w-3.5 h-3.5')}</button>${linkable ? `<button type="button" data-cp-slk="${i}" title="Powiąż z kolorem projektu" aria-expanded="${st.gi === i}" class="ib ib-sm ${s.k ? 'on' : ''}">${ic('link', 'w-3.5 h-3.5')}</button>` : ''}</div>${linkable && st.gi === i ? `<div class="flex flex-wrap items-center gap-1.5 rounded-md bg-ink-800 p-1.5">${swatches(s.k, 'data-cp-sln')}</div>` : ''}`).join('')}</div>
      ${g.stops.length < 4 ? '<button type="button" data-cp-sadd class="btn btn-sm w-full justify-center">+ Punkt koloru</button>' : ''}
      <div class="text-[11px] font-semibold text-ink-300">Gotowe gradienty</div>
      <div class="grid grid-cols-4 gap-1.5">${GPRESETS.map(([n, c], i) => `<button type="button" data-cp-gpre="${i}" title="${n}" class="h-8 rounded-md border border-ink-600 hover:scale-105" style="background:${c}"></button>`).join('')}</div></div>`;
  }
  /* ---------- „Gradient” obrysu: linie, strzałki, pióra i kształty mają własne pola (sg…), bo obrys SVG nie przyjmuje gradientu CSS ---------- */
  const canSg = () => {
    const a = live(), els = selected(); if (!a || !els.length || a.dataset.scope || !els.every(x => SG_FOR.includes(x.type))) return false;
    return a.dataset.prop === 'stroke' || (a.dataset.qs !== undefined && els.every(x => x.type !== 'shape' || +x.strokeWidth > 0));
  };
  // pierwsza zmiana włącza gradient z kompletem widocznych ustawień; przy kilku elementach te, które już mają gradient, zmieniają tylko jedną cechę
  function sgSet(fn, final) {
    const els = selected(), g = sgOf(els[0]);
    els.forEach(x => { if (!x.sgOn) { clrCut(x, k => k === 'stroke'); Object.assign(x, g, { sgOn:true }); } fn(x); });
    if (final) { commit(); refresh(); } else fastRefresh();
    const pv = st.el && st.el.querySelector('[data-cp-gprev]'); if (pv) pv.style.background = sgCss(els[0]);
  }
  const sgRepaint = () => { render(); place(); };
  // usunięcie koloru ze środka przesuwa następne razem z ich powiązaniami
  function sgDrop(x, i) {
    const n = sgOf(x).sgN, c = { ...x.clr }; if (n <= 2 || i > n) return;
    for (let k = i; k < n; k++) { x['sgC' + k] = sgOf(x)['sgC' + (k + 1)]; if (c['sgC' + (k + 1)]) c['sgC' + k] = c['sgC' + (k + 1)]; else delete c['sgC' + k]; }
    delete c['sgC' + n]; x.sgN = n - 1; if (Object.keys(c).length) x.clr = c; else delete x.clr;
  }
  function sgLink(i, id) {
    const p = 'sgC' + i;
    if (id === '-') sgSet(x => clrCut(x, k => k === p), true);
    else { const c = id ? clrById(id) : clrAdd(toHex(sgOf(selected()[0])[p])); if (!c) return; sgSet(x => { x[p] = c.c; clrTie(x, p, c.id); }, true); }
    sgRepaint();
  }
  function sgHtml() {
    const e = selected()[0], g = sgOf(e), ty = g.sgType;
    const sl = (label, k, lim) => { const [a, b, fa, fb] = FX_LIM[lim]; return `<label class="flex items-center gap-2 text-[11px] text-ink-300"><span class="w-[68px] shrink-0">${label}</span><input type="range" min="${a}" max="${b}" value="${esc(g[k])}" data-cp-sg="${k}" class="min-w-0 flex-1"><input type="number" min="${fa}" max="${fb}" value="${esc(g[k])}" data-cp-sg="${k}" class="field !h-7 !w-14 !px-1 text-center"></label>`; };
    const rows = Array.from({ length:g.sgN }, (_, n) => n + 1).map(i => { const k = (e.clr || {})['sgC' + i] || '';
      return `<div class="flex items-center gap-1.5"><input type="color" data-cp-sgc="${i}" value="${toHex(g['sgC' + i])}" aria-label="Kolor ${i}" class="clr !h-7 !w-9"><span class="min-w-0 flex-1 text-[11px] text-ink-300">Kolor ${i}</span><button type="button" data-cp-sgdel="${i}" title="Usuń kolor" class="ib ib-sm" ${g.sgN <= 2 ? 'disabled' : ''}>${ic('x', 'w-3.5 h-3.5')}</button><button type="button" data-cp-sgk="${i}" title="Powiąż z kolorem projektu" aria-expanded="${st.gi === i}" class="ib ib-sm ${k ? 'on' : ''}">${ic('link', 'w-3.5 h-3.5')}</button></div>` +
        (st.gi === i ? `<div class="flex flex-wrap items-center gap-1.5 rounded-md bg-ink-800 p-1.5">${swatches(k, 'data-cp-sgn')}</div>` : ''); }).join('');
    return `<div class="flex flex-col gap-2.5 overflow-y-auto p-3" style="max-height:calc(100vh - 70px)">
      <div data-cp-gprev class="h-10 shrink-0 rounded-md border border-ink-600" style="background:${sgCss(e)}"></div>
      <div class="grid shrink-0 grid-cols-2 gap-1">${[['linear', 'Linearny'], ['radial', 'Radialny'], ['mirror', 'Lustrzany'], ['repeat', 'Powtarzany']].map(([k, n]) => `<button type="button" data-cp-sgt="${k}" aria-pressed="${ty === k}" class="rounded-md py-1 text-[12px] ${ty === k ? 'bg-brand text-white' : 'bg-ink-800 text-ink-300 hover:text-ink-50'}">${n}</button>`).join('')}</div>
      ${ty === 'radial' ? sl('Środek X (%)', 'sgCx', 'cpos') + sl('Środek Y (%)', 'sgCy', 'cpos') + sl('Promień (%)', 'sgR', 'rad') : sl('Kąt', 'sgAngle', 'ang') + (ty === 'repeat' ? sl('Powtórzenia', 'sgRep', 'rep') : '')}
      <div class="flex flex-col gap-1.5">${rows}</div>
      ${g.sgN < 5 ? '<button type="button" data-cp-sgadd class="btn btn-sm w-full shrink-0 justify-center">+ Punkt koloru</button>' : ''}
      <label class="chk"><input type="checkbox" data-cp-sgrev ${g.sgRev ? 'checked' : ''}> Odwróć kolejność kolorów</label>
      <div class="text-[11px] font-semibold text-ink-300">Gotowe gradienty</div>
      <div class="grid shrink-0 grid-cols-4 gap-1.5">${SG_PRESETS.map(([n, c], i) => `<button type="button" data-cp-sgpre="${i}" title="${n}" aria-label="${n}" class="h-8 rounded-md border border-ink-600 hover:scale-105" style="background:linear-gradient(90deg,${c.join(',')})"></button>`).join('')}</div></div>`;
  }
  // kliknięcia w zakładce; zwraca true, gdy obsłużone
  function sgClick(q) {
    const el = q('[data-cp-sgt],[data-cp-sgpre],[data-cp-sgdel],[data-cp-sgk],[data-cp-sgn],[data-cp-sgadd]'); if (!el || !canSg()) return false;
    const d = el.dataset;
    if (d.cpSgk) { st.gi = st.gi === +d.cpSgk ? -1 : +d.cpSgk; sgRepaint(); return true; }
    if (d.cpSgn !== undefined) { sgLink(st.gi, d.cpSgn); return true; }
    if (d.cpSgt) sgSet(x => { x.sgType = d.cpSgt; }, true);
    else { st.gi = -1;
      if (d.cpSgpre) { const c = SG_PRESETS[+d.cpSgpre][1]; sgSet(x => { clrCut(x, k => k.startsWith('sgC')); x.sgN = c.length; c.forEach((h, i) => { x['sgC' + (i + 1)] = h; }); x.sgRev = false; }, true); }
      else if (d.cpSgdel) sgSet(x => sgDrop(x, +d.cpSgdel), true);
      else sgSet(x => { const g = sgOf(x); if (g.sgN < 5) { x['sgC' + (g.sgN + 1)] = g['sgC' + (g.sgN + 1)]; x.sgN = g.sgN + 1; } }, true); }
    sgRepaint(); return true;
  }
  function sgField(t, final) {
    if (!t.closest || !t.closest('#cp') || !t.matches('[data-cp-sg],[data-cp-sgc],[data-cp-sgrev]') || !canSg()) return;
    const d = t.dataset;
    if (d.cpSgrev !== undefined) { if (final) sgSet(x => { x.sgRev = t.checked; }, true); return; }
    if (d.cpSgc) { const p = 'sgC' + d.cpSgc; sgSet(x => { clrCut(x, k => k === p); x[p] = t.value; }, final); if (final) sgRepaint(); return; }
    const v = parseFloat(t.value); if (isNaN(v) || (!final && (v < +t.min || v > +t.max))) return;
    const n = clampN(v, +t.min, +t.max); if (final) t.value = n;
    st.el.querySelectorAll(`[data-cp-sg="${d.cpSg}"]`).forEach(o => { if (o !== t) o.value = n; });
    sgSet(x => { x[d.cpSg] = n; }, final);
  }
  document.addEventListener('input', e => sgField(e.target, false));
  document.addEventListener('change', e => sgField(e.target, true));
  function sync(skipHex) {
    const p = st.el; if (!p) return; const hx = curHex();
    const sv = p.querySelector('[data-cp-sv]'); if (!sv) return;
    sv.style.background = `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${st.h},100%,50%))`;
    const k = p.querySelector('[data-cp-svk]'); k.style.left = st.s * 100 + '%'; k.style.top = (1 - st.v) * 100 + '%'; k.style.background = hx;
    const hk = p.querySelector('[data-cp-huek]'); hk.style.top = st.h / 360 * 100 + '%'; hk.style.background = `hsl(${st.h},100%,50%)`;
    p.querySelector('[data-cp-prev]').style.background = hx;
    if (!skipHex) p.querySelector('[data-cp-hex]').value = hx;
  }
  function render() {
    const p = st.el; if (!p) return;
    const tab = (k, n) => `<button type="button" data-cp-tab="${k}" class="flex-1 rounded-md py-1 text-[12px] font-semibold ${st.tab === k ? 'bg-ink-600 text-ink-50' : 'text-ink-300 hover:text-ink-50'}">${n}</button>`;
    p.innerHTML = `<div class="flex items-center gap-2 p-2.5 pb-0"><div class="flex flex-1 gap-0.5 rounded-lg bg-ink-800 p-0.5">${tab('theme', 'Motyw')}${tab('custom', 'Własna')}${canGrad() || canSg() ? tab('grad', 'Gradient') : ''}</div><button type="button" data-cp-close title="Zamknij" class="ib ib-sm">${ic('x', 'w-4 h-4')}</button></div>` +
      (st.tab === 'theme' ? paletteHtml() : st.tab === 'grad' ? (canSg() ? sgHtml() : gradHtml()) : customHtml());
    if (st.tab === 'custom') sync();
  }
  function place() {
    const p = st.el, a = st.el && live(); if (!p || !a) return; const r = a.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight;
    let x = Math.min(r.left, innerWidth - w - 8), y = r.bottom + 6; if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
    p.style.left = Math.max(8, x) + 'px'; p.style.top = y + 'px';
  }
  function close() { if (st.el) { st.el.remove(); st.el = null; st.anchor = null; } }
  function open(a) {
    if (st.el && st.anchor === a) { close(); return; }
    close();
    st.anchor = a; st.root = a.closest('#ftb') ? '#ftb ' : ''; st.attrs = {}; ['data-prop', 'data-scope', 'data-qs', 'data-cellprop', 'data-clr-edit', 'id'].forEach(k => { if (a.hasAttribute(k)) st.attrs[k] = a.getAttribute(k); });
    st.gi = -1; st.grad = null; { const t = textInp(); st.tab = (t && isGradient(t.value) && canGrad()) || (canSg() && selected()[0].sgOn) ? 'grad' : 'theme'; } setFrom(a.value);
    const p = st.el = document.createElement('div');
    p.style.cssText = 'position:fixed;width:232px';   // Tailwind dopisuje style z opóźnieniem, a place() mierzy okno od razu
    p.id = 'cp'; p.className = 'fixed z-[200] w-[232px] rounded-xl border border-ink-600 bg-ink-900 shadow-2xl';
    document.body.appendChild(p); render(); place(); requestAnimationFrame(place);
  }
  function dragSV(e, kind) {
    const box = e.currentTarget, rect = box.getBoundingClientRect(); box.setPointerCapture(e.pointerId);
    const mv = ev => {
      const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width)), y = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
      if (kind === 'sv') { st.s = x; st.v = 1 - y; } else st.h = Math.min(359.9, y * 360);
      sync(); apply(curHex(), false);
    };
    const up = () => { box.removeEventListener('pointermove', mv); box.removeEventListener('pointerup', up); apply(curHex(), true); };
    box.addEventListener('pointermove', mv); box.addEventListener('pointerup', up); mv(e);
  }
  // przechwytujemy natywny wybór koloru
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('input[type=color]');
    if (a && !a.closest('#cp')) { e.preventDefault(); e.stopPropagation(); open(a); }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && st.el) { close(); e.stopPropagation(); } }, true);
  document.addEventListener('pointerdown', e => { if (st.el && !e.target.closest('#cp') && !(e.target.closest && e.target.closest('input[type=color]'))) close(); }, true);
  addEventListener('resize', place);
  document.addEventListener('click', async e => {
    const p = st.el; if (!p || !e.target.closest('#cp')) return;
    const t = e.target, q = s => t.closest(s);
    if (q('[data-cp-close]')) return close();
    if (sgClick(q)) return;
    const g = st.grad;   // zakładka Gradient
    if (g) {
      const gt = q('[data-cp-gtype]'), gp = q('[data-cp-gpre]'), sd = q('[data-cp-sdel]');
      if (gt) { g.type = gt.dataset.cpGtype; render(); applyGrad(true); return; }
      if (gp) { st.grad = parseGradient(GPRESETS[+gp.dataset.cpGpre][1]); render(); applyGrad(true); return; }
      if (sd && g.stops.length > 2) { g.stops.splice(+sd.dataset.cpSdel, 1); st.gi = -1; render(); applyGrad(true); return; }
      const sl = q('[data-cp-slk]'), sn = q('[data-cp-sln]');
      if (sl) { st.gi = st.gi === +sl.dataset.cpSlk ? -1 : +sl.dataset.cpSlk; render(); place(); return; }
      if (sn) { linkStop(sn.dataset.cpSln); return; }
      if (q('[data-cp-sadd]') && g.stops.length < 4) {
        st.gi = -1;
        const a = g.stops[g.stops.length - 2], b = g.stops[g.stops.length - 1];
        g.stops.splice(g.stops.length - 1, 0, { c: mix(toHex(a.c), toHex(b.c), .5), p: Math.round((a.p + b.p) / 2) }); render(); applyGrad(true); return;
      }
    }
    const tb = q('[data-cp-tab]'); if (tb) { st.tab = tb.dataset.cpTab; render(); place(); return; }
    if (q('[data-cp-none]')) { setNone(); return close(); }
    const lk = q('[data-cp-link]'); if (lk) { linkTo(lk.dataset.cpLink); return close(); }
    const sw = q('[data-cp]'); if (sw) { setFrom(sw.dataset.cp); apply(sw.dataset.cp, true); return close(); }
    if (q('[data-cp-save]')) { const l = saved().filter(c => c !== curHex()); l.unshift(curHex()); try { localStorage.setItem(SAVE, JSON.stringify(l.slice(0, 14))); } catch {} apply(curHex(), true); return close(); }
    if (q('[data-cp-eye]')) { try { const r = await new EyeDropper().open(); setFrom(r.sRGBHex); sync(); apply(curHex(), true); } catch {} }
  });
  document.addEventListener('pointerdown', e => {
    const sv = e.target.closest && e.target.closest('#cp [data-cp-sv]'), hu = e.target.closest && e.target.closest('#cp [data-cp-hue]');
    if (sv) { e.preventDefault(); dragSV({ currentTarget:sv, pointerId:e.pointerId, clientX:e.clientX, clientY:e.clientY }, 'sv'); }
    else if (hu) { e.preventDefault(); dragSV({ currentTarget:hu, pointerId:e.pointerId, clientX:e.clientX, clientY:e.clientY }, 'hue'); }
  });
  document.addEventListener('input', e => {   // pola zakładki Gradient: kąt, kolory i pozycje punktów
    const t = e.target, g = st.grad; if (!g || !t.closest || !t.closest('#cp')) return;
    if (t.matches('[data-cp-gang],[data-cp-gangn]')) { g.angle = clampN(+t.value || 0, 0, 360); const o = st.el.querySelector(t.matches('[data-cp-gang]') ? '[data-cp-gangn]' : '[data-cp-gang]'); if (o) o.value = g.angle; }
    else if (t.matches('[data-cp-sc]')) { const s = g.stops[+t.dataset.cpSc]; s.c = t.value; s.k = ''; }
    else if (t.matches('[data-cp-sp]')) g.stops[+t.dataset.cpSp].p = clampN(+t.value || 0, 0, 100);
    else return;
    applyGrad(false);
  });
  document.addEventListener('change', e => { const t = e.target; if (st.grad && t.closest && t.closest('#cp') && t.matches('[data-cp-gang],[data-cp-gangn],[data-cp-sc],[data-cp-sp]')) { applyGrad(true); if (t.matches('[data-cp-sc]')) render(); } });
  document.addEventListener('input', e => {
    const h = e.target.closest && e.target.closest('#cp [data-cp-hex]'); if (!h) return;
    let v = h.value.trim(); if (v[0] !== '#') v = '#' + v;
    if (/^#([0-9a-f]{6}|[0-9a-f]{3})$/i.test(v)) { setFrom(v); sync(true); apply(curHex(), true); }
  });
  return { close };
})();
