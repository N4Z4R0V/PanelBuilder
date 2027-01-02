'use strict';
/* PanelBuilder – menu kontekstowe (prawy przycisk myszy) zamiast menu przeglądarki */
const ctxMenu = document.createElement('div');
ctxMenu.id = 'ctx-menu'; ctxMenu.className = 'fixed z-[200] hidden min-w-[210px] rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
document.body.appendChild(ctxMenu);
const closeCtx = () => ctxMenu.classList.add('hidden');
let ctxTab = null;   // karta, której dotyczy otwarte menu
function openCtx(x, y, items) {
  const row = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800';
  ctxMenu.innerHTML = items.map(i => i === '-' ? '<div class="my-1 border-t border-ink-700"></div>'
    : `<button class="${row}${i.danger ? ' !text-red-400' : ''}" ${i.act ? `data-act="${i.act}"` : `data-ctx="${i.ctx}"`}>${i.icon ? ic(i.icon, 'w-4 h-4') : '<span class="w-4"></span>'}<span class="flex-1">${i.t}</span>${i.k ? `<span class="text-[10px] text-ink-500">${i.k}</span>` : ''}</button>`).join('');
  ctxMenu.classList.remove('hidden');
  ctxMenu.style.left = Math.max(4, Math.min(x, innerWidth - ctxMenu.offsetWidth - 4)) + 'px';
  ctxMenu.style.top = Math.max(4, Math.min(y, innerHeight - ctxMenu.offsetHeight - 4)) + 'px';
}
function showCtx(t, cx, cy) {
  if (ui.live || !t.closest) return false;
  if (t.closest('input, textarea, select, [contenteditable="true"], #ctx-menu')) return t.closest('#ctx-menu') ? true : false;
  const card = t.closest('[data-tab]');
  if (card) {
    const i = tabs.findIndex(x => x.id === card.dataset.tab); if (i < 0) return false;
    ctxTab = tabs[i].id;
    openCtx(cx, cy, [
      { t:'Duplikuj kartę', icon:'copy', ctx:'tabdup' }, { t:'Zmień nazwę', icon:'pencil', ctx:'tabren' },
      ...(i > 0 ? [{ t:'Przesuń kartę w lewo', ctx:'tableft' }] : []), ...(i < tabs.length - 1 ? [{ t:'Przesuń kartę w prawo', ctx:'tabright' }] : []), '-',
      ...(closedTabs.length ? [{ t:'Przywróć zamkniętą kartę', icon:'undo', ctx:'tabback' }] : []),
      { t:'Zamknij kartę', icon:'x', ctx:'tabclose', danger:true },
      ...(tabs.length > 1 ? [{ t:'Zamknij pozostałe', ctx:'tabsoff:others', danger:true }, ...(i < tabs.length - 1 ? [{ t:'Zamknij karty po prawej', ctx:'tabsoff:right', danger:true }] : []), { t:'Zamknij wszystkie', ctx:'tabsoff:all', danger:true }] : [])
    ]);
    return true;
  }
  if (!t.closest('#area, #board')) return false;
  if (ui.tool !== 'select') { closeCtx(); return true; }
  const n = t.closest('.el'), el = n && byId(n.dataset.id);
  if (el && !selIds.includes(el.id)) setSel(grp([el.id])); else if (!el) setSel([]);
  const els = selected();
  if (!els.length) {
    openCtx(cx, cy, [
      { t:'Wklej', k:'Ctrl+V', icon:'paste', act:'cbpaste' }, { t:'Wstaw zdjęcie…', icon:'camera', act:'insertimg' }, '-',
      { t:'Zaznacz wszystko', k:'Ctrl+A', ctx:'selall' }, { t:'Dopasuj do okna', icon:'fit', ctx:'fit' }, { t:'Znajdź i zamień…', k:'Ctrl+F', icon:'search', ctx:'find' }, '-',
      { t:ui.multi ? 'Zaznaczanie wielu: wyłącz' : 'Zaznaczanie wielu: włącz', ctx:'multi' }
    ]);
    return true;
  }
  const one = els.length === 1, locked = !!els[0].locked;   // tak samo wybiera działanie przycisk „Zablokuj”
  openCtx(cx, cy, [
    { t:'Duplikuj', k:'Ctrl+D', icon:'copy', act:'dup' }, { t:'Kopiuj', k:'Ctrl+C', ctx:'copy' }, { t:'Wklej', k:'Ctrl+V', act:'cbpaste' }, '-',
    { t:'Na wierzch', act:'z:front' }, { t:'Na spód', act:'z:back' }, '-',
    ...(els.length > 1 ? [{ t:'Grupuj', k:'Ctrl+G', act:'group' }] : []),
    ...(els.some(x => x.groupId) ? [{ t:'Rozgrupuj', k:'Ctrl+Shift+G', act:'ungroup' }] : []),
    { t:locked ? 'Odblokuj' : 'Zablokuj', act:'lock' },
    ...(tabs.length > 1 ? [{ t:els.every(x => x.shared) ? 'Rozdziel wspólny element' : 'Wspólny na wszystkich kartach', act:'shared' }] : []),
    { t:'Powiel w siatce…', act:'grid' }, { t:'Zapisz jako komponent…', act:'savecomp' },
    ...(one && linkable(els[0]) ? [{ t:'Potomek', k:'Tab', icon:'plus', act:'addchild' }] : []), '-',
    { t:ui.multi ? 'Zaznaczanie wielu: wyłącz' : 'Zaznaczanie wielu: włącz', ctx:'multi' }, '-',
    { t:'Usuń', k:'Delete', icon:'trash', act:'del', danger:true }
  ]);
  return true;
}
document.addEventListener('contextmenu', e => { if (showCtx(e.target, e.clientX, e.clientY)) e.preventDefault(); });

/* Dotyk: długie przytrzymanie palca otwiera menu kontekstowe (iOS nie wysyła zdarzenia contextmenu).
   Ruch palca, drugi palec lub puszczenie przerywają odliczanie; następne kliknięcie jest połykane,
   żeby puszczenie palca nie wybrało od razu pozycji menu. */
let lpTimer = 0, lpStart = null;
const lpCancel = () => { clearTimeout(lpTimer); lpTimer = 0; };
document.addEventListener('pointerdown', e => {
  lpCancel();
  if (e.pointerType !== 'touch' || !e.isPrimary || ui.live || e.target.closest('#ctx-menu')) return;
  lpStart = { x:e.clientX, y:e.clientY, t:e.target };
  lpTimer = setTimeout(() => {
    lpTimer = 0;
    if (!showCtx(lpStart.t, lpStart.x, lpStart.y)) return;
    if (drag) { drag = null; marquee.style.display = 'none'; clearGuides(); }
    const swallow = ev => { ev.stopPropagation(); ev.preventDefault(); };
    document.addEventListener('click', swallow, { capture:true, once:true });
    setTimeout(() => document.removeEventListener('click', swallow, true), 800);
  }, 550);
}, true);
document.addEventListener('pointermove', e => { if (lpTimer && Math.hypot(e.clientX - lpStart.x, e.clientY - lpStart.y) > 8) lpCancel(); }, true);
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, lpCancel, true));
document.addEventListener('click', e => {
  const c = e.target.closest('[data-ctx]');
  if (c) {
    const k = c.dataset.ctx;
    if (k === 'selall') setSel(elements.filter(x => !isHid(x)).map(x => x.id));
    else if (k === 'fit') fitZoom();
    else if (k === 'find') openFind();
    else if (k === 'copy') doCopy(false, false);
    else if (k === 'multi') setMulti(!ui.multi);
    else if (k === 'tabdup') dupTab(ctxTab);
    else if (k === 'tabren') { closeCtx(); renameTab(ctxTab); }
    else if (k === 'tableft') moveTabBy(ctxTab, -1);
    else if (k === 'tabright') moveTabBy(ctxTab, 1);
    else if (k === 'tabclose') { closeCtx(); closeTab(ctxTab); }
    else if (k === 'tabback') restoreTabs();
    else if (k.startsWith('tabsoff:')) { closeCtx(); closeTabs(ctxTab, k.slice(8)); }
  }
  if (e.target.closest('#ctx-menu')) closeCtx();
});
document.addEventListener('pointerdown', e => { if (!(e.target.closest && e.target.closest('#ctx-menu'))) closeCtx(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCtx(); });
window.addEventListener('blur', closeCtx);

/* Tryb „Zaznaczanie wielu”: dotknięcie lub kliknięcie dodaje elementy do zaznaczenia (bez Shift), ramka przeciągana palcem
   zaznacza zamiast przewijać. Pływająca etykieta przypomina, że tryb działa, i wyłącza go jednym kliknięciem. */
const multiBadge = document.createElement('button');
multiBadge.id = 'multi-badge'; multiBadge.type = 'button'; multiBadge.hidden = true;
multiBadge.className = 'fixed bottom-4 left-1/2 z-[150] -translate-x-1/2 rounded-full border border-blue-400 bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xl hover:bg-blue-500';
multiBadge.setAttribute('aria-label', 'Wyłącz zaznaczanie wielu');
multiBadge.textContent = 'Zaznaczanie wielu ✕';
multiBadge.addEventListener('click', () => setMulti(false));
document.body.appendChild(multiBadge);
function setMulti(on) {
  ui.multi = !!on; document.body.classList.toggle('multisel', ui.multi);
  board.style.touchAction = ui.multi ? 'none' : '';   // w trybie wielu palec rysuje ramkę zaznaczenia zamiast przewijać
  multiBadge.hidden = !ui.multi;
  toast(ui.multi ? 'Zaznaczanie wielu włączone – dotknij kolejnych elementów' : 'Zaznaczanie wielu wyłączone');
}
