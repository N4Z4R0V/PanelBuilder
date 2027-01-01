'use strict';
/* =====================================================================
   PB – jedno wspólne namespace + rejestr widgetów
   Skrypty ładowane klasycznie (<script src>), bez modułów ES: działa też z file://.
   Każdy element (widget) rejestruje się w JEDNYM miejscu przez PB.register(type, def):
     name, pl        – nazwa krótka / opis (paleta, inspektor, warstwy)
     group           – grupa w palecie „Dodaj” (brak = nie ma w palecie)
     icon            – ikona (opcjonalnie)
     defaults        – domyślne właściwości nowego elementu
     caps            – { text, frame, accent, editable, linkable, ann }
     render(el, c)   – HTML/SVG elementu (c = kontekst z PB.ctx)
     inspector(el, F, X) – pola sekcji „Treść” (zwraca HTML)
     style(el, F, X)     – dodatkowe pola sekcji „Wygląd” (opcjonalnie)
     ftb(el, caseMenu)   – własny pasek nad elementem (zwraca HTML lub null)
     onAction(els, act, val) – akcje data-act="<act>:..." dla tego typu (zwraca true, gdy zmieniono dane)
   ===================================================================== */
window.PB = window.PB || {};
PB.widgets = {};
PB.actions = {};   // act -> [typy, które go obsługują]

/* Tabele pochodne rejestru (stare nazwy zostają jako wspólne stałe, ale nikt nie utrzymuje ich ręcznie) */
const TYPES = {}, DEFAULTS = {}, HAS_TEXT = [], HAS_FRAME = [], HAS_ACCENT = [], NO_EDIT = [], ANN = [];
const GROUPS = ['Stemple', 'Układ i okna', 'Tekst i media', 'Pola formularza', 'Przyciski i status', 'Dane i obliczenia'].map(n => [n, []]);
const LINKABLE = new Set();

PB.register = function (type, def) {
  const caps = def.caps || {};
  PB.widgets[type] = def;
  TYPES[type] = { name: def.name, pl: def.pl || def.name };
  DEFAULTS[type] = def.defaults || {};
  if (caps.text) HAS_TEXT.push(type);
  if (caps.frame) HAS_FRAME.push(type);
  if (caps.accent) HAS_ACCENT.push(type);
  if (caps.editable === false) NO_EDIT.push(type);
  if (caps.ann) ANN.push(type);
  if (caps.linkable) LINKABLE.add(type);
  if (def.group) { const g = GROUPS.find(x => x[0] === def.group); if (g) g[1].push(type); }
};
/* Stempel = gotowy „box” w grupie Stemple (nie jest osobnym typem elementu) */
PB.registerStamps = function (stamps) {
  const g = GROUPS.find(x => x[0] === 'Stemple');
  Object.keys(stamps).forEach(k => g[1].push('stamp:' + k));
};

/* Kontekst renderu elementu – wspólne style i pomocnicze, żeby widgety nie powtarzały tego samego */
PB.ctx = function (el, o) {
  const { live, exp } = o;   // o.snap: wersja bez skryptów (PNG / SVG)
  const bg = safeColor(el.bgColor), bcg = parseGradient(el.borderColor), bc = bcg ? bcg.stops[0].c : safeColor(el.borderColor, '#cbd5e1'), ac = safeColor(el.accent, '#2563eb');
  const pid = (live || exp) && el.aiId ? ` data-pbid="${esc(el.aiId)}"` : '';   // wiąże element z formułami / wykresami (Podgląd i eksport)
  const attrs = exp ? ` id="${esc(el.aiId)}"${pid}${pbTypeAttr(el, exp)}${el.aiNote ? ` data-role="${esc(el.aiNote)}"` : ''}${el.ariaLabel ? ` aria-label="${esc(el.ariaLabel)}"` : ''}` : ` class="ctl"${pid}`;
  const dsc = el.type === 'calendar' ? Math.min(el.w / 260, el.h / 268) : el.type === 'date' ? Math.min(el.h / 34, el.w / 150) : el.type === 'clock' ? Math.min(el.w / 300, el.h / 110) : 1;
  const sc = el.autoScale === false ? 1 : clamp(dsc, .5, 8);   // tekst kalendarza / daty rośnie razem z rozmiarem elementu
  const T = textCss(sc === 1 ? el : { ...el, fontSize: (+el.fontSize || 14) * sc });
  const isAnn = el.stroke !== undefined || !!(PB.widgets[el.type] && PB.widgets[el.type].caps && PB.widgets[el.type].caps.ann);
  const fx = FX_NO.includes(el.type) ? { css: el.blend === 'multiply' ? 'mix-blend-mode:multiply;' : '', defs: '' } : PB.fx(el, isAnn);   // efekty wyglądu (js/core/effects.js)
  // gradient ramki i poświaty: ramka CSS zostaje przezroczysta (trzyma miejsce), a bc to pierwszy kolor gradientu dla linii wewnątrz elementu (np. siatki tabeli)
  const fr = isAnn || FX_NO.includes(el.type) ? null : fxFrame(el, 'f'), frCss = fr ? fxFrameCss(el, fr, exp && !o.snap && panel.mobileMode === 'stack') : '', framed = HAS_FRAME.includes(el.type);
  // przechylenie 3D dopisujemy do istniejącego transform (w eksporcie obrót elementu jest już w pos), inaczej dwa „transform” w jednym stylu nadpisałyby się
  const pos = !fx.tf ? o.pos : /transform:/.test(o.pos) ? o.pos.replace(/transform:([^;]*);/, (m, a) => `transform:${a} ${fx.tf};`) : `${o.pos}transform:${fx.tf};`;
  const common = `${pos}box-sizing:border-box;margin:0;opacity:${(el.opacity ?? 100) / 100};${isAnn ? '' : fx.css}${framed ? '' : frCss}`;
  const bst = ['dashed', 'dotted'].includes(el.borderStyle) ? el.borderStyle : 'solid';
  const grad = isGradient(bg);   // gradient jako tło elementu HTML: background-image (background-color nie przyjmuje gradientu)
  const crossL = el.cross ? `linear-gradient(to top right,transparent calc(50% - 1.5px),${bc} calc(50% - 1.5px),${bc} calc(50% + 1.5px),transparent calc(50% + 1.5px)),linear-gradient(to bottom right,transparent calc(50% - 1.5px),${bc} calc(50% - 1.5px),${bc} calc(50% + 1.5px),transparent calc(50% + 1.5px))` : '';
  const imgL = [crossL, grad ? bg : ''].filter(Boolean).join(',');
  const crossBg = imgL ? `background-image:${imgL};` : '';
  const frame = `background-color:${grad ? 'transparent' : bg};${crossBg}border:${el.borderWidth}px ${bst} ${fr && fr.ring ? 'transparent' : bc};border-radius:${el.radius}px;${frCss}`;   // border-image musi stać po „border”, które je kasuje; stałe id „f” (osobny dokument) = ten sam adres obrazka przy każdym odświeżeniu, bez migania
  // pasek z boku lub u dołu (alert, zakładki): border-image zastępuje całą ramkę CSS, więc przy poświacie z gradientem pasek rysuje tło
  const edge = (side, px, col) => fr ? `linear-gradient(${col},${col}) ${side}/${side === 'left' ? `${px}px 100%` : `100% ${px}px`} no-repeat border-box,` : '';
  const c = { o, pos, live, exp, bg, bc, ac, edge, attrs, sc, T, common, frame, flex: 'display:flex;align-items:center;', ti: live || (exp && !o.snap && !o.seal) ? '' : ' tabindex="-1"', lab: esc(el.label), labg: textGradSpan(el.textColor, esc(el.label)) };
  if (isAnn) {   // dodatki dla adnotacji (SVG)
    c.col = safeColor(el.stroke, '#ef4444'); c.fill = bg === 'transparent' ? 'none' : bg; c.defs = '';
    const sg = grad ? svgGradient(bg, 'gr-' + (PB._gid = (PB._gid || 0) + 1)) : null; if (sg) { c.fill = sg.fill; c.defs = sg.defs; }
    c.sw = Math.max(0, +el.strokeWidth || 0); c.w = Math.max(1, +el.w || 1); c.h = Math.max(1, +el.h || 1);
    c.dash = el.dash === 'dashed' ? ` stroke-dasharray="${c.sw * 3} ${c.sw * 2}"` : el.dash === 'dotted' ? ` stroke-dasharray="0 ${c.sw * 2}"` : '';
    c.base = `${pos}box-sizing:border-box;margin:0;opacity:${(el.opacity ?? 100) / 100};${fx.css}`;
    c.glow = (inner, hole) => fxGlowSvg(el, inner, c.w, c.h, hole);
    let drawn = ''; c.svg = inner => { drawn += inner; return `<svg width="${c.w}" height="${c.h}" viewBox="0 0 ${c.w} ${c.h}" style="position:absolute;left:0;top:0;overflow:visible;display:block" aria-hidden="true">${inner}</svg>`; };
    c.wrap = inner => `<div${attrs} style="${c.base}">${fx.defs}${c.glow(drawn)}${inner}</div>`;
  }
  return c;
};
PB.renderEl = function (el, o) {
  const w = PB.widgets[el.type];
  if (typeof PBFX !== 'undefined' && PBFX.loc !== panelLoc()) PBFX.setLoc(panelLoc());   // format liczb i słowa tak / nie wg języka panelu
  return w && w.render ? (w.render(el, PB.ctx(el, o)) || '') : '';
};

/* Dispatch akcji widgetów (data-act="<act>:<p>:<v>"): onAction(els, act, p, v) każdego typu z listy def.acts.
   Zwraca null, gdy żaden widget nie obsługuje akcji; false – gdy nic nie zmieniono (bez commit); true – zmieniono. */
PB.dispatchAction = function (els, act, p, v) {
  let handled = false, changed = true;
  new Set(els.map(e => e.type)).forEach(t => {
    const w = PB.widgets[t];
    if (w && w.onAction && (w.acts || []).includes(act)) {
      handled = true;
      if (w.onAction(els.filter(e => e.type === t), act, p, v) === false) changed = false;
    }
  });
  return handled ? changed : null;
};
PB.linkable = e => !!e && LINKABLE.has(e.type);
