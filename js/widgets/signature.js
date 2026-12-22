'use strict';
/* =====================================================================
   PODPIS: pole, na którym podpisuje się myszą, palcem lub rysikiem
   Podpis jest ścieżką SVG w atrybucie data-sig (ostry w każdej skali), a dopiero przy wysyłce formularza zamienia się w PNG.
   pbSig i pbSigPng trafiają też do wyeksportowanego HTML (toString) – muszą zostać samodzielnymi funkcjami globalnymi.
   ===================================================================== */
function pbSig(live) {
  var cur = null;
  function path(n) { return n.querySelector('[data-sigs] path'); }
  function show(n) {
    var on = !!n.getAttribute('data-sig'); path(n).setAttribute('d', n.getAttribute('data-sig'));
    n.querySelector('[data-sigh]').style.visibility = on ? 'hidden' : ''; n.querySelector('[data-sigx]').style.display = on ? 'flex' : 'none';
  }
  // zdarzenia jak ze zwykłego pola: formuły, warunki i komunikaty o błędach reagują same
  function fire(n) { n.dispatchEvent(new Event('input', { bubbles: true })); n.dispatchEvent(new Event('change', { bubbles: true })); }
  // macierz ekranu uwzględnia skalę panelu, obrót elementu i przewinięcie strony
  function at(e) { var p = cur.s.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; p = p.matrixTransform(cur.s.getScreenCTM().inverse()); return [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]; }
  function add(e) {
    var q = at(e), l = cur.l, m; if (Math.abs(q[0] - l[0]) + Math.abs(q[1] - l[1]) < 1.5) return;
    m = [Math.round((l[0] + q[0]) * 5) / 10, Math.round((l[1] + q[1]) * 5) / 10];
    cur.d += cur.first ? 'L' + m.join(' ') : 'Q' + l.join(' ') + ' ' + m.join(' ');   // krzywa przez środki odcinków wygładza ruch ręki
    cur.first = false; cur.l = q;
  }
  document.addEventListener('pointerdown', function (e) {
    if (live && !live()) return;
    var n = e.target.closest && e.target.closest('[data-sig]'), p; if (!n || e.button || e.target.closest('[data-sigx]')) return;
    if (cur && cur.id !== e.pointerId && cur.n.isConnected) return;   // drugi palec lub oparta dłoń nie przerywa kreski
    e.preventDefault(); cur = { n: n, s: n.querySelector('[data-sigs]'), id: e.pointerId, first: true };
    // układ współrzędnych = rozmiar pola w chwili podpisu (na telefonie bywa inny niż w projekcie)
    if (!n.getAttribute('data-sig')) cur.s.setAttribute('viewBox', '0 0 ' + (n.clientWidth || 1) + ' ' + (n.clientHeight || 1));
    p = at(e); cur.l = p; cur.d = n.getAttribute('data-sig') + 'M' + p.join(' ');
    path(n).setAttribute('d', cur.d + 'l.1 0'); n.querySelector('[data-sigh]').style.visibility = 'hidden';
    try { n.setPointerCapture(e.pointerId); } catch (er) { }
  });
  document.addEventListener('pointermove', function (e) {
    if (!cur || e.pointerId !== cur.id) return;
    var L = e.getCoalescedEvents ? e.getCoalescedEvents() : []; (L.length ? L : [e]).forEach(add);
    path(cur.n).setAttribute('d', cur.d + 'L' + cur.l.join(' '));
  });
  ['pointerup', 'pointercancel'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      if (!cur || e.pointerId !== cur.id) return;
      var n = cur.n; n.setAttribute('data-sig', cur.d + (cur.first ? 'l.1 0' : 'L' + cur.l.join(' '))); cur = null; show(n); fire(n);
    });
  });
  document.addEventListener('click', function (e) {
    if (live && !live()) return;
    var x = e.target.closest && e.target.closest('[data-sigx]'), n = x && x.closest('[data-sig]'); if (!n) return;
    n.setAttribute('data-sig', ''); show(n); fire(n);
  });
}
/* podpis jako PNG (data URL) w podwójnej rozdzielczości, na tle pola */
function pbSigPng(n) {
  var s = n.querySelector('[data-sigs]'), b = s.getAttribute('viewBox').split(' '), p = s.querySelector('path'), c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = Math.round(b[2] * 2); c.height = Math.round(b[3] * 2);
  g.fillStyle = window.getComputedStyle(n).backgroundColor; g.fillRect(0, 0, c.width, c.height); g.scale(2, 2);
  g.strokeStyle = window.getComputedStyle(p).stroke; g.lineWidth = +p.getAttribute('stroke-width') || 2; g.lineCap = g.lineJoin = 'round';
  g.stroke(new Path2D(n.getAttribute('data-sig'))); return c.toDataURL('image/png');
}
const sigNeeded = () => elements.some(e => e.type === 'signature' && !isOut(e) && inPanel(e));
const sigInner = () => `${pbSig}\n${pbSigPng}\npbSig();`;

PB.register('signature', {
  name:'Podpis', pl:'Pole na podpis (mysz, palec lub rysik)', group:'Pola formularza',
  caps:{ text:1, frame:1, accent:1, editable:true, linkable:0 },
  defaults: { w:300, h:120, label:'Podpisz tutaj', bgColor:'#ffffff', borderWidth:1, radius:6, accent:'#1e3a8a', penW:2, fontSize:12 },
  render(el, c) { const { attrs, common, T, frame, lab, ac } = c;
    const on = exInteractive(c), pen = clamp(+el.penW || 2, 1, 10);
    return `<div${attrs} data-sig="" role="group"${c.exp && el.ariaLabel ? '' : ` aria-label="${esc(el.label || 'Podpis')}"`} style="${common}${T}${frame}overflow:hidden;user-select:none;-webkit-user-select:none;${on ? 'cursor:crosshair;touch-action:none;' : ''}">` +
      `<span style="position:absolute;left:8%;right:8%;bottom:26%;border-bottom:1px solid currentColor;opacity:.35;pointer-events:none;"></span>` +
      `<span data-sigh style="position:absolute;left:8%;right:8%;top:76%;text-align:center;line-height:1.3;opacity:.6;pointer-events:none;">${lab}</span>` +
      `<svg data-sigs viewBox="0 0 ${el.w} ${el.h}" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;"><path d="" fill="none" stroke="${ac}" stroke-width="${pen}" stroke-linecap="round" stroke-linejoin="round"/></svg>` +
      (on ? `<style>@media print{[data-sigx]{display:none!important}}</style><button type="button" data-sigx title="${esc(pxt('clear'))}" aria-label="${esc(pxt('clear'))}" style="display:none;position:absolute;right:4px;top:4px;width:28px;height:28px;align-items:center;justify-content:center;padding:0;border:0;border-radius:6px;background:rgba(100,116,139,.18);color:inherit;font:600 18px/1 system-ui,Segoe UI,Arial,sans-serif;cursor:pointer;">×</button>` : '') + '</div>';
  },
  inspector: (e, F) => F.text('Podpowiedź pod linią', 'label', e.label) + F.num('Grubość linii podpisu', 'penW', e.penW ?? 2, { min:1, max:10 }) +
    '<p class="text-[10px] leading-snug text-ink-500">Podpisać się można w Podglądzie i w wyeksportowanym HTML. Z formularzem podpis jest wysyłany jako obrazek PNG; w wiadomości e-mail pojawia się tylko znak ✓. Podpis nie jest zapamiętywany w przeglądarce.</p>',
  accentFields: (e, F) => F.color('Kolor podpisu', 'accent', e.accent)
});

/* tryb Podgląd */
pbSig(() => ui.live);
