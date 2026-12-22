'use strict';
/* =====================================================================
   WARSTWY (jak w Photoshopie): lista, widoczność, blokada, zmiana nazwy, przeciąganie między warstwami
   ===================================================================== */
const layerName = e => (e.label && e.type !== 'select' ? e.label : '') || TYPES[e.type].name;
function renderLayers() {
  ensureLayers();
  $('#layers-count').textContent = panel.layers.length;
  const list = $('#layers-list'), act = ui.activeLayer;
  const eidx = {}; panel.layers.forEach(L => { const a = elements.filter(x => x.layer === L.id); a.forEach((x, k) => { eidx[x.id] = [k, a.length]; }); });
  const row = e => `
    <div class="layer ${selIds.includes(e.id) ? 'is-sel' : ''} ${isHid(e) ? 'opacity-50' : ''}" draggable="true" data-id="${e.id}"${e.groupId ? ` title="Grupa ${esc(e.groupId)}"` : ''} style="margin-left:${e.groupId ? 22 : 14}px;${e.groupId ? `border-left:3px solid hsl(${[...e.groupId].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)} 70% 55%)` : ''}">
      <span class="text-ink-400">${ic(e.type, 'w-4 h-4')}</span>
      <div class="min-w-0 flex-1"><div class="flex items-center gap-1 text-ink-100"><span class="truncate">${esc(layerName(e))}</span>${e.shared ? `<span class="shrink-0 text-brand" title="Wspólny na wszystkich kartach">${ic('link', 'w-3 h-3')}</span>` : ''}</div><div class="truncate font-mono text-[10px] text-ink-500">${esc(e.aiId)}</div></div>
      <span class="flex shrink-0"><button class="ib ib-sm !w-5" data-act="elmv:up:${e.id}" title="Wyżej (na wierzch warstwy)" ${eidx[e.id] && eidx[e.id][0] >= eidx[e.id][1] - 1 ? 'disabled' : ''}>${ic('chevron', 'w-3.5 h-3.5 rotate-180')}</button><button class="ib ib-sm !w-5" data-act="elmv:down:${e.id}" title="Niżej" ${eidx[e.id] && eidx[e.id][0] === 0 ? 'disabled' : ''}>${ic('chevron', 'w-3.5 h-3.5')}</button></span>
      <button class="ib ib-sm ${e.hidden ? 'on' : ''}" data-act="vis:${e.id}" title="${e.hidden ? 'Pokaż element' : 'Ukryj element'}">${ic(e.hidden ? 'eyeoff' : 'eye', 'w-3.5 h-3.5')}</button>
      <button class="ib ib-sm ${e.locked ? 'on' : ''}" data-act="lockid:${e.id}" title="${e.locked ? 'Odblokuj element' : 'Zablokuj element'}">${ic(e.locked ? 'lock' : 'unlock', 'w-3.5 h-3.5')}</button>
    </div>`;
  const bar = `<div class="flex gap-1.5 pb-1"><button class="btn btn-sm flex-1" data-act="ly:add" title="Nowa warstwa nad aktywną">${ic('plus', 'w-3.5 h-3.5')} Warstwa</button><button class="btn btn-sm" data-act="ly:merge" title="Scal aktywną warstwę z niższą">Scal w dół</button><button class="btn btn-sm btn-danger" data-act="ly:del" title="Usuń aktywną warstwę (jej elementy przechodzą do sąsiedniej)">${ic('trash', 'w-3.5 h-3.5')}</button></div>` +
    (visStartHid().length ? `<button class="btn btn-sm mb-1 w-full justify-center ${ui.hideOff ? 'btn-on' : ''}" data-act="visedit" aria-pressed="${!!ui.hideOff}" title="Dotyczy tylko edytora: okna i pola ukryte na starcie nie zasłaniają reszty panelu">${ic(ui.hideOff ? 'eyeoff' : 'eye', 'w-3.5 h-3.5')} ${ui.hideOff ? 'Ukryte na starcie: schowane' : 'Ukryte na starcie: widać'}</button>` : '');
  list.innerHTML = bar + panel.layers.map((L, li) => {
    const all = elements.filter(e => e.layer === L.id).reverse(), q = (ui.layerQ || '').trim().toLowerCase();
    const els = q ? all.filter(e => (layerName(e) + ' ' + (PB.i18n.t ? PB.i18n.t(TYPES[e.type].name) : '') + ' ' + e.type + ' ' + (e.aiId || '')).toLowerCase().includes(q)) : all;   // wyszukiwanie po nazwie, typie (też po angielsku) i ID
    return `<div class="lyr flex items-center gap-1 rounded-md border ${L.id === act ? 'border-brand/70 bg-brand/15' : 'border-ink-700 bg-ink-800'} px-1.5 py-1.5 ${L.visible === false ? 'opacity-60' : ''}" draggable="true" data-lid="${L.id}" title="Kliknij, aby ustawić jako aktywną. Przeciągnij, aby zmienić kolejność. Dwuklik na nazwie = zmiana nazwy">
      <button class="ib ib-sm" data-act="ly:fold:${L.id}" title="Zwiń / rozwiń">${ic('chevron', 'w-3.5 h-3.5')}</button>
      <button class="ib ib-sm ${L.visible === false ? 'on' : ''}" data-act="ly:vis:${L.id}" title="${L.visible === false ? 'Włącz warstwę' : 'Wyłącz warstwę'}">${ic(L.visible === false ? 'eyeoff' : 'eye', 'w-3.5 h-3.5')}</button>
      <button class="ib ib-sm ${L.locked ? 'on' : ''}" data-act="ly:lock:${L.id}" title="${L.locked ? 'Odblokuj warstwę' : 'Zablokuj warstwę'}">${ic(L.locked ? 'lock' : 'unlock', 'w-3.5 h-3.5')}</button>
      <span class="flex shrink-0"><button class="ib ib-sm !w-5" data-act="ly:up:${L.id}" title="Warstwa wyżej" ${li === 0 ? 'disabled' : ''}>${ic('chevron', 'w-3.5 h-3.5 rotate-180')}</button><button class="ib ib-sm !w-5" data-act="ly:down:${L.id}" title="Warstwa niżej" ${li === panel.layers.length - 1 ? 'disabled' : ''}>${ic('chevron', 'w-3.5 h-3.5')}</button></span>
      <span class="ly-name min-w-0 flex-1 truncate px-1 text-[12px] font-semibold text-ink-100">${esc(L.name)}</span>
      <span class="rounded bg-ink-700 px-1 text-[10px] text-ink-300">${els.length}</span>
    </div>` + (L.collapsed ? '' : layerRows(els, row) || (q ? '' : '<div class="py-1 pl-6 text-[10px] text-ink-500">pusta – przeciągnij tu elementy</div>'));
  }).join('');
}
// wiersze elementów warstwy; elementy jednej grupy dostają nagłówek z przyciskami „zaznacz grupę”, ukryj i zablokuj całą grupę
function layerRows(els, row) {
  const seen = new Set(); let out = '';
  els.forEach(e => {
    if (!e.groupId) { out += row(e); return; }
    if (seen.has(e.groupId)) return; seen.add(e.groupId);
    const m = els.filter(x => x.groupId === e.groupId), hid = m.every(x => x.hidden), lock = m.every(x => x.locked);
    out += `<div class="grp flex items-center gap-1 rounded-md bg-ink-850 px-1.5 py-1 text-[11px] text-ink-300" style="margin-left:14px" data-gid="${esc(e.groupId)}"><span class="min-w-0 flex-1 truncate">Grupa (${m.length})</span>` +
      `<button class="ib ib-sm" data-act="grpsel:${esc(e.groupId)}" title="Zaznacz całą grupę">${ic('copy', 'w-3.5 h-3.5')}</button>` +
      `<button class="ib ib-sm ${hid ? 'on' : ''}" data-act="grpvis:${esc(e.groupId)}" title="${hid ? 'Pokaż grupę' : 'Ukryj grupę'}">${ic(hid ? 'eyeoff' : 'eye', 'w-3.5 h-3.5')}</button>` +
      `<button class="ib ib-sm ${lock ? 'on' : ''}" data-act="grplock:${esc(e.groupId)}" title="${lock ? 'Odblokuj grupę' : 'Zablokuj grupę'}">${ic(lock ? 'lock' : 'unlock', 'w-3.5 h-3.5')}</button></div>` + m.map(row).join('');
  });
  return out;
}
// wyszukiwarka warstw
$('#layers-search').addEventListener('input', e => { ui.layerQ = e.target.value; renderLayers(); });
// operacje na warstwach
function layerOp(p, id) {
  const L = panel.layers, i = L.findIndex(l => l.id === (id || ui.activeLayer));
  if (p === 'add') { const n = { id:'ly' + (nextId++), name:'Warstwa ' + (L.length + 1), visible:true, locked:false }; L.splice(Math.max(0, i), 0, n); ui.activeLayer = n.id; }
  else if (p === 'up' || p === 'down') { const j = p === 'up' ? i - 1 : i + 1; if (i < 0 || j < 0 || j >= L.length) return false; [L[i], L[j]] = [L[j], L[i]]; }
  else if (p === 'vis') L[i].visible = L[i].visible === false;
  else if (p === 'lock') L[i].locked = !L[i].locked;
  else if (p === 'fold') L[i].collapsed = !L[i].collapsed;
  else if (p === 'del' || p === 'merge') {
    if (L.length < 2) { toast('Musi zostać co najmniej jedna warstwa'); return false; }
    const j = p === 'merge' ? i + 1 : (i + 1 < L.length ? i + 1 : i - 1);
    if (j >= L.length) { toast('To najniższa warstwa – nie ma z czym scalić'); return false; }
    elements.forEach(e => { if (e.layer === L[i].id) e.layer = L[j].id; });
    ui.activeLayer = L[j].id; L.splice(i, 1);
  }
  return true;
}
// kolejność elementu w obrębie jego warstwy (up = bliżej wierzchu)
function moveElOrder(dir, id) {
  const el = byId(id); if (!el) return false;
  const same = elements.filter(x => x.layer === el.layer), k = same.indexOf(el), o = same[dir === 'up' ? k + 1 : k - 1];
  if (!o) return false;
  const a = elements.indexOf(el), b = elements.indexOf(o); elements[a] = o; elements[b] = el; return true;
}
function renameLayer(id, node) {
  const L = layerById(id); if (!L) return;
  const inp = document.createElement('input'); inp.className = 'field !h-6 min-w-0 flex-1 !px-1 !text-[12px]'; inp.value = L.name;
  node.replaceWith(inp); inp.focus(); inp.select(); let done = false;
  const fin = ok => { if (done) return; done = true; if (ok && inp.value.trim()) { L.name = inp.value.trim().slice(0, 40); commit(); } renderLayers(); renderInspector(); };
  inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); });
  inp.addEventListener('blur', () => fin(true));
}
const layersList = $('#layers-list');
layersList.addEventListener('click', e => {
  if (e.target.closest('[data-act]') || e.target.closest('input')) return;
  const h = e.target.closest('.lyr');
  if (h) { if (ui.activeLayer !== h.dataset.lid) { ui.activeLayer = h.dataset.lid; renderLayers(); } return; }   // bez przerysowania przy aktywnej – inaczej dwuklik gubi cel
  const n = e.target.closest('.layer'); if (!n) return;
  const id = n.dataset.id, el = byId(id); if (el) ui.activeLayer = el.layer;
  if (e.shiftKey || e.ctrlKey || e.metaKey) setSel(selIds.includes(id) ? selIds.filter(i => i !== id) : [...selIds, id]); else setSel([id]);
});
layersList.addEventListener('dblclick', e => {
  const h = e.target.closest('.lyr'); if (!h || e.target.closest('[data-act]')) return;
  const nm = h.querySelector('.ly-name'); if (nm) renameLayer(h.dataset.lid, nm);
});
// przeciąganie: element → inny element / nagłówek warstwy (przenosi między warstwami); nagłówek warstwy → zmiana kolejności warstw
let layerDrag = null;
const clearDrop = () => $$('.layer, .lyr', layersList).forEach(l => l.classList.remove('drop-above', 'drop-below', 'drop-into'));
layersList.addEventListener('dragstart', e => {
  const h = e.target.closest('.lyr'), n = e.target.closest('.layer');
  if (h) layerDrag = { kind:'ly', id:h.dataset.lid }; else if (n) layerDrag = { kind:'el', id:n.dataset.id }; else return;
  e.dataTransfer.setData('application/x-pb-layer', layerDrag.id); e.dataTransfer.effectAllowed = 'move';
});
layersList.addEventListener('dragend', () => { layerDrag = null; clearDrop(); });
layersList.addEventListener('dragover', e => {
  if (!layerDrag) return;
  const n = e.target.closest('.layer'), h = e.target.closest('.lyr'), t = layerDrag.kind === 'el' ? (n || h) : h;
  if (!t) return; e.preventDefault(); clearDrop();
  const upper = e.clientY - t.getBoundingClientRect().top < t.offsetHeight / 2;
  if (layerDrag.kind === 'el' && h) t.classList.add('drop-into'); else t.classList.add(upper ? 'drop-above' : 'drop-below');
});
layersList.addEventListener('drop', e => {
  if (!layerDrag) return;
  const n = e.target.closest('.layer'), h = e.target.closest('.lyr'), d = layerDrag; layerDrag = null; clearDrop();
  if (d.kind === 'ly') {
    if (!h || h.dataset.lid === d.id) return; e.preventDefault();
    const L = panel.layers, from = L.findIndex(l => l.id === d.id), mv = L.splice(from, 1)[0];
    const ti = L.findIndex(l => l.id === h.dataset.lid), upper = e.clientY - h.getBoundingClientRect().top < h.offsetHeight / 2;
    L.splice(upper ? ti : ti + 1, 0, mv); commit(); refresh(); return;
  }
  const target = n || h; if (!target) return; e.preventDefault();
  const moving = selIds.includes(d.id) ? selected() : [byId(d.id)].filter(Boolean);
  if (!moving.length) return;
  if (h) {   // na nagłówek warstwy: do tej warstwy, na wierzch
    elements = elements.filter(x => !moving.includes(x)); moving.forEach(x => { x.layer = h.dataset.lid; }); elements.push(...moving); ui.activeLayer = h.dataset.lid;
  } else {
    const dst = byId(n.dataset.id); if (!dst || moving.includes(dst)) return;
    const upper = e.clientY - n.getBoundingClientRect().top < n.offsetHeight / 2;
    elements = elements.filter(x => !moving.includes(x)); moving.forEach(x => { x.layer = dst.layer; });
    const ti = elements.findIndex(x => x.id === dst.id); elements.splice(upper ? ti + 1 : ti, 0, ...moving); ui.activeLayer = dst.layer;
  }
  commit(); refresh(); toast('Przeniesiono do warstwy „' + layerById(moving[0].layer).name + '”');
});
