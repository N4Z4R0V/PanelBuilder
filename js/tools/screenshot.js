'use strict';
/* =====================================================================
   ZRZUT EKRANU (Screen Capture API – getDisplayMedia)
   Przeglądarka pyta o ekran / okno / kartę; bierzemy jedną klatkę i od razu kończymy przechwytywanie.
   Potem nakładka: zaznacz fragment myszką, Enter / „Wstaw” – zaznaczenie (albo całość), Esc – anuluj.
   Działa w przeglądarkach na komputerze (Chrome, Edge, Firefox, Safari); na telefonach nie ma tego API –
   wtedy podpowiedź: zrzut systemowy (Win+Shift+S) i Ctrl+V.
   ===================================================================== */
const shotSupported = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
const shotWait = ms => new Promise(r => setTimeout(r, ms));

// jedna klatka strumienia → płótno w pełnej rozdzielczości
async function grabFrame(stream) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.srcObject = stream;
  await v.play();
  for (let i = 0; i < 100 && !v.videoWidth; i++) await shotWait(20);
  // pierwsza klatka bywa czarna albo sprzed przełączenia okna – czekamy na dwie świeże (statyczny ekran może nie dawać nowych klatek, stąd limit czasu)
  const fresh = () => Promise.race([new Promise(r => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => r()) : setTimeout(r, 60)), shotWait(250)]);
  await fresh(); await fresh();
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
  c.getContext('2d').drawImage(v, 0, 0);
  v.pause(); v.srcObject = null;
  return c;
}

async function takeScreenshot(delay = 0) {
  if (!shotSupported()) return toast('Ta przeglądarka nie robi zrzutów ekranu – zrób zrzut systemowy (Win+Shift+S) i wklej go Ctrl+V');
  closePops();
  const cc = window.CaptureController ? new CaptureController() : null;
  let stream;
  try {
    // okno wyboru otwiera się od razu na „Cały ekran” (displaySurface), bez karty edytora na liście (selfBrowserSurface) – mniej klikania
    stream = await navigator.mediaDevices.getDisplayMedia({ video:{ displaySurface:'monitor', cursor:'never' }, audio:false, selfBrowserSurface:'exclude', surfaceSwitching:'exclude', systemAudio:'exclude', monitorTypeSurfaces:'include', ...(cc ? { controller:cc } : {}) });
  } catch (e) {
    toast(e && e.name === 'NotAllowedError' ? 'Anulowano zrzut ekranu' : 'Nie udało się zrobić zrzutu ekranu');
    return;
  }
  // Chrome / Edge: bez opóźnienia zostajemy w edytorze (od razu widać nakładkę); z opóźnieniem przechodzimy do wybranego okna lub karty
  try { if (cc && cc.setFocusBehavior) cc.setFocusBehavior(delay > 0 ? 'focus-captured-surface' : 'no-focus-change'); } catch {}
  let c = null;
  try {
    if (delay > 0) { toast('Zrzut za ' + delay + ' s…'); await shotWait(delay * 1000); }
    c = await grabFrame(stream);
  } catch (e) { console.error(e); toast('Nie udało się zrobić zrzutu ekranu'); }
  finally { stream.getTracks().forEach(t => t.stop()); }
  if (c && c.width && c.height) openShotOverlay(c);
}

/* nakładka: podgląd zrzutu i zaznaczanie fragmentu (współrzędne zaznaczenia w pikselach zrzutu) */
let shotClose = null;
function openShotOverlay(c) {
  if (shotClose) shotClose();
  const ov = document.createElement('div'); ov.id = 'shot-ov';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Zrzut ekranu');
  ov.style.cssText = 'position:fixed;inset:0;z-index:400;background:rgba(8,10,14,.94);display:flex;flex-direction:column;user-select:none';
  ov.innerHTML =
    `<div class="flex flex-wrap items-center gap-2 px-4 py-2.5 text-xs text-ink-200" style="flex:none">${ic('screen', 'w-4 h-4')}<span class="font-semibold text-ink-50">Zrzut ekranu</span>` +
    `<span class="text-ink-400">Zaznacz fragment myszką · Enter – wstaw · Esc – anuluj</span><span class="flex-1"></span><span class="text-ink-400" data-shotsize></span>` +
    `<button type="button" class="btn" data-shot="all">Wstaw całość</button><button type="button" class="btn btn-on" data-shot="sel" disabled>Wstaw zaznaczenie</button><button type="button" class="btn" data-shot="cancel">Anuluj</button></div>` +
    `<div data-shotwrap style="flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:0 16px 16px"><div data-shotbox style="position:relative;overflow:hidden;cursor:crosshair;box-shadow:0 0 0 1px #334155,0 10px 40px rgba(0,0,0,.6);touch-action:none"><div data-shotsel style="position:absolute;display:none;outline:1.5px solid #60a5fa;box-shadow:0 0 0 9999px rgba(0,0,0,.55);pointer-events:none"></div></div></div>`;
  document.body.appendChild(ov);
  const wrap = ov.querySelector('[data-shotwrap]'), box = ov.querySelector('[data-shotbox]'), selEl = ov.querySelector('[data-shotsel]'), size = ov.querySelector('[data-shotsize]'), selBtn = ov.querySelector('[data-shot="sel"]');
  c.style.cssText = 'display:block;width:100%;height:100%';
  box.prepend(c);
  let k = 1, sel = null, drag = null;
  const layout = () => {
    const aw = Math.max(50, wrap.clientWidth - 32), ah = Math.max(50, wrap.clientHeight - 16);
    k = Math.min(aw / c.width, ah / c.height, 1);
    box.style.width = Math.round(c.width * k) + 'px'; box.style.height = Math.round(c.height * k) + 'px';
    draw();
  };
  const draw = () => {
    selEl.style.display = sel ? 'block' : 'none';
    if (sel) Object.assign(selEl.style, { left:sel.x * k + 'px', top:sel.y * k + 'px', width:sel.w * k + 'px', height:sel.h * k + 'px' });
    size.textContent = sel ? `${sel.w} × ${sel.h} px` : `${c.width} × ${c.height} px`;
    selBtn.disabled = !sel;
  };
  const at = e => { const r = box.getBoundingClientRect(); return [clamp(Math.round((e.clientX - r.left) / k), 0, c.width), clamp(Math.round((e.clientY - r.top) / k), 0, c.height)]; };
  box.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault(); try { box.setPointerCapture(e.pointerId); } catch {} drag = at(e); sel = null; draw();
  });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const [x, y] = at(e); sel = { x:Math.min(x, drag[0]), y:Math.min(y, drag[1]), w:Math.abs(x - drag[0]), h:Math.abs(y - drag[1]) }; draw();
  });
  const up = () => { if (!drag) return; drag = null; if (sel && (sel.w < 4 || sel.h < 4)) sel = null; draw(); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('dblclick', () => insert(sel));
  const close = () => { removeEventListener('keydown', onKey, true); removeEventListener('resize', layout); ov.remove(); shotClose = null; };
  const insert = async r => {
    close();
    let out = c;
    if (r) { out = document.createElement('canvas'); out.width = r.w; out.height = r.h; out.getContext('2d').drawImage(c, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h); }
    await insertShot(out);
  };
  // dopóki nakładka jest otwarta, klawisze nie trafiają do edytora (Delete, skróty narzędzi…)
  const onKey = e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); insert(sel); }
  };
  ov.addEventListener('click', e => {
    const b = e.target.closest('[data-shot]'); if (!b) return;
    if (b.dataset.shot === 'cancel') close(); else insert(b.dataset.shot === 'sel' ? sel : null);
  });
  addEventListener('keydown', onKey, true); addEventListener('resize', layout);
  shotClose = close;
  layout();
  ov.querySelector('[data-shot="all"]').focus();
}

// wstawia zrzut jako element Obrazek; rozmiar na panelu = rozmiar na ekranie (piksele zrzutu / skala ekranu)
async function insertShot(c) {
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  if (!blob) return toast('Nie udało się zrobić zrzutu ekranu');
  const dpr = window.devicePixelRatio || 1;
  ui.tool = 'select'; ui.region = null;
  await insertImageFile(new File([blob], 'Zrzut ekranu.png', { type:'image/png' }), null, null, { w:Math.max(1, Math.round(c.width / dpr)), h:Math.max(1, Math.round(c.height / dpr)) });
}
