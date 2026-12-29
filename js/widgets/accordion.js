'use strict';
/* =====================================================================
   SEKCJE ZWIJANE (pytania i odpowiedzi)
   Na stronie to zwykłe <details>, więc działają bez skryptu, z klawiatury i w czytnikach ekranu.
   W edytorze, druku i na obrazach wszystko jest rozwinięte: nie da się tam kliknąć, a treść nie może zniknąć.
   ===================================================================== */
/* pytanie to pierwszy wiersz, odpowiedź to następne, a pusty wiersz zaczyna kolejną sekcję */
const accItems = s => String(s || '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/).map(b => b.replace(/^\n+|\s+$/g, '')).filter(b => b.trim()).map(b => { const i = b.indexOf('\n'); return i < 0 ? { q:b.trim(), a:'' } : { q:b.slice(0, i).trim(), a:b.slice(i + 1) }; });
/* wysokość potrzebna do pokazania całej treści */
function accNeed(el) {
  const m = document.createElement('div'); m.setAttribute('data-no-i18n', ''); m.style.cssText = `position:absolute;left:-99999px;top:0;width:${el.w}px;visibility:hidden;font-family:'Segoe UI',Arial,sans-serif`;
  m.innerHTML = PB.renderEl({ ...el, h:0 }, { pos:`position:relative;width:${el.w}px;height:auto;`, probe:true }); document.body.appendChild(m);
  try { return Math.ceil(m.firstElementChild.getBoundingClientRect().height); } finally { m.remove(); }
}
const accFitHtml = el => accNeed(el) > el.h + 1 ? '<div class="flex flex-col gap-1.5 rounded-md border border-amber-500 p-2 text-[11px] leading-snug text-ink-200" role="status"><span>⚠ Element jest za niski – w PDF i na obrazie dolne sekcje będą ucięte.</span><button class="btn btn-sm justify-center" data-act="accfit">Dopasuj wysokość</button></div>' : '';

PB.register('accordion', {
  name:'Sekcje zwijane', pl:'Sekcje zwijane (pytania i odpowiedzi)', icon:'accordion', group:'Układ i okna',
  caps:{ text:1, frame:1, accent:1, editable:false },
  defaults: { w:360, h:216, label:'Jak złożyć zamówienie?\nWypełnij formularz i kliknij „Wyślij”.\n\nIle trwa realizacja?\nZwykle od 3 do 5 dni roboczych.\n\nCzy mogę zrezygnować?\nTak, bezpłatnie do 14 dni od zamówienia.', accOpen:'first', accOne:true, bgColor:'#ffffff', borderColor:'#cbd5e1', borderWidth:1, radius:8, fontSize:14, accent:'#2563eb' },
  acts:['accfit'],
  onAction(els) { els.forEach(e => { e.h = accNeed(e); }); },
  render(el, c) {
    const { attrs, common, T, frame, bc, ac, o, live, exp } = c, on = (live || exp) && !o.snap && !o.seal, start = el.accOpen || 'first', one = el.accOne !== false && start !== 'all';
    if (!live && !exp && !o.probe && !o.snap) setTimeout(() => { const n = $('#acc-fit'), x = selected()[0]; if (n && x && x.id === el.id) n.innerHTML = accFitHtml(x); }, 0);   // ostrzeżenie zmienia się już w trakcie pisania
    const mark = up => `<svg data-pbacc width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="${ac}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;${up ? 'transform:rotate(180deg);' : ''}"><path d="${up === null ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4'}"/></svg>`;
    const row = 'display:flex;align-items:center;gap:10px;padding:10px 14px;font-weight:600;', body = 'padding:0 14px 12px;white-space:pre-wrap;overflow-wrap:break-word;';
    const items = accItems(el.label).map((s, i) => {
      const line = i ? `border-top:1px solid ${bc};` : '', q = `<span style="flex:1;min-width:0;overflow-wrap:break-word;">${esc(s.q)}</span>`, a = s.a.trim() ? `<div style="${body}">${esc(s.a)}</div>` : '';
      return on ? `<details style="${line}"${one ? ` name="${esc(el.aiId)}_acc"` : ''}${start === 'all' || (start === 'first' && !i) ? ' open' : ''}><summary data-pbacc style="${row}cursor:pointer;list-style:none;">${q}${mark(false)}</summary>${a}</details>` : `<div style="${line}"><div style="${row}">${q}${mark(null)}</div>${a}</div>`;
    }).join('');
    return `<div${attrs} style="${common}${T}${frame}overflow:${on ? 'auto' : 'hidden'};">${on ? '<style>summary[data-pbacc]::-webkit-details-marker{display:none}details[open]>summary>svg[data-pbacc]{transform:rotate(180deg)}</style>' : ''}${items}</div>`;
  },
  inspector: (e, F) => `<div id="acc-fit" class="empty:hidden">${accFitHtml(e)}</div>` + F.area('Pytania i odpowiedzi', 'label', e.label, { rows:9 }) +
    '<p class="text-[10px] leading-snug text-ink-500">Pierwszy wiersz to pytanie, następne to odpowiedź. Pusty wiersz zaczyna kolejną sekcję.</p>' +
    F.select('Rozwinięte na początku', 'accOpen', e.accOpen || 'first', [['first', 'Pierwsza sekcja'], ['none', 'Żadna'], ['all', 'Wszystkie']]) + ((e.accOpen || 'first') === 'all' ? '' : F.check('Tylko jedna otwarta naraz', 'accOne', e.accOne !== false)) +
    '<p class="text-[10px] leading-snug text-ink-500">Rozwijanie działa w Podglądzie i na zapisanej stronie. W edytorze, PDF i na obrazie widać wszystkie odpowiedzi. Elementy pod spodem nie przesuwają się po zwinięciu.</p>',
  accentFields: (e, F) => F.color('Kolor strzałek', 'accent', e.accent)
});
