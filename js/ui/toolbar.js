'use strict';
/* =====================================================================
   PASEK NARZĘDZI RYSOWANIA (styl Snagit) + lista kształtów
   ===================================================================== */
/* kształty: ikona przycisku pokazuje wybrany kształt; po klawiszu K litera / cyfra wybiera kształt */
const SHAPE_KEYS = { rect:'R', ellipse:'E', triangle:'T', rtriangle:'Y', diamond:'D', parallelogram:'P', trapezoid:'Z', pentagon:'5', hexagon:'6', octagon:'8', star4:'4', star5:'S', star6:'7', cross:'X', arrowr:'A', arrowl:'L', arrowu:'U', arrowd:'J', chevron:'V', pentarrow:'N', heart:'H', bolt:'B', cloud:'C', moon:'M', donut:'O', bubble:'G', bubbleo:'I', banner:'F', cylinder:'Q' };
const SHAPE_BY_KEY = Object.fromEntries(Object.entries(SHAPE_KEYS).map(([id, k]) => [k.toLowerCase(), id]));
const shapeIconSvg = () => `<svg viewBox="-6 -6 112 112" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" data-shicon="${ui.shapeKind}">${shapePreview(ui.shapeKind)}</svg>`;
function syncShapeIcon() {
  const s = $('#toolbar [data-act="tool:shapes"] svg'); if (s && s.dataset.shicon !== ui.shapeKind) s.outerHTML = shapeIconSvg();
}
/* grupy narzędzi: przycisk dzielony – ikona = ostatnio użyte narzędzie z grupy, wąska strzałka = lista */
const TOOL_GROUPS = [
  { id:'lines', name:'Linia', list:'Lista narzędzi: Linia', tools:['line', 'arrow', 'elbow', 'scurve', 'poly', 'spline', 'pen'], after:'select' },
  { id:'dims', name:'Wymiary', list:'Lista narzędzi: Wymiary', tools:['dim', 'dimang', 'dimrad'], after:'shapes' },
  { id:'anns', name:'Adnotacje', list:'Lista narzędzi: Adnotacje', tools:['highlight', 'callout', 'step', 'blur'], after:'annText' },
  { id:'region', name:'Zaznacz', list:'Lista narzędzi: Zaznacz', tools:REGION_TOOLS }   // bez „after”: zawsze na końcu narzędzi
];
// zaznaczanie fragmentu nie tworzy elementu, więc nie ma go w TOOLS
const REGION_DEF = {
  rsel: { name:'Prostokąt', icon:'rsel', key:'m', tip:'Zaznaczenie prostokątne – zaznacz obszar, aby skopiować lub wyciąć fragment zdjęcia' },
  lasso: { name:'Lasso', icon:'lasso', key:'s', tip:'Lasso – zaznacz dowolny kształt, aby skopiować lub wyciąć fragment zdjęcia' }
};
const toolDef = id => TOOLS[id] || REGION_DEF[id];
const groupLast = {};
const TOOL_HINT = { dim:'Kliknij dwa punkty (przyciągają się do figur), przeciągnij, by odsunąć linię wymiarową. Alt wyłącza przyciąganie.', dimang:'Kliknij wierzchołek, koniec ramienia i trzeci punkt – kąt liczy się sam.', dimrad:'Kliknij środek koła i punkt na okręgu; w panelu przełączysz R / ⌀.',
  poly:'Klikaj kolejne punkty. Enter, dwuklik lub Esc kończy linię. Shift = kąty co 45°.', spline:'Klikaj punkty – krzywa wygładza się sama. Enter, dwuklik lub Esc kończy splajn.',
  line:'Przeciągnij od początku do końca. Shift = kąty co 45°.', arrow:'Przeciągnij od początku do końca grotu. Shift = kąty co 45°.', pen:'Rysuj odręcznie; po zakończeniu uprościsz linię do splajnu w panelu właściwości.',
  rect:'Przeciągnij, by narysować. Shift = kwadrat.', ellipse:'Przeciągnij, by narysować. Shift = koło.', annText:'Kliknij lub przeciągnij ramkę, potem wpisz tekst.', blur:'Przeciągnij po obszarze do ukrycia (rozmycie lub zamalowanie).' };
const groupOf = id => TOOL_GROUPS.find(g => g.tools.includes(id));
const groupCurId = g => groupLast[g.id] || g.tools[0], groupCur = g => toolDef(groupCurId(g));
const groupTitle = t => `${t.tip || t.name} (${t.key.toUpperCase()})`;
const caretBtn = (attr, label) => `<button type="button" class="tcaret" ${attr} title="${label}" aria-label="${label}" aria-haspopup="menu" aria-expanded="false">▾</button>`;
function groupBtn(g) {
  const t = groupCur(g);
  return `<div class="tsplit"><button class="tool" data-grp="${g.id}" title="${groupTitle(t)}"><span class="contents" data-grpicon data-cur="${groupCurId(g)}">${ic(t.icon, 'w-5 h-5')}</span><span>${g.name}</span></button>${caretBtn(`data-grpcaret="${g.id}"`, g.list)}</div>`;
}
function buildToolbar() {
  // „Ikona” jest w lewym panelu, więc na pasku byłaby powtórzeniem (skrót E zostaje)
  const items = [['select', 'cursor', 'Wybierz', 'V'], ...Object.entries(TOOLS).filter(([id]) => id !== 'ellipse' && id !== 'rect' && id !== 'iconEl' && !groupOf(id)).map(([id, t]) => [id, t.icon, t.name, t.key.toUpperCase()])];
  $('#toolbar').innerHTML =
    `<div class="tsplit"><button class="tool" data-act="insertimg" title="Wstaw zdjęcie lub zrzut ekranu (albo wklej Ctrl+V / przeciągnij plik na płótno)">${ic('camera', 'w-5 h-5')}<span>Zdjęcie</span></button>${caretBtn('data-imgcaret', 'Zdjęcie i zrzut ekranu')}</div><div class="sep mx-1.5 !h-9"></div>` +
    items.map(([id, icon, name, key]) => (id === 'shapes' || id === 'annText' ? '<div class="tsplit">' : '') + `<button class="tool" data-act="tool:${id}" title="${name} (${key})">${id === 'shapes' ? shapeIconSvg() : ic(icon, 'w-5 h-5')}<span>${name}</span></button>` + (id === 'shapes' ? caretBtn('data-shcaret', 'Lista kształtów') + '</div>' : id === 'annText' ? caretBtn('data-txtcaret', 'Tekst: wstaw, znajdź i zamień') + '</div>' : '') + TOOL_GROUPS.filter(g => g.after === id).map(groupBtn).join('')).join('') +
    groupBtn(TOOL_GROUPS.find(g => g.id === 'region')) +
    `<div class="flex-1"></div>` +
    `<div class="flex shrink-0 items-center gap-2 pl-3">
      <label class="flex items-center gap-1.5 text-[11px] text-ink-400" title="Kolor rysowania (zmienia też zaznaczoną adnotację)"><input id="tb-color" data-qs type="color" class="clr-r h-7 w-7 cursor-pointer"></label>
      <label class="flex items-center gap-1.5 text-[11px] text-ink-400" title="Grubość linii"><select id="tb-width" title="Grubość linii" data-qsw class="field !h-7 !w-[72px]">${[1, 2, 3, 4, 6, 8, 12, 16, 24].map(n => `<option value="${n}">${n} px</option>`).join('')}</select></label>
      <div class="sep"></div>
      <button class="btn btn-sq" id="tb-pin" data-act="pin" title="Pozostaw narzędzie aktywne po narysowaniu">${ic('pin')}</button>
    </div>`;
}
function syncToolbar() {
  syncShapeIcon();
  if (!$('#tb-color')) return;
  $$('#toolbar [data-act^="tool:"]').forEach(b => b.classList.toggle('on', b.dataset.act === 'tool:' + ui.tool));
  TOOL_GROUPS.forEach(g => {
    const active = g.tools.includes(ui.tool); if (active) groupLast[g.id] = ui.tool;
    const b = $(`#toolbar [data-grp="${g.id}"]`); if (!b) return;
    b.classList.toggle('on', active);
    const t = groupCur(g), icon = b.querySelector('[data-grpicon]');   // podmiana samej ikony – przycisk (fokus, najechanie) zostaje
    if (icon.dataset.cur !== groupCurId(g)) { icon.dataset.cur = groupCurId(g); icon.innerHTML = ic(t.icon, 'w-5 h-5'); b.title = groupTitle(t); }
  });
  $$('#toolbar .tsplit').forEach(s => s.classList.toggle('on', !!s.querySelector('.tool.on')));   // podświetlenie całego przycisku dzielonego (bez :has())
  $('#tb-pin').classList.toggle('btn-on', ui.sticky);
  const s = selected(), a = s.length && s.every(x => ANN.includes(x.type) && x.type !== 'blur') ? s[0] : null;
  const tc = $('#tb-color'), tg = a ? (sgMain(a) ? (a.sgOn ? gradStr(gradOf(a)) : '') : isGradient(mainColor(a)) ? safeColor(mainColor(a)) : '') : ui.draw.grad ? gradStr(ui.draw.grad) : '';
  tc.value = toHex(a ? mainColor(a) : ui.draw.color); tc.style.background = tg; tc.classList.toggle('clr-g', !!tg);
  const wd = a && a.strokeWidth !== undefined ? +a.strokeWidth : ui.draw.width, sel = $('#tb-width');
  if (![...sel.options].some(o => +o.value === wd)) sel.add(new Option(wd + ' px', wd));
  sel.value = wd;
}
function setTool(id) {
  if (ui.poly && id !== ui.poly.tool) polyFinish();
  if (id === 'pick' && ui.tool !== 'pick') ui.prevTool = ui.tool;
  closePops();
  ui.tool = id; if (id !== 'select') selIds = []; if (!REGION_TOOLS.includes(id)) ui.region = null; refresh();
  if (id === 'pick') pickScreenColor();
}
/* listy rozwijane przycisków dzielonych: kształty i grupy narzędzi (menu z obsługą klawiatury) */
const POP_ROW = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800 focus:bg-ink-800 focus:outline-none aria-[current=true]:text-blue-400';
const makePop = (id, cls) => { const p = document.createElement('div'); p.id = id; p.setAttribute('role', 'menu'); p.className = 'fixed z-[150] hidden rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl ' + cls; document.body.appendChild(p); return p; };
const shapePop = makePop('shape-pop', 'max-h-[72vh] w-56 overflow-y-auto');
shapePop.innerHTML = SHAPE_LIST.map(([id, n]) => `<button type="button" role="menuitem" class="${POP_ROW}" data-shape="${id}"><svg viewBox="-6 -6 112 112" class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round">${shapePreview(id)}</svg><span class="flex-1">${n}</span><span class="text-[10px] text-ink-500">${SHAPE_KEYS[id] ? 'K · ' + SHAPE_KEYS[id] : ''}</span></button>`).join('');
const grpPop = makePop('grp-pop', 'w-44');
let popCaret = null;   // strzałka, która otworzyła listę
function closePops(focusBack) {
  const c = popCaret; popCaret = null;
  shapePop.classList.add('hidden'); grpPop.classList.add('hidden');
  if (c) { c.setAttribute('aria-expanded', 'false'); if (focusBack && c.isConnected) c.focus(); }
}
function openPop(pop, caret, kb) {
  if (popCaret === caret) { closePops(kb); return; }   // ta sama strzałka drugi raz = zamknij
  closePops(); popCaret = caret; caret.setAttribute('aria-expanded', 'true');
  pop.querySelectorAll('[role=menuitem]').forEach(b => b.setAttribute('aria-current', b.dataset.shape ? b.dataset.shape === ui.shapeKind : b.dataset.gtool === ui.tool));
  pop.classList.remove('hidden');
  const r = (caret.closest('.tsplit') || caret).getBoundingClientRect();
  pop.style.left = Math.max(4, Math.min(r.left, innerWidth - pop.offsetWidth - 4)) + 'px'; pop.style.top = r.bottom + 6 + 'px';
  if (kb) (pop.querySelector('[aria-current="true"]') || pop.querySelector('[role=menuitem]:not(:disabled)')).focus();   // z klawiatury: fokus na liście
}
const popTools = ids => ids.map(id => { const t = toolDef(id), tip = TOOL_HINT[id] || (t.tip ? groupTitle(t) : ''); return `<button type="button" role="menuitem" class="${POP_ROW}" data-gtool="${id}"${tip ? ` title="${tip}"` : ''}>${ic(t.icon, 'w-4 h-4')}<span class="flex-1">${t.name}</span><span class="text-[10px] text-ink-500">${t.key.toUpperCase()}</span></button>`; }).join('');
const grpPopFill = g => { grpPop.innerHTML = popTools(g.tools); };
const popRow = (act, icon, name, hint, extra = '') => `<button type="button" role="menuitem" class="${POP_ROW} disabled:opacity-40 disabled:hover:bg-transparent" data-act="${act}"${extra}>${ic(icon, 'w-4 h-4')}<span class="flex-1">${name}</span><span class="text-[10px] text-ink-500">${hint}</span></button>`;
const POP_SEP = '<div class="my-1 h-px bg-ink-700"></div>';
/* lista przycisku „Tekst”: samo narzędzie oraz szukanie w tekstach całego panelu */
function txtPopFill() { grpPop.innerHTML = popTools(['annText']) + POP_SEP + popRow('find', 'search', 'Znajdź i zamień…', 'Ctrl+F'); }
/* lista przycisku „Zdjęcie”: plik, zrzut ekranu (od razu / za 3 s), schowek, kopia panelu jako obrazu (pozycje to zwykłe akcje data-act) */
function imgPopFill() {
  const no = shotSupported() ? '' : ' disabled title="Ta przeglądarka nie obsługuje zrzutów ekranu – zrób zrzut systemowy (Win+Shift+S) i wklej go Ctrl+V"';
  const row = popRow;
  grpPop.innerHTML = row('insertimg', 'upload', 'Z pliku…', '') +
    row('shot:0', 'screen', 'Zrzut ekranu…', '', no || ' title="Wybierz ekran, okno lub kartę, potem zaznacz fragment"') +
    row('shot:3', 'timer', 'Zrzut za 3 s', '', no || ' title="Masz 3 sekundy, by otworzyć menu lub przełączyć okno"') +
    row('cbpaste', 'paste', 'Wklej ze schowka', 'Ctrl+V', ' title="Np. zrzut zrobiony skrótem Win+Shift+S"') +
    POP_SEP +
    row('panelcopy', 'copy', 'Kopiuj panel jako obraz', '', ' title="Cały panel jako obraz PNG do schowka – wklej go w mailu, komunikatorze lub dokumencie"');
}
document.addEventListener('click', e => {
  const kb = e.detail === 0;   // Enter / spacja na przycisku
  const icr = e.target.closest('[data-imgcaret], [data-txtcaret]');
  if (icr) { if (popCaret !== icr) (icr.dataset.txtcaret === undefined ? imgPopFill : txtPopFill)(); grpPop.classList.replace('w-44', 'w-60'); openPop(grpPop, icr, kb); return; }
  if (e.target.closest('#grp-pop [data-act]')) { closePops(); return; }   // pozycja listy „Zdjęcie” lub „Tekst” – akcję wykonuje actions.js
  const gc = e.target.closest('[data-grpcaret]');
  if (gc) { grpPop.classList.replace('w-60', 'w-44'); if (popCaret !== gc) grpPopFill(TOOL_GROUPS.find(x => x.id === gc.dataset.grpcaret)); openPop(grpPop, gc, kb); return; }
  const sc = e.target.closest('[data-shcaret]');
  if (sc) { openPop(shapePop, sc, kb); return; }
  const gb = e.target.closest('[data-grp]');
  if (gb) { setTool(groupCurId(TOOL_GROUPS.find(x => x.id === gb.dataset.grp))); return; }   // ikona: ostatnio użyte narzędzie grupy
  const gt = e.target.closest('[data-gtool]');
  if (gt) { const c = popCaret; setTool(gt.dataset.gtool); if (kb && c) c.focus(); return; }
  const s = e.target.closest('[data-shape]');
  if (s) { const c = popCaret; ui.shapeKind = s.dataset.shape; setTool('shapes'); toast('Kształt: ' + SHAPE_NAME[ui.shapeKind]); if (kb && c) c.focus(); }
});
/* kliknięcie gdziekolwiek poza listą i jej strzałką (także w menu, które zatrzymują zdarzenie) zamyka listę */
document.addEventListener('pointerdown', e => {
  if (popCaret && e.target.closest && !e.target.closest('#shape-pop, #grp-pop, .tcaret')) closePops();
}, true);
/* klawiatura: Esc zamyka listę (i nie przełącza narzędzia), strzałki / Home / End poruszają się po liście, Tab ją zamyka */
document.addEventListener('keydown', e => {
  if (!popCaret) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePops(true); return; }
  const pop = shapePop.classList.contains('hidden') ? grpPop : shapePop;
  if (!pop.contains(document.activeElement)) return;
  if (e.key === 'Tab') { e.preventDefault(); closePops(true); return; }
  const items = [...pop.querySelectorAll('[role=menuitem]:not(:disabled)')], i = items.indexOf(document.activeElement);
  const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
  if (to === undefined) return;
  e.preventDefault(); e.stopPropagation(); items[(to + items.length) % items.length].focus();
}, true);

/* Tryb kompaktowy paska narzędzi: same ikony (podpowiedzi zostają w title), napisy włącza przycisk „Aa” */
function setToolbarCompact(on) {
  $('#toolbar').classList.toggle('compact', on); $('#toolbar').style.height = on ? '2.5rem' : '';   // wysokość inline – klasa h-14 z Tailwinda ma wyższy priorytet niż reguła w CSS
  const b = $('#tb-labels'); if (b) { b.setAttribute('aria-pressed', String(!on)); b.classList.toggle('btn-on', !on); }
  try { localStorage.setItem('panelbuilder_tblabels', on ? '0' : '1'); } catch {}
}
function toolbarCompactInit() {
  let on = false; try { on = localStorage.getItem('panelbuilder_tblabels') === '0'; } catch {}
  $('#toolbar').classList.toggle('compact', on); $('#toolbar').style.height = on ? '2.5rem' : '';   // wysokość inline – klasa h-14 z Tailwinda ma wyższy priorytet niż reguła w CSS
  const b = $('#tb-labels'); if (b) { b.setAttribute('aria-pressed', String(!on)); b.classList.toggle('btn-on', !on); }
}
