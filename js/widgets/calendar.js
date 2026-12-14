'use strict';
/* =====================================================================
   KALENDARZ MIESIĘCZNY
   calInner + pbCalClick trafiają też do wyeksportowanego HTML (przez toString) – muszą zostać samodzielnymi
   funkcjami globalnymi, bez odwołań do reszty edytora.
   ===================================================================== */
/* Kalendarz miesięczny – te dwie funkcje trafiają też do wyeksportowanego HTML (toString) */
function calInner(y, m, sel, ac, loc) {
  loc = loc || 'pl-PL';
  var MO = ['Styczeń','Luty','Marzec','Kwiecień','Maj','Czerwiec','Lipiec','Sierpień','Wrzesień','Październik','Listopad','Grudzień'], WD = ['Pn','Wt','Śr','Cz','Pt','So','Nd'], sun = false;
  if (loc.slice(0, 2) !== 'pl') {   // nazwy z wbudowanego Intl przeglądarki; tydzień od niedzieli m.in. w USA
    var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); }, q;
    sun = /^(en-US|en-CA|ja|he|ko)/.test(loc);
    try {
      MO = []; for (q = 0; q < 12; q++) MO.push(cap(new Date(2024, q, 1).toLocaleDateString(loc, { month: 'long' })));
      WD = []; for (q = 0; q < 7; q++) WD.push(new Date(2024, 0, 1 + q).toLocaleDateString(loc, { weekday: 'short' }).replace(/\.$/, ''));   // 1.01.2024 to poniedziałek
    } catch (er) {}
    if (sun) WD = [WD[6]].concat(WD.slice(0, 6));
  }
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var now = new Date(), tod = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  var off = sun ? new Date(y, m, 1).getDay() : (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
  var nb = 'border:0;background:transparent;font:inherit;color:inherit;cursor:pointer;padding:0;';
  var h = '<div style="display:flex;align-items:center;justify-content:space-between;padding:0 2px 6px;font-weight:700;">' +
    '<button type="button" data-cal="-1" style="' + nb + 'width:2em;height:2em;border-radius:6px;font-size:1.3em;line-height:1;">‹</button>' +
    '<span>' + MO[m] + ' ' + y + '</span>' +
    '<button type="button" data-cal="1" style="' + nb + 'width:2em;height:2em;border-radius:6px;font-size:1.3em;line-height:1;">›</button></div>' +
    '<div style="display:grid;grid-template-columns:repeat(7,1fr);grid-auto-rows:1fr;flex:1;min-height:0;gap:2px;text-align:center;">';
  WD.forEach(function (d) { h += '<span style="opacity:.55;font-size:.85em;font-weight:600;display:flex;align-items:center;justify-content:center;">' + d + '</span>'; });
  for (var i = 0; i < off; i++) h += '<span></span>';
  for (var d = 1; d <= dim; d++) {
    var iso = y + '-' + pad(m + 1) + '-' + pad(d), on = iso === sel;
    h += '<button type="button" data-day="' + iso + '" style="' + nb + 'border-radius:6px;' + (!ac ? '' : on ?'background:' + ac + ';color:#fff;font-weight:700;' : iso === tod ? 'box-shadow:inset 0 0 0 1px ' + ac + ';' : '') + '">' + d + '</button>';
  }
  return h + '</div>';
}
function pbCalClick(e) {
  var t = e.target.closest && e.target.closest('[data-cal],[data-day]'); if (!t) return;
  var r = t.closest('[data-pbcal]'); if (!r) return;
  var y = +r.dataset.y, m = +r.dataset.m, s = r.dataset.sel;
  if (t.dataset.day) { s = t.dataset.day; r.dataset.sel = s; }
  else { m += +t.dataset.cal; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } r.dataset.y = y; r.dataset.m = m; }
  r.innerHTML = calInner(y, m, s, r.dataset.ac, r.dataset.loc);
}

PB.register('calendar', {
  name:'Kalendarz', pl:'Kalendarz miesięczny (wybór dnia)', group:'Pola formularza',
  caps:{ text:1, frame:1, accent:1, editable:false, linkable:1 },
  defaults: { w:260, h:268, value:'', bgColor:'#ffffff', borderWidth:1, borderColor:'#cbd5e1', radius:10, fontSize:13, accent:'#2563eb' },
  render(el, c) { const { attrs, common, T, frame, ac, sc } = c;
    {
      const v = /^\d{4}-\d{2}-\d{2}$/.test(el.value) ? el.value : todayIso(), [cy, cm] = v.split('-').map(Number);
      return `<div${attrs} data-pbcal data-y="${cy}" data-m="${cm - 1}" data-sel="${v}" data-loc="${panelLoc()}" data-ac="${el.accentOff ? '' : esc(ac)}" style="${common}${frame}${T}display:flex;flex-direction:column;justify-content:flex-start;padding:${Math.round(8 * sc)}px;overflow:hidden;">${calInner(cy, cm - 1, v, el.accentOff ? '' : ac, panelLoc())}</div>`;
    }
  },
  inspector: (e, F) => `<div class="fld"><span class="lbl">Miesiąc i rok</span><div class="grid grid-cols-4 gap-1.5"><button class="btn !px-0" data-act="calnav:-12" title="Rok wstecz">«</button><button class="btn !px-0" data-act="calnav:-1" title="Poprzedni miesiąc">‹</button><button class="btn !px-0" data-act="calnav:1" title="Następny miesiąc">›</button><button class="btn !px-0" data-act="calnav:12" title="Rok do przodu">»</button></div></div>` +
    `<label class="fld"><span class="lbl">Zaznaczony dzień</span><input class="field" type="date" data-prop="value" value="${esc(e.value)}"></label>` +
    F.check('Skaluj tekst razem z rozmiarem elementu', 'autoScale', e.autoScale !== false) +
    '<p class="text-[10px] leading-snug text-ink-500">Rozmiar czcionki w sekcji „Czcionka i tekst” jest wtedy bazowy (dla rozmiaru 260 × 268 px).</p>',
  accentFields: (e, F) => F.check('Wyłącz akcent (bez podświetlenia dnia)', 'accentOff', e.accentOff) + (e.accentOff ? '' : F.color('Kolor akcentu', 'accent', e.accent)),
  acts: ['calnav'],
  onAction(els, k, p) {
    els.forEach(x => {
      const v = /^\d{4}-\d{2}-\d{2}$/.test(x.value) ? x.value : todayIso(), [cy, cm, cd] = v.split('-').map(Number), d = +p;
      const t = new Date(cy, cm - 1 + d, 1), dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
      x.value = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(Math.min(cd, dim)).padStart(2, '0')}`;
    });
  }
});

/* tryb Podgląd: kliknięcia w kalendarzu */
document.addEventListener('click', e => { if (ui.live) pbCalClick(e); });
