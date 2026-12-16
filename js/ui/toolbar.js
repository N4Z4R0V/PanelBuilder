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
/* grupy narzędzi: jeden przycisk; klik = ostatnio użyte narzędzie z grupy, mała strzałka = lista */
const TOOL_GROUPS = [
  { id:'lines', name:'Linia', tools:['line', 'arrow', 'elbow', 'scurve', 'curve', 'poly', 'pen'], after:'select' },
  { id:'dims', name:'Wymiary', tools:['dim', 'dimang', 'dimrad'], after:'shapes' },
  { id:'anns', name:'Adnotacje', tools:['highlight', 'callout', 'step', 'blur'], after:'annText' }
];
const groupLast = {};
const TOOL_HINT = { dim:'Kliknij dwa punkty (przyciągają się do figur), przeciągnij, by odsunąć linię wymiarową. Alt wyłącza przyciąganie.', dimang:'Kliknij wierzchołek, koniec ramienia i trzeci punkt – kąt liczy się sam.', dimrad:'Kliknij środek koła i punkt na okręgu; w panelu przełączysz R / ⌀.' };
const groupOf = id => TOOL_GROUPS.find(g => g.tools.includes(id));
function groupBtn(g) {
  const cur = groupLast[g.id] || g.tools[0], t = TOOLS[cur];
  return `<div class="tsplit"><button class="tool" data-grp="${g.id}" title="${g.name}">${ic(t.icon, 'w-5 h-5')}<span>${g.name}</span></button><button class="tcaret" data-grpcaret="${g.id}" title="Pokaż listę narzędzi">▾</button></div>`;
}
function buildToolbar() {
  const items = [['select', 'cursor', 'Wybierz', 'V'], ...Object.entries(TOOLS).filter(([id]) => id !== 'ellipse' && id !== 'rect' && !groupOf(id)).map(([id, t]) => [id, t.icon, t.name, t.key.toUpperCase()])];
  $('#toolbar').innerHTML =
    `<button class="tool" data-act="insertimg" title="Wstaw zdjęcie lub zrzut ekranu (albo wklej Ctrl+V / przeciągnij plik na płótno)">${ic('camera', 'w-5 h-5')}<span>Zdjęcie</span></button><div class="sep mx-1.5 !h-9"></div>` +
    items.map(([id, icon, name, key]) => (id === 'shapes' ? '<div class="tsplit">' : '') + `<button class="tool" data-act="tool:${id}" title="${name} (${key})">${id === 'shapes' ? shapeIconSvg() : ic(icon, 'w-5 h-5')}<span>${name}</span></button>` + (id === 'shapes' ? '<button class="tcaret" data-shcaret title="Pokaż listę kształtów">▾</button></div>' : '') + TOOL_GROUPS.filter(g => g.after === id).map(groupBtn).join('')).join('') +
    `<div class="sep mx-1.5 !h-9"></div>` +
    [['rsel', 'Zaznacz', 'M', 'Zaznaczenie prostokątne – zaznacz obszar, aby skopiować lub wyciąć fragment zdjęcia'], ['lasso', 'Lasso', 'S', 'Lasso – zaznacz dowolny kształt, aby skopiować lub wyciąć fragment zdjęcia']]
      .map(([id, name, key, tip]) => `<button class="tool" data-act="tool:${id}" title="${tip} (${key})">${ic(id, 'w-5 h-5')}<span>${name}</span></button>`).join('') +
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
    if (g.tools.includes(ui.tool)) groupLast[g.id] = ui.tool;
    const b = $(`#toolbar [data-grp="${g.id}"]`); if (!b) return;
    b.classList.toggle('on', g.tools.includes(ui.tool));
    const cur = groupLast[g.id] || g.tools[0], t = TOOLS[cur];
    if (b.dataset.cur !== cur) { b.dataset.cur = cur; b.closest('.tsplit').outerHTML = groupBtn(g); const nb = $(`#toolbar [data-grp="${g.id}"]`); nb.dataset.cur = cur; nb.classList.toggle('on', g.tools.includes(ui.tool)); }
  });
  $('#tb-pin').classList.toggle('btn-on', ui.sticky);
  const s = selected(), a = s.length && s.every(x => ANN.includes(x.type) && x.type !== 'blur') ? s[0] : null;
  $('#tb-color').value = toHex(a ? mainColor(a) : ui.draw.color);
  const wd = a && a.strokeWidth !== undefined ? +a.strokeWidth : ui.draw.width, sel = $('#tb-width');
  if (![...sel.options].some(o => +o.value === wd)) sel.add(new Option(wd + ' px', wd));
  sel.value = wd;
}
function setTool(id) {
  if (ui.poly && id !== 'poly') polyFinish();
  if (id === 'pick' && ui.tool !== 'pick') ui.prevTool = ui.tool;
  ui.tool = id; if (id !== 'select') selIds = []; if (!REGION_TOOLS.includes(id)) ui.region = null; refresh();
  if (id === 'pick') pickScreenColor();
}
/* lista kształtów (rozwijana pod przyciskiem „Kształty”) */
const shapePop = document.createElement('div');
shapePop.id = 'shape-pop';
shapePop.className = 'fixed z-[150] hidden max-h-[72vh] w-56 overflow-y-auto rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
{
  const row = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800';
  shapePop.innerHTML =
    SHAPE_LIST.map(([id, n]) => `<button class="${row}" data-shape="${id}"><svg viewBox="-6 -6 112 112" class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round">${shapePreview(id)}</svg><span class="flex-1">${n}</span><span class="text-[10px] text-ink-500">${SHAPE_KEYS[id] ? 'K · ' + SHAPE_KEYS[id] : ''}</span></button>`).join('');
}
document.body.appendChild(shapePop);
function toggleShapePop(btn) {
  if (!shapePop.classList.contains('hidden')) { shapePop.classList.add('hidden'); return; }
  grpPop.classList.add('hidden'); const r = btn.getBoundingClientRect(); shapePop.classList.remove('hidden');
  shapePop.style.left = Math.max(4, Math.min(r.left, innerWidth - shapePop.offsetWidth - 4)) + 'px'; shapePop.style.top = r.bottom + 6 + 'px';
}
/* lista narzędzi grupy */
const grpPop = document.createElement('div');
grpPop.id = 'grp-pop'; grpPop.className = 'fixed z-[150] hidden w-44 rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
document.body.appendChild(grpPop);
function toggleGrpPop(btn, g) {
  if (!grpPop.classList.contains('hidden') && grpPop.dataset.g === g.id) { grpPop.classList.add('hidden'); return; }
  grpPop.dataset.g = g.id;
  grpPop.innerHTML = g.tools.map(id => { const t = TOOLS[id]; return `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-gtool="${id}"${TOOL_HINT[id] ? ` title="${TOOL_HINT[id]}"` : ''}>${ic(t.icon, 'w-4 h-4')}<span class="flex-1">${t.name}</span><span class="text-[10px] text-ink-500">${t.key.toUpperCase()}</span></button>`; }).join('');
  shapePop.classList.add('hidden'); const r = btn.getBoundingClientRect(); grpPop.classList.remove('hidden');
  grpPop.style.left = Math.max(4, Math.min(r.left, innerWidth - 180)) + 'px'; grpPop.style.top = r.bottom + 6 + 'px';
}
document.addEventListener('click', e => {
  const gc = e.target.closest('[data-grpcaret]');
  if (gc) { toggleGrpPop(gc.closest('.tsplit'), TOOL_GROUPS.find(x => x.id === gc.dataset.grpcaret)); return; }   // strzałka: lista narzędzi grupy
  if (e.target.closest('[data-shcaret]')) { toggleShapePop(e.target.closest('.tsplit')); return; }   // strzałka: lista kształtów
  const gb = e.target.closest('[data-grp]');
  if (gb) {   // ikona: włącza ostatnio użyte narzędzie grupy
    const g = TOOL_GROUPS.find(x => x.id === gb.dataset.grp);
    grpPop.classList.add('hidden'); shapePop.classList.add('hidden');
    setTool(groupLast[g.id] || g.tools[0]); return;
  }
  const gt = e.target.closest('[data-gtool]');
  if (gt) { grpPop.classList.add('hidden'); setTool(gt.dataset.gtool); return; }
  if (!e.target.closest('#grp-pop')) grpPop.classList.add('hidden');
  const s = e.target.closest('[data-shape]');
  const sl = e.target.closest('[data-shtool]'); if (sl) { shapePop.classList.add('hidden'); setTool(sl.dataset.shtool); return; }
  if (s) { ui.shapeKind = s.dataset.shape; shapePop.classList.add('hidden'); setTool('shapes'); toast('Kształt: ' + SHAPE_NAME[ui.shapeKind]); return; }
  if (!e.target.closest('#shape-pop, [data-shcaret]')) shapePop.classList.add('hidden');
});
/* kliknięcie gdziekolwiek poza listą (także w menu „Zapisz”/„Wczytaj”, które zatrzymują zdarzenie) zamyka listy kształtów i grup */
document.addEventListener('pointerdown', e => {
  if (!e.target.closest) return;
  if (!e.target.closest('#shape-pop, [data-shcaret]')) shapePop.classList.add('hidden');
  if (!e.target.closest('#grp-pop, [data-grpcaret]')) grpPop.classList.add('hidden');
}, true);
