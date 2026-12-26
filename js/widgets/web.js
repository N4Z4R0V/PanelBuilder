'use strict';
/* =====================================================================
   WIDGETY „WEBOWE”: okno przeglądarki / modal, zakładki, alert, badge
   ===================================================================== */
PB.register('window', {
  name:'Okno', pl:'Okno przeglądarki / modal (belka tytułu, przyciski, pasek adresu)', group:'Układ i okna',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:360, h:220, label:'Okno aplikacji', bgColor:'#ffffff', borderWidth:1, borderColor:'#cbd5e1', radius:10, headBg:'#e2e8f0', winStyle:'mac', showUrl:true, url:'https://example.com', textColor:'#334155', fontSize:12, fontWeight:'600' },
  render(el, c) { const { attrs, common, T, frame, lab } = c;
    {
{   // okno przeglądarki / modal: belka tytułu, przyciski okna, opcjonalny pasek adresu
      const hb = safeColor(el.headBg, '#e2e8f0'), win = el.winStyle === 'win', bar = 'flex:0 0 auto;display:flex;align-items:center;gap:6px;box-sizing:border-box;';
      // na stronie zamyka się tylko okno, które da się pokazać przyciskiem lub jest ukryte na starcie; inaczej zniknęłoby na dobre
      const cl = (c.live || c.exp) && !c.o.snap && !c.o.seal && visTarget(el) ? ` data-pbclose role="button" tabindex="0" aria-label="${esc(pxt('close'))}" title="${esc(pxt('close'))}"` : '', ccur = cl ? 'cursor:pointer;' : '';
      const dots = ['#ef4444', '#f59e0b', '#22c55e'].map((c, i) => `<span${i ? '' : cl} style="width:12px;height:12px;border-radius:50%;background:${c};display:block;${i ? '' : ccur}"></span>`).join('');
      const glyphs = ['–', '☐', '✕'].map((g, i) => `<span${i < 2 ? '' : cl} style="width:26px;text-align:center;opacity:.7;${i < 2 ? '' : ccur}">${g}</span>`).join('');
      const title = `<span style="flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:${el.textAlign === 'center' || el.textAlign === 'right' ? el.textAlign : win ? 'left' : 'center'};">${lab}</span>`;
      const addr = el.showUrl !== false ? `<div style="${bar}height:34px;padding:0 10px;background:#f8fafc;border-bottom:1px solid rgba(0,0,0,.08);color:#94a3b8;font-size:14px;"><span>‹</span><span>›</span><span style="flex:1;height:22px;margin-left:6px;border-radius:11px;background:#fff;border:1px solid #e2e8f0;padding:0 10px;font-size:11px;line-height:20px;color:#64748b;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-weight:400;">${esc(el.url || '')}</span></div>` : '';
      return `<div${attrs}${cl ? ` role="dialog"${el.ariaLabel ? '' : ` aria-label="${lab}"`}` : ''} style="${common}${T}justify-content:flex-start;${frame}display:flex;flex-direction:column;overflow:hidden;"><div style="${bar}height:34px;padding:${win ? '0 0 0 12px' : '0 12px'};background:${hb};border-bottom:1px solid rgba(0,0,0,.08);">${win ? title + glyphs : dots + title + '<span style="width:42px;"></span>'}</div>${addr}</div>`;
    }
}
  },
  inspector: (e, F) => F.text('Tytuł okna', 'label', e.label) + F.select('Przyciski okna', 'winStyle', e.winStyle || 'mac', [['mac','Kropki (macOS)'],['win','Przyciski (Windows)']]) + F.check('Pasek adresu', 'showUrl', e.showUrl !== false) + (e.showUrl !== false ? F.text('Adres w pasku', 'url', e.url) : '') + F.color('Kolor belki tytułu', 'headBg', e.headBg)
});
PB.register('tabs', {
  name:'Zakładki', pl:'Zakładki (lista po przecinku, aktywna zakładka)', group:'Układ i okna',
  caps:{ text:1, accent:1, editable:true, linkable:1 },
  defaults: { w:320, h:38, label:'Zakładka 1, Zakładka 2, Zakładka 3', active:1, accent:'#2563eb', borderColor:'#e2e8f0', borderWidth:1, fontSize:13 },
  render(el, c) { const { attrs, common, T, bg, bc, ac, o, live, exp } = c;
    {
      const items = String(el.label).split(',').map(s => s.trim()).filter(Boolean), n = items.length || 1, a = clamp(Math.round(+el.active || 1), 1, n);
      const click = live || (exp && !o.snap) ? ` onclick="var p=this.parentNode,i,c;for(i=0;i<p.children.length;i++){c=p.children[i];c.style.borderBottomColor=c===this?'${ac}':'transparent';c.style.color=c===this?'${ac}':'inherit';c.style.fontWeight=c===this?'700':'500';c.style.opacity=c===this?1:.75;}"` : '';
      return `<div${attrs} role="tablist" style="${common}${T}display:flex;align-items:stretch;gap:2px;background:${c.edge('bottom', +el.borderWidth || 1, bc)}${bg};border-bottom:${+el.borderWidth || 1}px solid ${bc};overflow:hidden;">` +
        items.map((s, i) => `<div role="tab" aria-selected="${i + 1 === a}"${click ? ` tabindex="${i + 1 === a ? 0 : -1}"` : ''}${click} style="padding:0 14px;display:flex;align-items:center;white-space:nowrap;cursor:pointer;margin-bottom:-1px;border-bottom:3px solid ${i + 1 === a ? ac : 'transparent'};font-weight:${i + 1 === a ? '700' : '500'};color:${i + 1 === a ? ac : 'inherit'};opacity:${i + 1 === a ? 1 : .75};">${esc(s)}</div>`).join('') + '</div>';
    }
  },
  inspector: (e, F) => F.text('Zakładki (po przecinku)', 'label', e.label) + F.num('Aktywna zakładka (nr)', 'active', e.active || 1, { min:1, max:99 }) +
    '<p class="text-[10px] leading-snug text-ink-500">Treść zakładki: zaznacz elementy i w „Treść” wybierz „Widoczny w zakładce”. Potem klikaj zakładki na płótnie, aby zobaczyć ich zawartość. Strona, obrazy i PDF zaczynają od aktywnej.</p>'
});
PB.register('alert', {
  name:'Alert', pl:'Alert / ramka informacji (info, sukces, ostrzeżenie, błąd)', group:'Przyciski i status',
  caps:{ text:1, editable:true, linkable:1 },
  defaults: { w:320, h:56, label:'Treść komunikatu', variant:'info', radius:8, fontSize:13 },
  render(el, c) { const { attrs, common, T, lab } = c;
    {
      const V = { info:['#eff6ff', '#2563eb', '#1e3a8a', 'ℹ'], success:['#f0fdf4', '#16a34a', '#14532d', '✔'], warning:['#fffbeb', '#f59e0b', '#78350f', '⚠'], error:['#fef2f2', '#dc2626', '#7f1d1d', '✖'] }[el.variant] || ['#eff6ff', '#2563eb', '#1e3a8a', 'ℹ'];
      return `<div${attrs} role="alert" style="${common}${T}color:${V[2]};background:${c.edge('left', 4, V[1])}${V[0]};border-left:4px solid ${V[1]};border-radius:${el.radius}px;display:flex;align-items:center;gap:10px;padding:8px 12px;overflow:hidden;"><span style="color:${V[1]};font-weight:700;font-size:1.25em;line-height:1;">${V[3]}</span><span style="flex:1;min-width:0;white-space:pre-wrap;">${lab}</span></div>`;
    }
  },
  inspector: (e, F) => F.select('Wariant', 'variant', e.variant || 'info', [['info','Info'],['success','Sukces'],['warning','Ostrzeżenie'],['error','Błąd']]) + F.area('Treść', 'label', e.label, { rows:3 })
});
PB.register('badge', {
  name:'Badge', pl:'Badge / etykieta statusu (pigułka)', group:'Przyciski i status',
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:64, h:22, label:'Nowe', bgColor:'#dbeafe', textColor:'#1d4ed8', radius:999, fontSize:11, fontWeight:'600', textAlign:'center' },
  render(el, c) { const { attrs, common, T, frame, flex, lab, labg } = c;
    {
      return `<div${attrs} style="${common}${flex}justify-content:center;${T}${frame}padding:0 8px;white-space:nowrap;overflow:hidden;">${labg}</div>`;
}
  },
  inspector: (e, F) => F.text('Tekst', 'label', e.label)
});
