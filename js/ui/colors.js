'use strict';
/* =====================================================================
   KOLORY PROJEKTU (powiązane): zmiana koloru na liście zmienia go wszędzie, gdzie jest użyty.
   Zapis: panel.colors = [{ id, name, c }], a w elemencie (lub panelu – tło) clr = { cecha: id koloru }.
   Cechy nadal przechowują zwykły kolor, więc rysowanie, eksport i starsze wersje programu nic o powiązaniach nie muszą wiedzieć.
   Powiązanie obowiązuje, dopóki kolor cechy jest równy kolorowi projektu – ręczna zmiana (także przez motyw czy wypełnienie) sama je zrywa.
   ===================================================================== */
const CLR_MAX = 24;
let clrDirty = false;   // powiązania się zmieniły – znaczniki w inspektorze wymagają odświeżenia
const clrHex = v => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(v || '').trim()) ? toHex(v).toLowerCase() : '';
const clrList = () => Array.isArray(panel.colors) ? panel.colors : [];
const clrById = id => clrList().find(c => c.id === id);
const clrOwners = () => [panel, ...elements];
const clrNew = (c, name) => ({ id:'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name:name || PB.i18n.t('Kolor') + ' ' + (clrList().length + 1), c });

// wołane przed każdym zapisem kroku historii: porządkuje listę (plik mógł przyjść z zewnątrz) i zrywa nieaktualne powiązania
function clrSync() {
  if (panel.colors !== undefined) {
    const seen = new Set(), ok = clrList().filter(c => c && /^\w{1,40}$/.test(c.id) && clrHex(c.c) && !seen.has(c.id) && seen.add(c.id)).slice(0, CLR_MAX).map(c => ({ id:c.id, name:String(c.name || '').slice(0, 40), c:clrHex(c.c) }));
    if (JSON.stringify(ok) !== JSON.stringify(panel.colors)) panel.colors = ok;
    if (!panel.colors.length) delete panel.colors;
  }
  clrOwners().forEach(o => {
    if (!o.clr) return;
    const next = {};
    Object.entries(o.clr).forEach(([p, id]) => {
      const v = clrHex(o[p]); let c = clrById(id);
      if (!c && v) {   // element wklejony z innej karty zabiera swój kolor projektu ze sobą
        const src = tabs.filter(t => t.id !== activeTab).flatMap(t => Array.isArray(t.panel.colors) ? t.panel.colors : []).find(x => x && x.id === id && clrHex(x.c) === v);
        if (src && clrList().length < CLR_MAX) { c = { ...src }; panel.colors = [...clrList(), c]; }
      }
      if (c && v && c.c === v) next[p] = id;
    });
    const n = Object.keys(next).length; if (n && n === Object.keys(o.clr).length) return;
    clrDirty = true; if (n) o.clr = next; else delete o.clr;
  });
}
// miejsca, w których kolor naprawdę widać (cecha bez wpływu na wygląd, np. akcent nagłówka, nie jest liczona)
const CLR_PROPS = /^(textColor|accent|borderColor|bgColor|stroke|color|flowColor2?|flowStroke|headBg|headColor|colBg|stripeColor|trackColor|sh[12]C|ishC|glowC|codeColor|maskColor|iconFill|sgC[1-5])$/;
function clrUses() {
  const out = [];
  clrOwners().forEach(o => Object.keys(o).forEach(p => {
    if (!CLR_PROPS.test(p)) return;
    if (o !== panel && ((p === 'accent' && !HAS_ACCENT.includes(o.type)) || (p === 'textColor' && !HAS_TEXT.includes(o.type)) || (p === 'borderColor' && !(+o.borderWidth > 0)))) return;
    const c = clrHex(o[p]); if (c) out.push({ o, p, c, id:(o.clr || {})[p] });
  }));
  return out;
}
const clrTie = (o, p, id) => { o.clr = { ...o.clr, [p]:id }; };   // zawsze nowy obiekt – kopie elementów nie mogą go współdzielić
function clrSet(id, hex) {
  hex = clrHex(hex); if (!clrById(id) || !hex) return;
  panel.colors = clrList().map(c => c.id === id ? { ...c, c:hex } : c);
  clrOwners().forEach(o => Object.entries(o.clr || {}).forEach(([p, i]) => { if (i === id) o[p] = hex; }));
}
// kolor o tej samej wartości nie jest dodawany drugi raz
function clrAdd(hex) {
  hex = clrHex(hex); if (!hex) return null;
  const old = clrList().find(c => c.c === hex); if (old) return old;
  if (clrList().length >= CLR_MAX) { toast('Lista kolorów projektu jest pełna'); return null; }
  const n = clrNew(hex); panel.colors = [...clrList(), n]; return n;
}
// pole koloru, które można powiązać: cecha zaznaczonych elementów albo tło panelu
const clrTargets = a => !a || !a.dataset.prop || !CLR_PROPS.test(a.dataset.prop) ? [] : a.dataset.scope === 'panel' ? [panel] : a.dataset.scope ? [] : selected();
const clrLinkOf = a => { const T = clrTargets(a), p = a && a.dataset.prop, id = T.length && (T[0].clr || {})[p]; return id && T.every(o => (o.clr || {})[p] === id) ? id : ''; };
function clrMark(prop, scope) {
  const c = clrById(clrLinkOf({ dataset:{ prop, scope } }));
  return c ? `<button type="button" class="ib ib-sm on shrink-0" data-act="clrun:${prop}:${scope || ''}" title="Kolor projektu: ${esc(c.name)} – kliknij, aby odłączyć">${ic('link', 'w-3.5 h-3.5')}</button>` : '';
}
/* motyw przemalowuje też listę; powiązane rysunki, których motyw nie rusza, zostają przy swoim kolorze i tracą powiązanie */
function clrTheme(th, prev) {
  if (!clrList().length) return;
  panel.colors = clrList().map(c => ({ ...c, c:clrHex(themeColor(c.c, th, prev)) || c.c }));
  elements.forEach(e => { if (e.clr && !themeSkip(e)) Object.entries(e.clr).forEach(([p, id]) => { const c = clrById(id); if (c) e[p] = c.c; }); });
}
// akcje z inspektora; zwraca true, gdy trzeba zapisać krok historii
function clrAct(k, p, v) {
  if (k === 'clrun') { clrTargets({ dataset:{ prop:p, scope:v } }).forEach(o => { if (o.clr) { const n = { ...o.clr }; delete n[p]; if (Object.keys(n).length) o.clr = n; else delete o.clr; } }); return true; }
  if (k === 'clradd') { let c = '#2563eb'; for (let i = 0; clrList().some(x => x.c === c) && i < CLR_MAX; i++) c = ['#16a34a', '#ea580c', '#9333ea', '#0f172a', '#facc15', '#e11d48'][i] || '#' + (0x404040 + i * 0x0b0d11).toString(16); return !!clrAdd(c); }
  if (k === 'clrdel') { clrOwners().forEach(o => { if (o.clr) o.clr = Object.fromEntries(Object.entries(o.clr).filter(([, id]) => id !== p)); }); panel.colors = clrList().filter(c => c.id !== p); return true; }
  if (k === 'clrall') { const c = clrById(p); if (!c) return false; clrUses().forEach(u => { if (!u.id && u.c === c.c) clrTie(u.o, u.p, c.id); }); return true; }
  if (k === 'clrscan') {   // gotowy projekt: najczęstsze kolory trafiają na listę od razu z powiązaniami
    const n = {}; clrUses().forEach(u => { if (!u.id && !/^#(f{6}|0{6})$/.test(u.c)) n[u.c] = (n[u.c] || 0) + 1; });
    const top = Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 6); if (!top.length) { toast('Panel nie ma jeszcze kolorów do powiązania'); return false; }
    top.forEach(([hex]) => { const c = clrAdd(hex); if (c) clrAct('clrall', c.id); }); return true;
  }
  return false;
}
function clrHtml() {
  const U = clrUses(), rows = clrList().map(c => {
    const n = clrOwners().reduce((a, o) => a + Object.values(o.clr || {}).filter(i => i === c.id).length, 0), same = U.filter(u => !u.id && u.c === c.c).length;
    return `<div class="flex flex-col gap-1"><div class="flex items-center gap-1.5"><input type="color" class="clr !h-7 !w-9" data-clr-edit="${c.id}" value="${c.c}" title="Zmień kolor wszędzie, gdzie jest użyty"><input type="text" class="field min-w-0 flex-1" maxlength="40" data-clr-name="${c.id}" value="${esc(c.name)}" aria-label="Nazwa koloru"><span class="w-8 text-right text-[11px] text-ink-400" title="Liczba powiązanych miejsc">× ${n}</span><button type="button" class="ib ib-sm" data-act="clrdel:${c.id}" title="Usuń z listy (elementy zachowują kolor)">${ic('x', 'w-3.5 h-3.5')}</button></div>` +
      (same ? `<button type="button" class="btn btn-sm" data-act="clrall:${c.id}" title="Powiąż wszystkie miejsca, które mają dokładnie ten sam kolor">Powiąż takie same: ${same}</button>` : '') + '</div>';
  }).join('');
  return (rows || '<p class="text-[11px] leading-snug text-ink-500">Zmień kolor raz, a zmieni się wszędzie, gdzie jest powiązany. Kolor powiążesz w oknie wyboru koloru („Kolory projektu”).</p>') +
    `<div class="flex gap-2"><button type="button" class="btn flex-1" data-act="clradd">${ic('plus')} Dodaj kolor</button>${rows ? '' : '<button type="button" class="btn flex-1" data-act="clrscan" title="Dodaje najczęstsze kolory panelu i od razu je wiąże">Z kolorów panelu</button>'}</div>`;
}
document.addEventListener('input', e => { const id = e.target.dataset && e.target.dataset.clrEdit; if (id) { clrSet(id, e.target.value); renderBoard(); } });
document.addEventListener('change', e => {
  const d = e.target.dataset || {};
  if (d.clrEdit) { clrSet(d.clrEdit, e.target.value); commit(); refresh(); }
  else if (d.clrName) { const name = e.target.value.trim(); if (name) { panel.colors = clrList().map(c => c.id === d.clrName ? { ...c, name } : c); commit(); } else e.target.value = (clrById(d.clrName) || {}).name || ''; }
});
