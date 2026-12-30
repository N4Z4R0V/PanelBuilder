'use strict';
/* =====================================================================
   PREZENTACJA: karty jedna po drugiej na pełnym ekranie, jak slajdy

   W ramce działa ta sama strona, którą zapisuje site.js, więc animacje, pola i przyciski „Przejdź do karty” zachowują się jak u odbiorcy.
   Skalowana jest cała ramka: strona w środku ma stałą szerokość i nie dopasowuje się już do okna sama.
   ===================================================================== */
const PRES_CSS = '<style>html,body{background:transparent!important;overflow:hidden!important}.pb-nav{display:none!important}.pb-card{padding:0!important}.pb-card>*{flex-shrink:0!important}.pb-card>.panel-container,.pb-card>.pb-fit>.panel-container{border-radius:0!important;box-shadow:none!important}.pb-dev{box-shadow:none!important}</style>';
const PRES_MIN = 640, PRES_IDLE = 2500;   // od 640 px strona ma układ komputerowy; po 2,5 s bez ruchu chowa się pasek i kursor
let pres = null;   // ramka ma color-scheme:light, bo w ciemnym programie przeglądarka dawałaby pod stroną białe tło zamiast przezroczystego

function openPresent() {
  if (pres) return; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();   // pisany właśnie tekst trafia do pokazu
  stashTab(); const full = tabs.map(t => redUse(t)(() => elements.some(e => !isOut(e) && inPanel(e))));   // puste karty pomijamy
  if (!full.some(Boolean)) return toast('Nie ma czego pokazać – dodaj elementy do karty');
  let html = ''; siteTry = true; try { html = exportSite(); } catch (err) { console.error(err); } finally { siteTry = false; }
  if (!html) return toast('Nie udało się otworzyć prezentacji');
  const box = document.createElement('div'), back = document.activeElement; box.id = 'present'; box.tabIndex = -1; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Prezentacja');
  box.style.cssText = 'position:fixed;inset:0;z-index:400;background:#0b0f17;overflow:hidden;outline:none';
  const b = (k, icon, title) => `<button type="button" class="ib" data-pres="${k}" title="${title}" aria-label="${title}">${ic(icon, 'w-5 h-5')}</button>`;
  box.innerHTML = `<iframe title="Prezentacja" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" style="position:absolute;left:50%;top:50%;width:1280px;height:800px;border:0;background:transparent;color-scheme:light;transform-origin:0 0;visibility:hidden"></iframe>
    <div data-pres-bar class="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-ink-600 bg-ink-900 px-2 py-1 text-ink-100 shadow-2xl transition-opacity">
      <span class="inline-flex rotate-90">${b('prev', 'chevron', 'Poprzednia karta')}</span><span data-pres-num class="min-w-[56px] text-center text-xs tabular-nums" aria-live="polite" data-no-i18n></span><span class="inline-flex -rotate-90">${b('next', 'chevron', 'Następna karta')}</span>${b('close', 'x', 'Zakończ prezentację (Esc)')}</div>`;
  document.body.appendChild(box);
  const f = box.querySelector('iframe'); pres = { box, f, back, full, cur:-1, idle:0, was:false, cards:[] };
  f.onload = () => presReady(); f.srcdoc = html.replace('\npbFitPanel();', '').replace('</head>', () => PRES_CSS + '</head>'); box.focus(); presWake();
  // pełny ekran bywa zablokowany (np. w ramce lub na iPhonie); pokaz działa wtedy w oknie programu
  try { const p = box.requestFullscreen && box.requestFullscreen({ navigationUI:'hide' }); if (p && p.catch) p.catch(() => {}); } catch {}
}
function presReady() {
  const P = pres, d = P && P.f.contentDocument; if (!d || !d.querySelector('.pb-card')) return;
  P.cards = [...d.querySelectorAll('.pb-card')]; const w = P.f.contentWindow;
  w.addEventListener('keydown', presKey, true); w.addEventListener('click', presClick); ['pointermove', 'pointerdown'].forEach(k => w.addEventListener(k, presWake));
  P.seen = new w.MutationObserver(presSync); P.cards.forEach(c => P.seen.observe(c, { attributes:true, attributeFilter:['hidden'] }));   // kartę zmienia też przycisk na samej karcie
  presSync(); if (!P.full[P.cur]) presGo(1); P.f.style.visibility = ''; if (d.fonts && d.fonts.ready) d.fonts.ready.then(presFit);
}
function presSync() {
  const P = pres; if (!P) return; P.cur = P.cards.findIndex(c => !c.hidden);
  const on = P.full.map((v, i) => v ? i : -1).filter(i => i >= 0), at = on.indexOf(P.cur);
  P.box.querySelector('[data-pres-num]').textContent = `${at < 0 ? '–' : at + 1} / ${on.length}`;
  P.box.querySelector('[data-pres=prev]').disabled = P.cur <= on[0]; P.box.querySelector('[data-pres=next]').disabled = P.cur >= on[on.length - 1];
  P.box.style.background = P.cards[P.cur] && P.cards[P.cur].querySelector('.pb-dev') ? '#334155' : '#0b0f17';   // czarna obudowa telefonu ginęłaby na czarnym tle
  presFit();
}
function presFit() {
  const P = pres, c = P && P.cards[P.cur], n = c && c.firstElementChild; if (!n) return;
  const w = n.offsetWidth, h = n.offsetHeight, k = Math.min(innerWidth / w, innerHeight / h), W = Math.max(PRES_MIN, w);
  Object.assign(P.f.style, { width:W + 'px', height:h + 'px', transform:`scale(${k}) translate(-50%,-50%)` });
}
/* przejście przez tę samą drogę co przyciski na stronie, żeby „Wstecz” na karcie znało historię; to = numer karty */
function presShow(to) {
  const P = pres, c = P && P.cards[to]; if (!c || to === P.cur) return;
  const d = P.f.contentDocument, n = d.createElement('i'); n.setAttribute('data-pbgo', c.id); d.body.appendChild(n); n.click(); n.remove(); presSync();
}
function presGo(dir) { const P = pres; if (!P || !P.cards.length) return; let i = P.cur + dir; while (i >= 0 && i < P.full.length && !P.full[i]) i += dir; presShow(i); }
function presEdge(end) { const P = pres; presShow(end ? P.full.lastIndexOf(true) : P.full.indexOf(true)); }
function presWake() {
  const P = pres; if (!P) return; const show = on => { const b = P.box.querySelector('[data-pres-bar]'), d = P.f.contentDocument; b.style.opacity = on ? '1' : '0'; P.box.style.cursor = on ? '' : 'none'; if (d && d.documentElement) d.documentElement.style.cursor = on ? '' : 'none'; };
  clearTimeout(P.idle); show(true); P.idle = setTimeout(() => { if (pres === P && !P.box.querySelector('[data-pres-bar]').contains(document.activeElement)) show(false); }, PRES_IDLE);
}
function presKey(e) {
  if (!pres) return; const k = e.key, t = e.target, tag = t && t.tagName || '', lb = pres.f.contentDocument && pres.f.contentDocument.querySelector('[data-pblb]');
  if (lb) { if (t.ownerDocument === document) lb.pbKey(e); return; }   // powiększone zdjęcie z galerii: klawisze zmieniają zdjęcia, a nie karty
  if (k === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closePresent(); return; }
  if (!pres.f.contentWindow || t.ownerDocument === document) e.stopImmediatePropagation();   // skróty edytora nie działają pod pokazem
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const page = k === 'PageDown' || k === 'PageUp';   // pilot do prezentacji wysyła te klawisze i działa także z pola formularza
  if (!page && (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || t.isContentEditable)) return;
  if ((k === ' ' || k === 'Enter') && t.closest && t.closest('video,audio,button,a,summary,[role],[tabindex="0"]') && t !== pres.box) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) presGo(1);
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) presGo(-1);
  else if (k === 'Home' || k === 'End') presEdge(k === 'End'); else return;
  e.preventDefault();
}
/* klik w puste miejsce karty = dalej; wszystko, co coś robi, ma na stronie kursor dłoni albo jest polem */
function presClick(e) {
  const t = e.target, w = pres && pres.f.contentWindow; if (!w || !t.closest || t.hasAttribute('data-pbgo') || e.defaultPrevented) return;
  if (t.closest('a,button,input,select,textarea,label,summary,canvas,iframe,video,audio,[role=button],[onclick],[data-pbgo],[data-pblb]') || w.getComputedStyle(t).cursor === 'pointer' || String(w.getSelection())) return;
  presGo(1);
}
function closePresent() {
  const P = pres; if (!P) return; pres = null; clearTimeout(P.idle); if (P.seen) P.seen.disconnect();
  if (document.fullscreenElement === P.box) document.exitFullscreen().catch(() => {});
  P.box.remove(); if (P.back && P.back.isConnected && P.back.focus) P.back.focus();
}
window.addEventListener('keydown', presKey, true);
window.addEventListener('resize', presFit);
document.addEventListener('fullscreenchange', () => { if (!pres) return; if (document.fullscreenElement === pres.box) { pres.was = true; presFit(); } else if (pres.was && !document.fullscreenElement) closePresent(); });   // Esc na pełnym ekranie zabiera przeglądarka
document.addEventListener('pointermove', e => { if (pres && pres.box.contains(e.target)) presWake(); });
document.addEventListener('click', e => {
  if (!pres || !pres.box.contains(e.target)) return; const b = e.target.closest('[data-pres]');
  if (!b) { if (e.target === pres.box) presGo(1); return; }
  if (b.dataset.pres === 'close') return closePresent(); presGo(b.dataset.pres === 'next' ? 1 : -1); if (pres) pres.box.focus();
});
