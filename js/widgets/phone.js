'use strict';
/* =====================================================================
   MAKIETY APLIKACJI: ramka telefonu, przewijany ekran z przypiętymi paskami i przejścia między ekranami (kartami)
   Dane panelu (wszystkie opcjonalne):
     frame    – 'ios' | 'android' | 'tablet': obudowa wokół ekranu (Podgląd, strona, obraz)
     screenH  – wysokość ekranu; panel wyższy od ekranu przewija się w środku
     frameImg – false = obraz zapisywany bez ramki, w pełnej wysokości panelu
   Dane elementu: stick – 't' | 'b' (stoi w miejscu przy górze lub dole ekranu), goTo – karta po kliknięciu, goFx – 'push' | 'up' | 'fade'
   pbGhost i pbSlide trafiają też do wyeksportowanego HTML (toString) – muszą zostać samodzielnymi funkcjami globalnymi.
   ===================================================================== */
const PH_FRAMES = { ios:{ pad:12, r:43 }, android:{ pad:10, r:30 }, tablet:{ pad:22, r:16 } };
const PH_BODY = '#0b0b0f';
const phScr = () => +panel.screenH > 0 && +panel.screenH < panel.height;
const phH = () => phScr() ? Math.round(+panel.screenH) : panel.height;   // widoczna wysokość ekranu
/* obudowa: margines, promienie rogów i aparat [x, y, szer., wys.] we współrzędnych ekranu; w poziomie aparat jest z lewej */
function phDev() {
  const f = Object.hasOwn(PH_FRAMES, panel.frame || '') ? PH_FRAMES[panel.frame] : null; if (!f) return null;
  const W = panel.width, H = phH(), r = Math.min(f.r, W / 4, H / 4), land = W > H, side = land ? H : W;
  const cam = side < 280 || panel.frame === 'tablet' ? null : panel.frame === 'ios' ? (land ? [11, (H - 112) / 2, 32, 112] : [(W - 112) / 2, 11, 112, 32]) : land ? [8, (H - 20) / 2, 20, 20] : [(W - 20) / 2, 8, 20, 20];
  return { pad:f.pad, r, R:r + f.pad, cam };
}
const phRect = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const phCam = c => c ? phRect(c[0], c[1], c[2], c[3], Math.min(c[2], c[3]) / 2) : '';

/* ---------- przypięte paski ---------- */
/* Element leżący na przypiętym kontenerze lub oknie stoi razem z nim, więc wystarczy przypiąć tło paska. Zwraca mapę: element → 't' | 'b' */
function phStuck(list) {
  const m = new Map(); if (!phScr()) return m;
  const bases = [];
  list.forEach(e => {
    let s = /^[tb]$/.test(e.stick || '') ? e.stick : '';
    if (!s) { const cx = e.x + e.w / 2, cy = e.y + e.h / 2, b = bases.filter(b => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h).pop(); if (b) s = m.get(b); }
    if (!s) return;
    m.set(e, s); if (['box', 'window'].includes(e.type)) bases.push(e);
  });
  return m;
}
const phY = (e, s) => s === 'b' ? e.y - (panel.height - phH()) : e.y;
// zawartość ekranu na stronie i w Podglądzie: część przewijana, a nad nią przypięte elementy; html(e) zwraca kod elementu
function phScreen(list, stuck, html, extra = '') {
  return `<div data-pbscr tabindex="0" style="position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden auto;scrollbar-width:none"><div data-pbscr style="position:relative;width:${panel.width}px;height:${panel.height}px">\n${list.filter(e => !stuck.has(e)).map(html).join('\n')}\n${extra}</div></div>\n${list.filter(e => stuck.has(e)).map(html).join('\n')}`;
}
// pierwszy ekran do zapisu jako obraz: to, co widać po otwarciu, bez przewijania
function phShot(list) {
  if (!phScr()) return list;
  const S = phStuck(list), H = phH(), out = e => S.has(e) ? { ...e, y:phY(e, S.get(e)) } : e;
  return [...list.filter(e => !S.has(e)), ...list.filter(e => S.has(e))].map(out).filter(e => e.y < H);
}

/* ---------- eksport ---------- */
const phMode = mode => mode === 'stack' && (phScr() || phDev()) ? 'scale' : mode;   // układ jednokolumnowy rozsypałby makietę ekranu
const phFull = () => phScr() ? ' data-full="s"' : phDev() ? ' data-full="1"' : '';
function phWrap(html) {
  const D = phDev(); if (!D) return html;
  return `<div class="pb-dev" style="position:relative;flex:none;padding:${D.pad}px;border-radius:${D.R}px;background:${PH_BODY};box-shadow:0 18px 50px rgba(0,0,0,.28)">${html.replace('class="panel-container"', `class="panel-container" style="border-radius:${D.r}px;box-shadow:none"`)}` +
    `${D.cam ? `<i class="pb-cam" aria-hidden="true" style="position:absolute;left:${D.pad + D.cam[0]}px;top:${D.pad + D.cam[1]}px;width:${D.cam[2]}px;height:${D.cam[3]}px;border-radius:99px;background:${PH_BODY};pointer-events:none"></i>` : ''}</div>`;
}
// na prawdziwym telefonie obudowę daje samo urządzenie
const phCss = (R = '') => (phScr() ? `\n${R}[data-pbscr]::-webkit-scrollbar{display:none}` : '') +
  (phDev() ? `\n@media screen and (max-width:639px){${R}.pb-dev{width:100%;padding:0!important;border-radius:0!important;background:none!important;box-shadow:none!important}${R}.pb-cam{display:none}${R}.pb-dev .panel-container{border-radius:0!important}}` : '');

/* ---------- obraz ---------- */
const phImg = () => panel.frameImg !== false && !!phDev();
async function phCanvas(list, scale, anim) {
  if (!phImg()) return panelCanvas(list, true, scale, anim);
  const D = phDev(), H = phH(), W = panel.width, { c, s } = await panelCanvas(phShot(list), true, scale, anim, H);
  const out = document.createElement('canvas'), g = out.getContext('2d'), p = D.pad;
  out.width = Math.round((W + 2 * p) * s); out.height = Math.round((H + 2 * p) * s); g.scale(s, s);
  g.fillStyle = PH_BODY; g.fill(new Path2D(phRect(0, 0, W + 2 * p, H + 2 * p, D.R)));
  g.translate(p, p); g.save(); g.clip(new Path2D(phRect(0, 0, W, H, D.r))); g.drawImage(c, 0, 0, W, H); g.restore();
  if (D.cam) g.fill(new Path2D(phCam(D.cam)));
  return { c:out, s };
}
function phSvg() {
  if (!phImg()) return panelSvgVector(visibleEls(), true);
  const list = phShot(visibleEls()), keep = panel, D = phDev(), H = phH(), W = panel.width, p = D.pad; let r;
  try { panel = { ...panel, height:H }; r = panelSvgVector(list, true); } finally { panel = keep; }
  const w = W + 2 * p, h = H + 2 * p;
  return { ...r, svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><clipPath id="phclip"><path d="${phRect(p, p, W, H, D.r)}"/></clipPath></defs><path d="${phRect(0, 0, w, h, D.R)}" fill="${PH_BODY}"/><g clip-path="url(#phclip)">${r.svg.replace('<svg ', `<svg x="${p}" y="${p}" `)}</g>${D.cam ? `<path transform="translate(${p} ${p})" d="${phCam(D.cam)}" fill="${PH_BODY}"/>` : ''}</svg>` };
}

/* ---------- płótno ---------- */
let phLive = new Map();   // przypięte elementy bieżącego Podglądu
/* Ramka leży nad płótnem i nie łapie myszy. Podczas edycji zewnętrzny róg jest mniej zaokrąglony, żeby zakrył rogi elementów dosuniętych do krawędzi. */
function phDraw() {
  let n = $('#phone'); const D = phDev(), scr = phScr() && !ui.live, W = panel.width, H = ui.live ? phH() : panel.height, z = ui.zoom;
  board.style.borderRadius = D ? D.r + 'px' : ''; board.style.boxShadow = D ? 'none' : '';
  if (!D && !scr) { if (n) n.remove(); return; }
  if (!n) { board.insertAdjacentHTML('afterend', '<div id="phone" aria-hidden="true"></div>'); n = $('#phone'); }
  const p = D ? D.pad : 0, y = phH();
  n.innerHTML = `<svg style="position:absolute;left:${-p * z}px;top:${-p * z}px;overflow:visible" width="${(W + 2 * p) * z}" height="${(H + 2 * p) * z}" viewBox="${-p} ${-p} ${W + 2 * p} ${H + 2 * p}">` +
    (D ? `<path fill="${PH_BODY}" fill-rule="evenodd" stroke="#52525b" stroke-width="${ui.live ? 0 : 1 / z}" d="${phRect(-p, -p, W + 2 * p, H + 2 * p, ui.live ? D.R : Math.min(D.R, p * 3.4))}${phRect(0, 0, W, H, D.r)}"/>${D.cam ? `<path fill="${PH_BODY}" d="${phCam(D.cam)}"/>` : ''}` : '') +
    (scr ? `<path d="M${-p - 14} ${y}H${W + p + 14}" stroke="#a855f7" stroke-width="${1.5 / z}" stroke-dasharray="${6 / z} ${4 / z}"/>` : '') + '</svg>' +
    (scr ? `<span style="position:absolute;left:${(W + p) * z + 18}px;top:${y * z - 8}px;white-space:nowrap;font-size:11px;line-height:16px;color:#a855f7">Koniec pierwszego ekranu</span>` : '');
}

/* ---------- przejścia między ekranami ---------- */
/* Kopia ekranu na czas animacji. Bez nazw i znaczników pól, żeby formularz i formuły nie widziały jej jako drugiego zestawu danych. */
function pbGhost(n) {
  var g = n.cloneNode(true), cs = window.getComputedStyle(n), a = n.querySelector('[data-pbscr]'), i, s = n.querySelectorAll('select'), t = g.querySelectorAll('select');
  for (i = 0; i < s.length; i++) t[i].selectedIndex = s[i].selectedIndex;
  Array.prototype.forEach.call(g.querySelectorAll('[data-pbo],script,iframe'), function (x) { x.parentNode.removeChild(x); });
  Array.prototype.forEach.call(g.querySelectorAll('*'), function (x) {
    x.removeAttribute('name'); x.removeAttribute('tabindex');
    Array.prototype.slice.call(x.attributes).forEach(function (k) { if (/^data-pb(?!scr)/.test(k.name)) x.removeAttribute(k.name); });
  });
  g.removeAttribute('id');
  g.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;margin:0;overflow:hidden;transform:none;box-shadow:none;border-radius:0;background:' + cs.backgroundImage + ' ' + cs.backgroundColor;
  return { n: g, y: a ? a.scrollTop : 0, w: n.offsetWidth, h: n.offsetHeight };
}
// host = nowy ekran (już pokazany), old = kopia poprzedniego; back odtwarza to samo przejście od tyłu
function pbSlide(host, old, fx, back) {
  if (!host || !host.animate || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var o = { duration: 300, easing: 'cubic-bezier(.3,.7,.2,1)', direction: back ? 'reverse' : 'normal', fill: 'both' }, now = pbGhost(host), box, top, under, a;
  if (Math.abs(now.w - old.w) > 1 || Math.abs(now.h - old.h) > 1) { host.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); return; }   // ekrany różnej wielkości nie nałożą się na siebie
  box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.setAttribute('data-pbghost', '');
  box.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;z-index:2147483000';
  top = back ? old : now; under = back ? now : old;
  box.appendChild(under.n); box.appendChild(top.n); host.appendChild(box);
  [top, under].forEach(function (g) { var s = g.n.querySelector('[data-pbscr]'); if (s) s.scrollTop = g.y; });
  a = top.n.animate(fx === 'fade' ? [{ opacity: 0 }, { opacity: 1 }] : fx === 'up' ? [{ transform: 'translateY(100%)' }, { transform: 'none' }] : [{ transform: 'translateX(100%)' }, { transform: 'none' }], o);
  if (fx === 'push') under.n.animate([{ transform: 'none' }, { transform: 'translateX(-30%)' }], o);
  function end() { if (box.parentNode) box.parentNode.removeChild(box); }
  a.onfinish = end; setTimeout(end, 500);   // animacja w karcie w tle potrafi się nie zakończyć
}

/* ---------- przejście do karty z dowolnego elementu ---------- */
const GO_TYPES = new Set(['box', 'image', 'icon', 'heading', 'text', 'badge', 'kpi', 'chart', 'alert', 'ring', 'progress', 'shape', 'callout', 'step', 'pen', 'qrcode', 'barcode']);
const GO_FX = [['', 'Bez animacji'], ['push', 'Wsunięcie z boku'], ['up', 'Wsunięcie od dołu'], ['fade', 'Przenikanie']];
const goIs = e => e.type === 'button' ? e.action === 'card' && e.goTo !== '' : GO_TYPES.has(e.type) && !!e.goTo;
const goAttr = e => ` data-pbgo="${esc(e.goTo || 'next')}"${GO_FX.some(f => f[0] && f[0] === e.goFx) ? ` data-pbfx="${e.goFx}"` : ''}`;
// element inny niż przycisk zachowuje się jak odnośnik; puste pole klikalne musi mieć nazwę dla czytnika ekranu
const goLink = e => `${goAttr(e)} role="link" tabindex="0"${e.ariaLabel || String(e.label || '').trim() ? '' : ` aria-label="${esc(e.aiNote || goName(e.goTo))}"`}`;
const goName = to => { const t = tabs.find(x => x.id === to); return t ? (t.id === activeTab ? panel : t.panel).title || '' : ({ prev:'‹', back:'‹' })[to] || '›'; };
const goHot = e => e.type === 'box' && goIs(e) && !+e.borderWidth && (!e.bgColor || e.bgColor === 'transparent') && !String(e.label || '').trim();   // niewidoczne pole klikalne: w edytorze dostaje obrys
const goOpts = () => [['next', 'Następna karta'], ['prev', 'Poprzednia karta'], ['back', 'Wstecz (poprzednio oglądana karta)'], ...tabs.map(t => [t.id, (t.id === activeTab ? panel : t.panel).title || 'Bez nazwy'])];
const goFxField = (e, F) => F.select('Animacja przejścia', 'goFx', e.goFx || '', GO_FX);
// zakładka „Akcje”: przejście dla elementów innych niż przycisk
function goActFields(els, F) {
  const l = els.filter(e => GO_TYPES.has(e.type)); if (!l.length) return '';
  const e = l[0];
  return '<div class="group-title">Przejście po kliknięciu</div>' + F.select('Która karta', 'goTo', e.goTo || '', [['', 'Żadna'], ...goOpts()]) +
    (e.goTo ? goFxField(e, F) + '<p class="text-[10px] leading-snug text-ink-500">Działa w Podglądzie i na stronie ze wszystkich kart. „Wstecz” wraca do karty, z której ktoś przyszedł, i odtwarza animację od tyłu.</p>' : '') + '<hr class="my-1 border-ink-700">';
}

/* Podgląd: historia oglądanych kart */
let goLog = [];
function goLive(to, fx) {
  const i = tabs.findIndex(t => t.id === activeTab); let t, back = false;
  if (to === 'back') { while (goLog.length && !t) { const l = goLog.pop(); t = tabs.find(x => x.id === l.id); fx = l.fx; } back = !!t; if (!t) t = tabs[i - 1]; }
  else t = to === 'next' ? tabs[i + 1] : to === 'prev' ? tabs[i - 1] : tabs.find(x => x.id === to);
  if (!t) { toast('Nie ma takiej karty'); return; }
  if (t.id === activeTab) return;
  if (!back) goLog.push({ id:activeTab, fx });
  const old = fx ? pbGhost(board) : null; switchTab(t.id);
  if (phDev() || phScr()) fitZoom();
  if (old) pbSlide(board, old, fx, back);
}
document.addEventListener('click', e => { const b = ui.live && e.target.closest && e.target.closest('#board [data-pbgo]'); if (b) goLive(b.dataset.pbgo, b.dataset.pbfx || ''); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && ui.live && e.target.matches && e.target.matches('#board [data-pbgo][role="link"]')) { e.preventDefault(); e.target.click(); } });
