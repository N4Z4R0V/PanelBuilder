'use strict';
/* PanelBuilder – regulacja pól liczbowych myszą (przeciągnięcie po nazwie pola) */
/* pola liczbowe: przeciągnięcie myszą po nazwie pola (lub z Alt po samym polu) zmienia wartość; Shift = ×10, Ctrl = drobno */
(() => {
  const st = document.createElement('style');
  st.textContent = '.nf > span,.fx-sl .lbl{cursor:ew-resize;user-select:none}';
  document.head.appendChild(st);
  let sc = null;
  document.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const lab = e.target.closest('.nf, .fx-sl'); if (!lab) return;
    const inp = lab.querySelector('input[type="number"]'); if (!inp) return;
    if (!(e.target.closest('span') || e.altKey) || e.target.closest('input[type="range"]')) return;
    e.preventDefault();
    sc = { inp, x:e.clientX, v:parseFloat(inp.value) || 0, step:parseFloat(inp.step) || 1, moved:false };
  }, true);
  document.addEventListener('pointermove', e => {
    if (!sc) return;
    const dx = e.clientX - sc.x; if (!sc.moved && Math.abs(dx) < 3) return; sc.moved = true;
    const k = (e.shiftKey ? 10 : e.ctrlKey ? .1 : 1) * sc.step, i = sc.inp;
    let v = sc.v + Math.round(dx / 4) * k;
    if (i.min !== '') v = Math.max(+i.min, v); if (i.max !== '') v = Math.min(+i.max, v);
    v = +v.toFixed(2); if (String(v) === i.value) return;
    i.value = v; i.dispatchEvent(new Event('input', { bubbles:true }));
  });
  document.addEventListener('pointerup', () => { if (!sc) return; const s = sc; sc = null; if (s.moved) s.inp.dispatchEvent(new Event('change', { bubbles:true })); else s.inp.focus(); });
})();
