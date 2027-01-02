'use strict';
/* =====================================================================
   KOMPONENTY wielokrotnego użytku: zaznaczone elementy zapisujesz pod nazwą (np. nagłówek z logo, karta, stopka),
   a potem wstawiasz je jednym kliknięciem w dowolnym panelu. Lista w palecie („Komponenty”), zapis w przeglądarce (localStorage).
   ===================================================================== */
const COMP_KEY = 'panelbuilder_components';
const compList = () => { try { const l = JSON.parse(localStorage.getItem(COMP_KEY)); return Array.isArray(l) ? l : []; } catch { return []; } };
const compSave = l => { try { localStorage.setItem(COMP_KEY, JSON.stringify(l)); return true; } catch { toast('Brak miejsca w pamięci przeglądarki – komponent jest za duży'); return false; } };

async function saveComponent() {
  const sel = selected();
  if (!sel.length) return toast('Zaznacz elementy, które mają stać się komponentem');
  const name = (await askText('Zapisz jako komponent', 'Nazwa komponentu', sel.length === 1 ? layerName(sel[0]) : 'Komponent ' + (compList().length + 1)) || '').trim().slice(0, 40);
  if (!name) return;
  const b = bbox(sel), els = JSON.parse(JSON.stringify(sel));
  els.forEach(e => { e.x = Math.round(e.x - b.x); e.y = Math.round(e.y - b.y); });   // współrzędne względem lewego górnego rogu zestawu
  const used = usedImgs(sel);
  const rec = { id: 'c_' + Date.now().toString(36), name, w: Math.round(b.w), h: Math.round(b.h), elements: els, ...(Object.keys(used).length ? { images: used } : {}) };
  const slim = rec.images ? (await libSlim([rec]))[0] : rec;
  if (compSave([...compList(), slim])) { renderComponents(); toast('Zapisano komponent: ' + name); }
}

async function insertComponent(id) {
  if (ui.live) return;
  const c = compList().find(x => x.id === id); if (!c) return;
  const wait = libLoad([c]); if (wait) await wait;
  /* wstawiamy na środek panelu; kolejne wstawienia przesuwają się, żeby nie leżały dokładnie jedno na drugim */
  compN = (compN + 1) % 6;
  const dx = Math.max(0, Math.round((panel.width - c.w) / 2)) + compN * 16, dy = Math.max(0, Math.round((panel.height - c.h) / 2)) + compN * 16;
  const copies = cloneEls(JSON.parse(JSON.stringify(c.elements)), { dx, dy }, true);
  elements.push(...copies); commit(); setSel(copies.map(x => x.id)); refresh();
  toast('Wstawiono komponent: ' + c.name);
}
let compN = -1;

function renderComponents() {
  const p = $('#palette'); if (!p) return;
  const old = p.querySelector('#comp-sec'); if (old) old.remove();
  const l = compList();
  const tiles = l.map(c => `<div class="relative"><button class="tile !cursor-pointer w-full" data-comp="${esc(c.id)}" title="Wstaw komponent: ${esc(c.name)}">${ic('copy', 'w-5 h-5')}<span class="max-w-full truncate px-1" data-no-i18n>${esc(c.name)}</span></button>` +
    `<button class="ib absolute right-1 top-1 !h-5 !w-5 opacity-60 hover:opacity-100" data-comp-del="${esc(c.id)}" title="Usuń komponent">${ic("x", "w-3 h-3")}</button><button class="ib absolute left-1 top-1 !h-5 !w-5 opacity-60 hover:opacity-100" data-comp-ren="${esc(c.id)}" title="Zmień nazwę komponentu">${ic("pencil", "w-3 h-3")}</button></div>`).join('');
  p.insertAdjacentHTML('beforeend', `<div id="comp-sec"><div class="group-title">Komponenty</div>` +
    (l.length ? `<div class="grid grid-cols-2 gap-2">${tiles}</div>` : `<p class="px-1 text-[11px] leading-snug text-ink-500">Zaznacz elementy na płótnie i wybierz „Zapisz jako komponent…”, aby wstawiać je potem w dowolnym panelu.</p>`) + `</div>`);
}

document.addEventListener('click', async e => {
  const t = e.target; if (!t.closest) return;
  const del = t.closest('[data-comp-del]');
  if (del) { const id = del.dataset.compDel; if (await askDel('Usunąć ten komponent?', (compList().find(x => x.id === id) || {}).name)) { compSave(compList().filter(x => x.id !== id)); renderComponents(); } return; }
  const ren = t.closest('[data-comp-ren]');
  if (ren) {
    const l = compList(), c = l.find(x => x.id === ren.dataset.compRen); if (!c) return;
    const name = (await askText('Zmień nazwę komponentu', 'Nazwa komponentu', c.name) || '').trim().slice(0, 40);
    if (name && name !== c.name) { c.name = name; if (compSave(l)) renderComponents(); }
    return;
  }
  const use = t.closest('[data-comp]'); if (use) insertComponent(use.dataset.comp);
});
