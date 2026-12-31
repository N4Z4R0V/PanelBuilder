'use strict';
/* =====================================================================
   GALERIA ZDJĘĆ
   photos = [{ src:'pbimg:klucz', nw, nh, cap }] – pliki leżą tam, gdzie pozostałe zdjęcia. Elementy listy są zawsze podmieniane, a nie zmieniane na miejscu,
   bo pusta lista z ustawień domyślnych jest wspólna dla wszystkich nowych galerii.
   Na stronie i w Podglądzie miniatury są przyciskami, które powiększają zdjęcie. W edytorze, PDF, SVG i na obrazach widać samą siatkę.
   ===================================================================== */
const GAL_PX = 1600, GAL_MAX = 60;   // galeria ma wiele zdjęć, więc każde jest mniejsze niż pojedynczy obrazek
const galList = e => Array.isArray(e.photos) ? e.photos.filter(p => p && p.src) : [];
const galAlt = (p, i, pl) => p.cap || (pl ? 'Zdjęcie ' : 'Photo ') + (i + 1);
const galNeeded = () => elements.some(e => e.type === 'gallery' && !isOut(e) && inPanel(e) && galList(e).length);

/* Powiększanie na stronie i w Podglądzie (toString – bez odwołań do edytora). live = funkcja: czy Podgląd jest włączony. */
function pbGallery(live) {
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-pbpic]'); if (!t || (live && !live())) return;
    var g = t.closest('[data-pbgal]'), L = Array.prototype.slice.call(g.querySelectorAll('[data-pbpic]')), i = L.indexOf(t), D = t.ownerDocument, W = D.defaultView, w = g.getAttribute('data-pbgal').split('|'), sx = null, sy;
    function add(tag, css, to) { var n = D.createElement(tag); n.style.cssText = css; to.appendChild(n); return n; }
    function btn(name, path, css, fn) {
      var b = add('button', 'position:absolute;width:44px;height:44px;margin:0;padding:10px;box-sizing:border-box;border:0;border-radius:50%;background:rgba(0,0,0,.6);color:#fff;cursor:pointer;' + css, box);
      b.type = 'button'; b.title = name; b.setAttribute('aria-label', name); b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;width:24px;height:24px"><path d="' + path + '"/></svg>'; b.onclick = fn; return b;
    }
    // okno trafia wprost do strony, bo wewnątrz zmniejszonego panelu „position:fixed” liczyłoby się od niego
    var box = add('div', 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.92);color:#fff;font:15px/1.4 "Segoe UI",Arial,sans-serif;touch-action:none;outline:none', D.body);
    var im = add('img', 'position:absolute;left:12px;top:12px;width:calc(100% - 24px);height:calc(100% - 76px);max-width:none;max-height:none;object-fit:scale-down;margin:0', box), cap = add('div', 'position:absolute;left:16px;right:16px;bottom:10px;height:44px;display:flex;align-items:center;justify-content:center;gap:12px;text-align:center', box);
    var txt = add('span', 'overflow:hidden;max-height:42px', cap), num = add('span', 'flex:none;opacity:.75;font-size:13px', cap);
    function show(n) { i = (n + L.length) % L.length; var s = L[i].querySelector('img'); im.src = s.src; im.alt = s.alt; txt.textContent = L[i].getAttribute('data-pbpic'); num.textContent = L.length > 1 ? (i + 1) + ' / ' + L.length : ''; }
    function close() { W.removeEventListener('keydown', key, true); box.parentNode.removeChild(box); L[i].focus({ preventScroll: true }); }
    function key(e) {
      e.stopImmediatePropagation(); var k = e.key, b, n;   // strona pod spodem nie reaguje na klawisze
      if (k === 'Escape') close(); else if (k === 'ArrowRight' || k === 'PageDown') show(i + 1); else if (k === 'ArrowLeft' || k === 'PageUp') show(i - 1); else if (k === 'Home') show(0); else if (k === 'End') show(L.length - 1);
      else if (k === 'Tab') { b = Array.prototype.slice.call(box.querySelectorAll('button')); n = b.indexOf(D.activeElement) + (e.shiftKey ? -1 : 1); b[(n + b.length) % b.length].focus(); }
      else return;
      e.preventDefault();
    }
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', g.getAttribute('aria-label') || w[3]); box.setAttribute('data-pblb', ''); box.setAttribute('data-no-i18n', ''); cap.setAttribute('aria-live', 'polite'); box.pbKey = key;
    if (L.length > 1) { btn(w[1], 'M15 5l-7 7 7 7', 'left:12px;top:calc(50% - 54px)', function () { show(i - 1); }); btn(w[2], 'M9 5l7 7-7 7', 'right:12px;top:calc(50% - 54px)', function () { show(i + 1); }); im.style.cursor = 'pointer'; im.onclick = function () { show(i + 1); }; }
    var x = btn(w[0], 'M6 6l12 12M18 6L6 18', 'right:12px;top:12px', close);
    box.addEventListener('click', function (e) { e.stopPropagation(); if (e.target === box) close(); });
    box.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
    box.addEventListener('touchstart', function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; sy = e.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', function (e) { if (sx === null || L.length < 2) return; var c = e.changedTouches[0], d = c.clientX - sx; sx = null; if (Math.abs(d) > 40 && Math.abs(d) > Math.abs(c.clientY - sy)) { e.preventDefault(); show(i + (d < 0 ? 1 : -1)); } });
    W.addEventListener('keydown', key, true); show(i); x.focus({ preventScroll: true });
  });
}
const galleryInner = () => `${pbGallery}\npbGallery();`;
pbGallery(() => ui.live);

PB.register('gallery', {
  name:'Galeria', pl:'Galeria zdjęć z powiększaniem', icon:'gallery', group:'Tekst i media',
  caps:{ text:1, frame:1, editable:false },
  defaults: { w:420, h:280, photos:[], galCols:3, galGap:8, galCap:false, fit:'cover', bgColor:'transparent', textColor:'#334155', fontSize:13, textAlign:'center', borderWidth:0, borderColor:'#cbd5e1', radius:8 },
  acts:['gal'],
  onAction(els, act, p, v) {
    const e = els[0]; if (!e || e.type !== 'gallery') return;
    if (p === 'add') { galPick(e.id); return; }
    const L = [...galList(e)], i = +v; if (!L[i]) return;
    if (p === 'del') L.splice(i, 1); else { const j = p === 'up' ? i - 1 : i + 1; if (!L[j]) return; [L[i], L[j]] = [L[j], L[i]]; }
    e.photos = L; return true;
  },
  render(el, c) {
    const { attrs, common, T, frame, flex, o, live, exp } = c, on = (live || exp) && !o.snap && !o.seal, pl = /^pl/i.test(panelLoc()), L = galList(el), R = Math.max(0, +el.radius || 0);
    if (!L.length) {
      return `<div${attrs} style="${common}${flex}justify-content:center;gap:6px;${frame}${on || o.snap || o.seal ? '' : 'background:#e5e7eb;color:#4b5563;'}font:12px 'Segoe UI',sans-serif;">` + (on || o.snap || o.seal ? '' : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON.gallery}</svg>${PB.i18n.t('Galeria')}`) + '</div>';
    }
    const cols = clamp(Math.round(+el.galCols) || 1, 1, 12), fs = +el.fontSize || 13, fit = el.fit === 'contain' ? 'contain' : 'cover', name = el.ariaLabel || (pl ? 'Galeria zdjęć' : 'Photo gallery');
    const tile = (p, i) => {
      const src = imgSrc(p, exp), box = 'position:relative;display:flex;flex-direction:column;min-width:0;min-height:0;';
      const in1 = `<span style="position:relative;display:block;flex:1 1 0;min-height:0;">${src ? `<img src="${esc(src)}" alt="${esc(galAlt(p, i, pl))}" style="position:absolute;left:0;top:0;display:block;width:100%;height:100%;max-width:none;object-fit:${fit};border-radius:${R}px;">` : ''}</span>` +
        (el.galCap ? `<span${on ? ' aria-hidden="true"' : ''} style="display:block;flex:none;height:${Math.round(fs * 1.4)}px;line-height:${Math.round(fs * 1.4)}px;margin-top:4px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">${esc(p.cap || '')}</span>` : '');
      return on ? `<button type="button" data-pbpic="${esc(p.cap || '')}" style="${box}width:100%;height:100%;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:inherit;cursor:zoom-in;border-radius:${R}px;">${in1}</button>` : `<div style="${box}">${in1}</div>`;
    };
    return `<div${attrs}${on ? ` data-pbgal="${pl ? 'Zamknij|Poprzednie zdjęcie|Następne zdjęcie|Galeria zdjęć' : 'Close|Previous photo|Next photo|Photo gallery'}"` : ''} role="group" aria-label="${esc(name)}" style="${common}${T}${frame}display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:${Math.max(0, +el.galGap || 0)}px;">${L.map(tile).join('')}</div>`;
  },
  inspector(e, F) {
    const L = galList(e), b = (act, i, icon, name, off) => `<button class="ib" data-act="gal:${act}:${i}" title="${name}" aria-label="${name}"${off ? ' disabled' : ''}>${icon === 'trash' ? ic(icon, 'w-3.5 h-3.5') : ic('chevron', 'w-3.5 h-3.5' + (icon === 'up' ? ' rotate-180' : ''))}</button>`;
    return `<button class="btn w-full justify-center" data-act="gal:add" title="Możesz wybrać kilka zdjęć naraz albo upuścić je na galerię">${ic('upload')} Dodaj zdjęcia…</button>` +
      L.map((p, i) => `<div class="flex items-center gap-1.5"><img src="${esc(imgSrc(p))}" alt="" class="h-9 w-9 shrink-0 rounded object-cover"><input class="field min-w-0 flex-1" type="text" data-galcap="${i}" value="${esc(p.cap || '')}" placeholder="Podpis zdjęcia" aria-label="Podpis zdjęcia ${i + 1}">${b('up', i, 'up', 'Wcześniej', !i)}${b('down', i, 'down', 'Później', i === L.length - 1)}${b('del', i, 'trash', 'Usuń zdjęcie')}</div>`).join('') +
      `<div class="grid grid-cols-2 gap-2">${F.num('Kolumny', 'galCols', e.galCols, { min:1, max:12, slider:false })}${F.num('Odstęp (px)', 'galGap', e.galGap, { min:0, max:60, slider:false })}</div>` +
      F.select('Dopasowanie obrazu', 'fit', e.fit, [['cover', 'Wypełnij (przytnij)'], ['contain', 'Zmieść całość']]) + F.check('Pokaż podpisy pod zdjęciami', 'galCap', e.galCap) +
      '<p class="text-[10px] leading-snug text-ink-500">Kliknięcie zdjęcia powiększa je w Podglądzie, prezentacji i na zapisanej stronie. Następne pokazują strzałki lub przesunięcie palcem. W PDF i na obrazach widać całą siatkę.</p>';
  }
});
// podpis: w trakcie pisania zmienia się sam element, a krok cofania powstaje po zakończeniu
const galCapSet = t => { const e = selected()[0], i = +t.dataset.galcap; if (!e || e.type !== 'gallery') return false; e.photos = galList(e).map((p, j) => j === i ? { ...p, cap:t.value } : p); return true; };
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.galcap !== undefined && galCapSet(e.target)) fastRefresh(); });
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.galcap !== undefined && galCapSet(e.target)) commit(); });

/* ---------- wczytywanie: kilka plików naraz, w kolejności nazw ---------- */
async function galAdd(files, id) {
  const pics = [...files].filter(f => /^image\//.test(f.type)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric:true })), room = GAL_MAX - galList(byId(id) || {}).length;
  if (!pics.length) return toast('To nie jest plik obrazu');
  if (pics.length > room) toast('Galeria mieści najwyżej 60 zdjęć');
  const got = [], bad = [];
  for (const f of pics.slice(0, Math.max(0, room))) try { const { url, nw, nh } = await imgRead(f, GAL_PX), key = 'img_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); regImg(key, url); got.push({ src:'pbimg:' + key, nw, nh, cap:'' }); } catch { bad.push(f.name); }
  const e = byId(id); if (!e || !got.length) { if (bad.length) toast('Nie udało się wczytać obrazu'); return; }
  try { await imgStore(got.map(p => p.src.slice(6))); } catch {}   // najpierw baza: autozapis nie zmieściłby wielu zdjęć
  if (!byId(id)) return;
  const x = byId(id); x.photos = [...galList(x), ...got]; commit(); refresh(); toast(bad.length ? 'Części zdjęć nie udało się wczytać' : 'Dodano zdjęcia: ' + got.length);
}
function galPick(id) { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = true; inp.onchange = () => { if (inp.files.length) galAdd(inp.files, id); }; inp.click(); }
const galAt = (p, type = 'gallery') => p && [...elements].reverse().find(e => e.type === type && !isHid(e) && !isLock(e) && p.x >= e.x && p.x <= e.x + e.w && p.y >= e.y && p.y <= e.y + e.h);
