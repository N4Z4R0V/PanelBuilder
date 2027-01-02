'use strict';
/* =====================================================================
   RENDER ELEMENTÓW (jeden generator dla płótna i eksportu)
   ===================================================================== */
// Kolor tekstu może być gradientem: samo „color” go nie przyjmuje, więc tu dajemy pierwszy kolor gradientu (zapas dla edycji i widgetów
// bez nakładki), a właściwy gradient maluje nakładka z textGradSpan (tło przycięte do liter).
function textBase(c) { const g = parseGradient(c); return g ? g.stops[0].c : safeColor(c, '#111'); }
// tło ma zapas u góry i u dołu, bo przy małej interlinii ucinałoby ogonki liter (y, g, p); ujemny margines zachowuje układ
function textGradSpan(c, html) {
  return isGradient(c) ? `<span style="padding:.2em 0;margin:-.2em 0;background-image:${safeColor(c)};-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;">${html}</span>` : html;
}
function textCss(el) {
  const j = el.textAlign === 'center' ? 'center' : el.textAlign === 'right' ? 'flex-end' : 'flex-start';
  const ff = String(el.fontFamily).replace(/[^\w\s-]/g, '');
  return `font-family:'${ff}',system-ui,sans-serif;font-size:${+el.fontSize || 14}px;font-weight:${el.fontWeight};font-style:${el.italic ? 'italic' : 'normal'};` +
    `text-decoration:${[el.underline && 'underline', el.strike && 'line-through'].filter(Boolean).join(' ') || 'none'};text-transform:${el.uppercase ? 'uppercase' : 'none'};text-align:${el.textAlign};justify-content:${j};` +
    `line-height:${+el.lineHeight || 120}%;letter-spacing:${+el.letterSpacing || 0}px;color:${textBase(el.textColor)};` +
    'overflow-wrap:anywhere;' + (el.textShadow ? 'text-shadow:1px 2px 4px rgba(0,0,0,.35);' : '');
}

/* Render elementu deleguje do rejestru widgetĂłw (PB.register w js/widgets/*.js).
   o = { pos: styl pozycji, live: kontrolki aktywne, exp: eksport (id + role), snap: wersja bez skryptĂłw (PNG / SVG) } */
function controlHtml(el, o) { return PB.renderEl(el, o); }
/* =====================================================================
   PŁÓTNO
   ===================================================================== */
const board = $('#board'), stage = $('#stage'), area = $('#area'), ftb = $('#ftb'), inspector = $('#inspector');

/* rozmiar i powiększenie płótna; zwraca wysokość widocznej części */
function boardSize() {
  const z = ui.zoom, VH = ui.live ? phH() : panel.height;
  stage.style.width = panel.width * z + 'px'; stage.style.height = VH * z + 'px';
  // przezroczysty panel: w edytorze szachownica, w Podglądzie tło zapisanej strony
  const bg = safeColor(panel.bgColor, '#fff'), see = bg !== 'transparent' ? bg : ui.live ? '#f0f2f5' : 'repeating-conic-gradient(#dfe3e8 0 25%, #fff 0 50%) 0 0 / 16px 16px';
  Object.assign(board.style, { width: panel.width + 'px', height: VH + 'px', background: see, transform: `scale(${z})` });
  board.style.setProperty('--iz', 1 / z); board.style.setProperty('--gs', GRID + 'px');
  return VH;
}
// zmiana samego powiększenia, bez rysowania elementów od nowa
function boardScale() { boardSize(); phDraw(); requestAnimationFrame(drawRulers); }
function renderBoard() {
  ensureLayers(); sortLayers(); syncLinks();
  const single = selIds.length === 1; boardSize(); board.dataset.live = ui.live ? activeTab : '';
  board.classList.toggle('grid', ui.grid && !ui.live);
  board.classList.toggle('live', ui.live);
  board.classList.toggle('drawing', ui.tool !== 'select' && !ui.live);

  visEditOff();
  const V = ui.live && visNeeded() ? visMap(elements.filter(e => !isOut(e) && inPanel(e))) : null;   // Podgląd: pokazywanie i ukrywanie jak na stronie
  const list = elements.filter(e => !isHid(e) && !(ui.crop && ui.crop.id === e.id)), html = e => V && inPanel(e) ? elHtml(e).replace('<div', () => '<div' + V.attr(e)) : elHtml(e);
  const scr = ui.live && phScr(), was = scr && board.dataset.scr === activeTab ? board.querySelector('[data-pbscr]') : null, top = was ? was.scrollTop : 0;   // odświeżenie Podglądu nie przewija ekranu na początek
  phLive = scr ? phStuck(list) : new Map(); board.dataset.scr = scr ? activeTab : '';
  const music = musHold(); board.innerHTML = scr ? phScreen(list, phLive, html) : list.map(html).join(''); music();
  if (top) board.querySelector('[data-pbscr]').scrollTop = top;
  phDraw();
  if (ui.crop) renderCrop();

  $('#empty-hint').classList.toggle('hidden', elements.length > 0 || ui.live);
  $('#empty-hint').classList.toggle('flex', elements.length === 0 && !ui.live);
  if (!ui.live) board.insertAdjacentHTML('beforeend', (panel.guides || []).map((g, i) => `<div class="ug ${g.a}" data-gi="${i}" style="${g.a === 'v' ? 'left' : 'top'}:${g.p}px"></div>`).join(''));
  board.insertAdjacentHTML('beforeend', regionSvg());
  requestAnimationFrame(drawRulers);
  renderTabs();
  $('#canvas-title').innerHTML =`${ic('file', 'w-3.5 h-3.5')}<span class="font-medium text-ink-300">${esc(panel.title)}</span><span>· ${panel.width} × ${panel.height} px</span>`;
}
function elHtml(el) {
  const sel = !ui.live && selIds.includes(el.id), single = selIds.length === 1;
  let handles = '';
  if (sel && single && !isLock(el)) {
    if (isLine(el)) {
      const P = lp(el), w = el.w, h = el.h, G = lineGeo(el);
      handles = [['p1', el.fx ? w - P : P, el.fy ? h - P : P], ['p2', el.fx ? P : w - P, el.fy ? P : h - P], ...(el.type === 'dimang' && el.q3x !== undefined ? [['p3', el.q3x, el.q3y]] : [])]
        .map(([n, x, y]) => `<i class="hdl pt" data-h="${n}" style="left:calc(${x}px + var(--o));top:calc(${y}px + var(--o))"></i>`).join('') +
        (['dim','dimang','dimrad'].includes(el.type) || el.route ? '' : `<i class="hdl pt tail" data-h="bend" title="Przeciągnij, aby wygiąć linię (przeciągnij na środek = prosta)" style="left:calc(${G.mx + G.ox}px + var(--o));top:calc(${G.my + G.oy}px + var(--o))"></i>`);
    } else {
      handles = ['nw','n','ne','e','se','s','sw','w'].map(d => `<i class="hdl" data-h="${d}"></i>`).join('') + '<i class="rot-stem"></i><i class="hdl" data-h="rot" title="Obróć (Shift = co 15°)"></i>';
      if (isPoly(el)) handles += penHandles(el);   // linia łamana / splajn: uchwyty pojedynczych punktów (js/tools/draw.js)
      const S = el.type === 'shape' ? starOf(el) : null;
      if (S) { const a = Math.PI / S.n - Math.PI / 2, k = S.ri / 100;   // żółty punkt: głębokość gwiazdy (pierwszy wierzchołek wewnętrzny)
        handles += `<i class="hdl pt par" data-h="sri" title="Przeciągnij, aby zmienić głębokość gwiazdy" style="left:calc(${el.w / 2 + el.w / 2 * k * Math.cos(a)}px + var(--o));top:calc(${el.h / 2 + el.h / 2 * k * Math.sin(a)}px + var(--o))"></i>`; }
      else if (el.type === 'callout' || (el.type === 'shape' && !SHAPES[el.shape] && el.shape !== 'ellipse')) {   // żółty punkt: zaokrąglenie narożników
        const R = Math.min(Math.max(0, +el.radius || 0), Math.floor(el.type === 'shape' ? shapeMaxStroke(el) : Math.min(el.w, el.h) / 2));
        handles += `<i class="hdl pt par" data-h="rad" title="Przeciągnij, aby zaokrąglić narożniki" style="left:calc(${Math.min(14 + R, Math.max(14, el.w - 14))}px + var(--o));top:calc(14px + var(--o))"></i>`; }
      if (el.type === 'callout') handles += `<i class="hdl pt tail" data-h="tail" title="Przeciągnij, aby wskazać cel dymka" style="left:calc(${+el.tx || 0}px + var(--o));top:calc(${+el.ty || 0}px + var(--o))"></i>`;
    }
  }
  let curved = false;
  if (isLine(el) && !el.route && !['dim', 'dimang', 'dimrad'].includes(el.type)) {   // wygięta linia: ramka najechania ma obejmować całą krzywą, nie tylko punkty końcowe
    const G = lineGeo(el);
    if (G.curved) {
      const ext = (a, c, b) => { const d = a - 2 * c + b, t = d ? (a - c) / d : -1; return t > 0 && t < 1 ? (1 - t) * (1 - t) * a + 2 * t * (1 - t) * c + t * t * b : a; };   // ekstremum krzywej Béziera (Q) na jednej osi
      const xs = [G.x1, G.x2, ext(G.x1, G.cx, G.x2)], ys = [G.y1, G.y2, ext(G.y1, G.cy, G.y2)], pd = Math.max(2, (+el.strokeWidth || 1) / 2);
      const x0 = Math.min(...xs) - pd, y0 = Math.min(...ys) - pd;
      handles += `<svg class="lhit" width="1" height="1"><path d="M${G.x1} ${G.y1}Q${G.cx} ${G.cy} ${G.x2} ${G.y2}" fill="none" stroke="transparent" stroke-width="${Math.max(14, (+el.strokeWidth || 1) + 8)}" stroke-linecap="round"/></svg>` +   // niewidoczna ścieżka: kursor nad łukiem aktywuje element, mimo że ramka .el obejmuje tylko punkty końcowe
        `<i class="lbox" style="left:${x0}px;top:${y0}px;width:${Math.max(...xs) + pd - x0}px;height:${Math.max(...ys) + pd - y0}px"></i>`;
      curved = true;
    }
  }
  const posCss = `left:${el.x}px;top:${phY(el, phLive.get(el))}px;width:${el.w}px;height:${el.h}px;${fxBlendCss(el)}${el.rot ? `transform:rotate(${el.rot}deg);` : ''}`;
  return `<div class="el${sel ? ' sel' : ''}${isLock(el) ? ' locked' : ''}${isLine(el) ? ' is-line' : ''}${curved ? ' curved' : ''}${!ui.live && !inPanel(el) ? ' outside' : ''}${!ui.live && goHot(el) ? ' hot' : ''}" data-id="${el.id}"${ui.live && el.type !== 'button' && goIs(el) ? goLink(el) : ''} style="${posCss}">${controlHtml(el, { pos:'width:100%;height:100%;', live:ui.live })}${handles}</div>`;
}
function refreshEl(el) {
  const n = board.querySelector(`.el[data-id="${el.id}"]`);
  if (!n) return renderBoard();
  const t = document.createElement('template'); t.innerHTML = elHtml(el);
  n.replaceWith(t.content.firstElementChild);
}
function applyPos(el) {
  const n = board.querySelector(`.el[data-id="${el.id}"]`);
  if (n) Object.assign(n.style, { left:el.x + 'px', top:el.y + 'px', width:el.w + 'px', height:el.h + 'px', transform:el.rot ? `rotate(${el.rot}deg)` : '' });
}
function bbox(list) {
  const x1 = Math.min(...list.map(e => e.x)), y1 = Math.min(...list.map(e => e.y));
  const x2 = Math.max(...list.map(e => e.x + e.w)), y2 = Math.max(...list.map(e => e.y + e.h));
  return { x:x1, y:y1, w:x2 - x1, h:y2 - y1 };
}
const clearGuides = () => $$('.gl', board).forEach(g => g.remove());
function addGuide(dir, pos) {
  const g = document.createElement('div'); g.className = 'gl ' + dir;
  if (dir === 'v') g.style.left = pos + 'px'; else g.style.top = pos + 'px';
  board.appendChild(g);
}

/* =====================================================================
   PASEK NARZĘDZI NAD ELEMENTEM
   ===================================================================== */
function caseMenuHtml(on) {
  if (!on || !ui.caseMenu) return '';
  return `<div class="absolute left-0 top-full z-50 mt-1 flex min-w-[170px] flex-col rounded-lg border border-ink-600 bg-ink-900 py-1 text-left shadow-2xl">` +
    CASES.map(([k, n]) => `<button class="px-3 py-1.5 text-left text-[12px] text-ink-200 hover:bg-ink-800 hover:text-brand" data-act="case:${k}">${n}</button>`).join('') + `</div>`;
}
function renderFtb() {
  const els = selected();
  if (ui.crop && !ui.live) { cropBar(); return; }   // przycinanie obrazu: pasek Zatwierdź / Cały obraz / Anuluj
  if (!els.length || ui.live || (drag && drag.moved)) { ftb.classList.add('hidden'); ftb.classList.remove('flex'); return; }
  const e = els[0];
  const WF = els.length === 1 ? PB.widgets[e.type] : null, wbar = WF && WF.ftb && !isLock(e) ? WF.ftb(e, caseMenuHtml(true)) : null;
  ftb.style.cssText += wbar ? ';flex-wrap:wrap;width:max-content;max-width:720px' : ';flex-wrap:;width:;max-width:';   // pasek komórek tabeli jest długi: dwa rzędy zamiast przycisków poza ekranem
  if (wbar) { ftb.innerHTML = wbar; ftb.classList.remove('hidden'); ftb.classList.add('flex'); positionFtb(); return; }  const textual = els.some(x => HAS_TEXT.includes(x.type));
  const heads = els.every(x => x.type === 'heading');
  const b = (act, icon, title, on) => `<button class="ib ${on ? 'on' : ''}" data-act="${act}" title="${title}">${ic(icon, 'w-4 h-4')}</button>`;
  const fs = +e.fontSize;
  ftb.innerHTML =
    (heads ? `<select data-preset class="h-7 rounded-md border-0 bg-ink-800 px-1.5 text-[11px] text-ink-100 outline-none" title="Styl nagłówka">
        ${[['h1','Nagłówek 1',32],['h2','Nagłówek 2',24],['h3','Nagłówek 3',19],['p','Tekst zwykły',14]].map(([k,n,s]) => `<option value="${k}" ${k === (fs >= 28 ? 'h1' : fs >= 22 ? 'h2' : fs >= 17 ? 'h3' : 'p') ? 'selected' : ''}>${n}</option>`).join('')}</select><div class="sep mx-1"></div>` : '') +
    (textual ? `
      ${b('toggle:bold','bold','Pogrubienie (Ctrl+B)', e.fontWeight === '700')}
      ${b('toggle:italic','italic','Kursywa', e.italic)}
      ${b('toggle:underline','underline','Podkreślenie', e.underline)}
      ${b('case:menu','upper','Zmień wielkość liter (lower, UPPER, camelCase, snake_case…)', ui.caseMenu)}
      <input type="number" data-prop="fontSize" data-num min="8" max="1920" value="${fs}" title="Rozmiar czcionki" class="mx-0.5 h-7 w-11 rounded-md border border-ink-600 bg-ink-950 text-center text-[11px] text-ink-100 outline-none focus:border-brand">
      <input type="color" data-prop="textColor" value="${toHex(e.textColor)}" title="Kolor tekstu" class="clr-r h-7 w-7 cursor-pointer">
      <div class="sep mx-1"></div>
      ${b('set:textAlign:left','taL','Do lewej', e.textAlign === 'left')}
      ${b('set:textAlign:center','taC','Wyśrodkuj', e.textAlign === 'center')}
      ${b('set:textAlign:right','taR','Do prawej', e.textAlign === 'right')}
      <div class="sep mx-1"></div>` : '') +
    (els.length === 1 && e.type === 'text' && e.rich ? `<span class="px-1 text-[10px] font-semibold text-ink-400" title="Formatowanie zaznaczonego fragmentu (w trybie edycji – dwuklik)">Fragment</span>${b('rich:b','bold','Pogrubienie fragmentu (Ctrl+B)')}${b('rich:i','italic','Kursywa fragmentu (Ctrl+I)')}${b('rich:u','underline','Podkreślenie fragmentu (Ctrl+U)')}<button class="btn btn-sm" data-act="rich:link" title="Wstaw / usuń link (Ctrl+K)">Link</button><button class="btn btn-sm" data-act="rich:clear" title="Usuń formatowanie fragmentu">Wyczyść</button><div class="sep mx-1"></div>` : '') +
    (els.every(x => ANN.includes(x.type) && x.type !== 'blur') ? `<input type="color" data-qs value="${toHex(mainColor(e))}" title="Kolor" ${e.sgOn && sgMain(e) ? `style="background:${gradStr(gradOf(e))}"` : ''} class="clr-r ${e.sgOn && sgMain(e) ? 'clr-g' : ''} h-7 w-7 cursor-pointer">` +
      (els.every(x => ['arrow','line','dim','dimang','dimrad','pen','shape','callout'].includes(x.type)) ? `<select data-qsw title="Grubość linii" class="mx-0.5 h-7 rounded-md border-0 bg-ink-800 px-1 text-[11px] text-ink-100 outline-none">${[1,2,3,4,6,8,12,16,24].map(n => `<option value="${n}" ${+e.strokeWidth === n ? 'selected' : ''}>${n} px</option>`).join('')}</select>` : '') +
      '<div class="sep mx-1"></div>' : '') +
    (els.length === 1 && e.type === 'image' ? `<button class="btn btn-sm" data-act="crop" title="Przytnij obraz (2× klik)">${ic('crop', 'w-4 h-4')} Przytnij</button><div class="sep mx-1"></div>` : '') +
    b('dup','copy','Duplikuj (Ctrl+D)') +
    `<button class="ib hover:!bg-red-950 hover:!text-red-400" data-act="del" title="Usuń (Del)">${ic('trash')}</button>` + caseMenuHtml(textual);
  ftb.classList.remove('hidden'); ftb.classList.add('flex');
  positionFtb();
}
ftb.addEventListener('mousedown', e => { if (e.target.closest('[data-act^="rich:"]')) e.preventDefault(); });   // nie zabieraj fokusu edytorowi
function positionFtb() {
  const els = selected(); if (!els.length) return;
  const z = ui.zoom, w = ftb.offsetWidth, h = ftb.offsetHeight;
  // obrys z uwzględnieniem obrotu (żeby pasek nie zasłaniał uchwytu obrotu)
  const pts = els.flatMap(e => { const t = (e.rot || 0) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * e.w / 2 * c - b * e.h / 2 * s, cy + a * e.w / 2 * s + b * e.h / 2 * c]); });
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), bb = { x:Math.min(...xs), y:Math.min(...ys) }; bb.w = Math.max(...xs) - bb.x; bb.h = Math.max(...ys) - bb.y;
  const rotH = els.length === 1 && !isLine(els[0]) ? 40 : 0;   // miejsce na uchwyt obrotu
  let top = bb.y * z - h - 10 - rotH;
  if (top < -24) top = (bb.y + bb.h) * z + 36;   // przy górnej krawędzi: pod elementem, niżej niż etykieta wymiarów
  ftb.style.left = Math.max(-40, Math.min(bb.x * z, panel.width * z - w + 40)) + 'px';
  ftb.style.top = top + 'px';
}

