'use strict';
/* =====================================================================
   ZEGAR I ODLICZANIE: bieżąca godzina i data albo czas, który został do wybranej chwili
   Liczy wg zegara urządzenia, na którym strona jest otwarta. Nazwy dni, miesięcy i jednostek podaje przeglądarka w języku panelu, więc działa bez internetu.
   pbClkNow i pbClock trafiają też do wyeksportowanego HTML (toString) – muszą zostać samodzielnymi funkcjami globalnymi.
   ===================================================================== */
/* o = { k: 'left' (odliczanie) lub 'now', t: 'hm' | 'hms' | '', d: 'long' | 'day' | 'num' | '', to: 'RRRR-MM-DDTgg:mm', s: sekundy w odliczaniu, z: tekst na koniec, loc }
   zwraca teksty wg nazw części: t, d albo u = { jednostka: [liczba, nazwa] } i z */
function pbClkNow(o, now) {
  var r = {}, f, m, n, two = function (x) { return (x < 10 ? '0' : '') + x; };
  if (o.k !== 'left') {
    if (o.t) {
      f = { hour: '2-digit', minute: '2-digit' }; if (o.t === 'hms') f.second = '2-digit';
      r.t = now.toLocaleTimeString(o.loc, f); if (/[ap]\.?\s?m/i.test(r.t)) r.t = r.t.replace(/^0/, '');   // „2:30 PM”, ale „02:30” w zapisie 24-godzinnym
    }
    if (o.d) r.d = now.toLocaleDateString(o.loc, { long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, day: { weekday: 'long', day: 'numeric', month: 'long' }, num: { day: '2-digit', month: '2-digit', year: 'numeric' } }[o.d]);
    return r;
  }
  m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(o.to || ''); n = m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) - now : NaN;
  if (n <= 0 && o.z) { r.z = o.z; return r; }
  n = Math.max(0, Math.ceil(n / 1000)); if (!o.s) n = Math.ceil(n / 60) * 60;   // bez sekund ostatnia minuta to jeszcze „1”, a nie „0”
  r.u = {};
  [['day', Math.floor(n / 86400)], ['hour', Math.floor(n / 3600) % 24], ['minute', Math.floor(n / 60) % 60], ['second', n % 60]].forEach(function (x, i) {
    var w = '', v = x[1]; if ((!i && !v) || (i === 3 && !o.s)) return;
    try { new Intl.NumberFormat(o.loc, { style: 'unit', unit: x[0], unitDisplay: 'short' }).formatToParts(v || 0).forEach(function (p) { if (p.type === 'unit') w = p.value; }); } catch (e) { w = ['d', 'h', 'min', 's'][i]; }
    r.u[x[0]] = [isNaN(v) ? '–' : i ? two(v) : String(v), w];
  });
  return r;
}
/* odświeżanie co sekundę, równo ze zmianą sekundy na zegarze; zmienia same teksty, a napis tylko wtedy, gdy jest inny */
function pbClock() {
  function put(n, k, v) { var e = n.querySelector('[data-c="' + k + '"]'); if (!e) return; if (v !== undefined && e.textContent !== v) e.textContent = v; }
  function show(n, k, on) { var e = n.querySelector('[data-c="' + k + '"]'), d = on ? '' : 'none'; if (e && e.style.display !== d) e.style.display = d; }
  function tick() {
    var now = new Date();
    Array.prototype.forEach.call(document.querySelectorAll('[data-pbclk]'), function (n) {
      var r, k; try { r = pbClkNow(JSON.parse(n.getAttribute('data-pbclk')), now); } catch (e) { return; }
      put(n, 't', r.t); put(n, 'd', r.d);
      if (!r.u && !r.z) return;
      show(n, 'u', r.u); show(n, 'z', r.z); show(n, 'day', r.u && r.u.day);
      for (k in r.u || {}) { put(n, k + 'n', r.u[k][0]); put(n, k + 'w', r.u[k][1]); }
    });
    setTimeout(tick, 1005 - Date.now() % 1000);
  }
  tick();
}
const clkNeeded = () => elements.some(e => e.type === 'clock' && !isOut(e) && inPanel(e));
const clkInner = () => `${pbClkNow}\n${pbClock}\npbClock();`;
const clkData = e => e.clockKind === 'left' ? { k:'left', to:String(e.clockTo || ''), s:e.clockSec === false ? 0 : 1, z:String(e.clockDone || ''), loc:panelLoc() } :
  { k:'now', t:{ hms:'hms', none:'' }[e.clockTime] ?? 'hm', d:{ day:'day', num:'num', none:'' }[e.clockDate] ?? 'long', loc:panelLoc() };

/* Szerokość napisu w jednostkach em. Z niej wynika największa czcionka, przy której wiersz mieści się w ramce (cqw = szerokość ramki), także na telefonie,
   gdzie ramka bywa węższa niż w projekcie. Data ma zapas na najdłuższą nazwę dnia i miesiąca, bo strona może być otwarta przez wiele dni. */
let clkCtx = null;
function clkWide(el, s) {
  clkCtx = clkCtx || document.createElement('canvas').getContext('2d'); clkCtx.font = `${el.italic ? 'italic ' : ''}${el.fontWeight || 400} 100px '${String(el.fontFamily).replace(/[^\w\s-]/g, '')}',system-ui,sans-serif`;
  s = el.uppercase ? s.toUpperCase() : s; return clkCtx.measureText(s).width / 100 + s.length * Math.max(0, +el.letterSpacing || 0) / (+el.fontSize || 14);
}
function clkDateWide(el, o) {
  const w = (m, d) => clkWide(el, pbClkNow({ ...o, t:'' }, new Date(2027, m, d)).d), base = w(0, 20), max = (n, f) => Math.max(...Array.from({ length:n }, (_, i) => f(i)));
  return max(7, i => w(0, 20 + i)) + max(12, i => w(i, 20 + (10 - new Date(2027, i, 20).getDay()) % 7)) - base;   // 20.01.2027 to środa, więc z każdego miesiąca też środa
}
const clkSize = (em, wide) => `font-size:${em}em;font-size:min(${em}em,calc(100cqw / ${(Math.max(1, wide) * 1.04).toFixed(2)}));`;   // pierwsza wartość: przeglądarki bez cqw

PB.register('clock', {
  name:'Zegar', pl:'Zegar z datą albo odliczanie do wybranej chwili', group:'Dane i obliczenia', icon:'clockel',   // „clock” to ikona zegara w bibliotece ikon
  caps:{ text:1, frame:1, editable:true, linkable:1 },
  defaults: { w:300, h:110, clockKind:'now', clockTime:'hm', clockDate:'long', clockTo:'', clockSec:true, clockDone:'', fontSize:48, fontWeight:'700', textAlign:'center', radius:10 },
  render(el, c) { const { attrs, common, T, frame, labg } = c;
    const o = clkData(el), r = pbClkNow(o, new Date()), g = s => textGradSpan(el.textColor, s), off = on => on ? '' : 'display:none;', side = { center:'center', right:'flex-end' }[el.textAlign] || 'flex-start';
    const small = (s, em, wide) => `<div style="${clkSize(em, wide)}line-height:1.35;max-width:100%;overflow:hidden;text-overflow:ellipsis;">${s}</div>`;
    // napis z gradientem ma własny <span>, więc skrypt zmienia tekst w środku, a nie gradient
    const txt = (k, s) => g(`<span data-c="${k}">${esc(s)}</span>`), unit = k => { const u = (r.u || {})[k] || ['', '']; return `<div data-c="${k}" style="${off(k !== 'day' || u[0])}"><div style="line-height:1.1;">${txt(k + 'n', u[0])}</div><div style="font-size:.3em;line-height:1.35;opacity:.75;">${txt(k + 'w', u[1])}</div></div>`; };
    const body = o.k === 'left' ? `<div data-c="u" style="${off(r.u)}${clkSize(1, clkWide(el, ((r.u || {}).day || [''])[0] + (o.s ? '000000' : '0000')) + (((r.u || {}).day ? 2 : 1) + (o.s ? 1 : 0)) * .45)}"><div style="display:flex;gap:.45em;text-align:center;">${unit('day')}${unit('hour')}${unit('minute')}${o.s ? unit('second') : ''}</div></div><div data-c="z" style="${off(r.z)}font-size:.7em;line-height:1.2;white-space:normal;">${g(esc(o.z))}</div>` :
      (o.t ? `<div style="${clkSize(1, clkWide(el, r.t.replace(/\d/g, '0').replace(/^0:/, '00:')))}line-height:1.1;">${txt('t', r.t)}</div>` : '') + (o.d ? small(txt('d', r.d), o.t ? .36 : .6, clkDateWide(el, o)) : '');
    return `<div${attrs} data-pbclk="${esc(JSON.stringify(o))}" role="timer" style="${common}${T}${frame}display:flex;flex-direction:column;justify-content:center;align-items:${side};padding:4px 10px;overflow:hidden;container-type:inline-size;white-space:nowrap;font-variant-numeric:tabular-nums;">${String(el.label || '').trim() ? small(labg, .36, clkWide(el, String(el.label))) : ''}${body}</div>`;
  },
  inspector(e, F) {
    const left = e.clockKind === 'left';
    return F.select('Rodzaj', 'clockKind', left ? 'left' : 'now', [['now', 'Bieżąca godzina i data'], ['left', 'Odliczanie do wybranej chwili']]) +
      F.text('Napis nad zegarem', 'label', e.label, { ph:left ? 'np. Do rozpoczęcia' : 'np. Warszawa' }) +
      (left ? `<label class="fld"><span class="lbl">Data i godzina końca</span><input class="field" type="datetime-local" data-prop="clockTo" value="${esc(String(e.clockTo || '').slice(0, 16))}"></label>` +
        (e.clockTo ? '' : '<p class="text-[10px] leading-snug text-amber-400">Wybierz datę i godzinę, do której zegar ma odliczać.</p>') +
        F.check('Pokaż sekundy', 'clockSec', e.clockSec !== false) + F.text('Napis po zakończeniu (pusty = same zera)', 'clockDone', e.clockDone, { ph:'np. Zaczynamy!' }) :
        F.select('Godzina', 'clockTime', e.clockTime || 'hm', [['hm', 'Godziny i minuty'], ['hms', 'Z sekundami'], ['none', 'Bez godziny']]) +
        F.select('Data', 'clockDate', e.clockDate || 'long', [['long', 'Dzień tygodnia i pełna data'], ['day', 'Dzień tygodnia, dzień i miesiąc'], ['num', 'Same cyfry'], ['none', 'Bez daty']])) +
      F.check('Skaluj tekst razem z rozmiarem elementu', 'autoScale', e.autoScale !== false) +
      '<p class="text-[10px] leading-snug text-ink-500">Zegar działa w Podglądzie, prezentacji i na zapisanej stronie, według czasu urządzenia, na którym jest otwarta. Zapis daty zależy od języka panelu. Na obrazach i w PDF zostaje chwila zapisu.</p>';
  }
});

/* płótno i Podgląd */
pbClock();
