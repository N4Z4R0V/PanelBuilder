'use strict';
/* PanelBuilder – menu kontekstowe (prawy przycisk myszy) zamiast menu przeglądarki */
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
