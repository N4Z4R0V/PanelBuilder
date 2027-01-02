'use strict';
/* =====================================================================
   STRONA Z KILKU KART: wszystkie karty w jednym pliku HTML, z menu i przyciskami „Przejdź do karty”
   Karty leżą w jednym dokumencie i mają wspólne skrypty, dlatego powtarzające się identyfikatory dostają tu nowe nazwy
   (tylko w eksporcie; projekt w programie się nie zmienia).
   ===================================================================== */
/* przełączanie kart na stronie: menu, przyciski i adres z #nazwą-karty (działa „Wstecz” i link do karty) – trafia do eksportu przez toString */
function pbCards() {
  var C = Array.prototype.slice.call(document.querySelectorAll('.pb-card')), cur = -1, H = [];   // H = skąd ktoś przyszedł i jaką animacją
  function near(n) { return n && n.closest ? C.indexOf(n.closest('.pb-card')) : -1; }
  function find(id) { for (var i = 0; i < C.length; i++) if (C[i].id === id) return i; return -1; }
  function hash() { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ''; } }
  function screen(i) { return C[i].querySelector('.panel-container'); }
  function show(i, fx, back) {
    if (i === cur) return; var first = cur < 0, old = !first && fx ? pbGhost(screen(cur)) : null; cur = i;
    C.forEach(function (c, j) { c.hidden = j !== i; }); if (pbCards.fit) pbCards.fit();
    Array.prototype.forEach.call(document.querySelectorAll('.pb-nav a'), function (a) { if (a.getAttribute('data-pbgo') === C[i].id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (bar) bar.lastChild.textContent = C[i].getAttribute('data-title') || 'Menu';
    document.title = C[i].getAttribute('data-title'); if (!first) window.scrollTo(0, 0);
    if (old) pbSlide(screen(i), old, fx, back);
  }
  /* Menu, które na telefonie nie mieści się w jednym rzędzie, zwija się do paska z nazwą bieżącej karty */
  var nav = document.querySelector('.pb-nav'), bar = nav && nav.querySelector('button'), wide = 0;
  function menu(on) { if (!bar) return; nav.classList.toggle('pb-open', on); bar.setAttribute('aria-expanded', on ? 'true' : 'false'); }
  function fold() {
    if (!nav || wide === window.innerWidth) return; wide = window.innerWidth;   // przewijanie na telefonie zmienia samą wysokość okna
    var L = nav.querySelectorAll('a'); menu(false); nav.classList.remove('pb-fold');
    if (wide < 640 && L[L.length - 1].offsetTop > L[0].offsetTop) nav.classList.add('pb-fold');
    if (pbCards.fit) pbCards.fit();   // menu zmieniło wysokość
  }
  if (bar) {
    bar.addEventListener('click', function () { menu(!nav.classList.contains('pb-open')); });
    document.addEventListener('click', function (e) { if (!bar.contains(e.target)) menu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('pb-open')) { menu(false); bar.focus(); } });
    window.addEventListener('resize', fold); window.addEventListener('load', fold);
  }
  function depth() { try { return (history.state && history.state.pb) || 0; } catch (e) { return 0; } }
  function go(i, fx) { if (i < 0 || i >= C.length || i === cur) return; H.push({ i: cur, fx: fx }); show(i, fx); try { history.pushState({ pb: H.length }, '', '#' + encodeURIComponent(C[i].id)); } catch (e) { } }
  function back() {
    var h = hash(), i = h ? find(h) : 0, d = depth(), p = d < H.length ? H[d] : null; if (i < 0) return;
    if (p) H.length = d; else if (d > H.length) H.push({ i: cur, fx: '' });
    show(i, p && p.i === i ? p.fx : '', true);
  }
  function ret() {   // przycisk „Wstecz”; bez historii przeglądarki (np. w ramce) wystarcza własna lista
    var p = H.length && H[H.length - 1];
    if (p && depth() === H.length) history.back(); else if (p) { H.pop(); show(p.i, p.fx, true); } else go(cur - 1);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pbgo]'), to; if (!b || (b.tagName === 'A' && (e.ctrlKey || e.metaKey || e.shiftKey))) return;   // Ctrl + klik: karta w nowym oknie
    e.preventDefault(); to = b.getAttribute('data-pbgo'); if (to === 'back') ret(); else go(to === 'next' ? cur + 1 : to === 'prev' ? cur - 1 : find(to), b.getAttribute('data-pbfx'));
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.getAttribute && e.target.getAttribute('role') === 'link' && e.target.hasAttribute('data-pbgo')) { e.preventDefault(); e.target.click(); } });
  window.addEventListener('popstate', back); window.addEventListener('hashchange', back);
  pbCards.open = function (n) { go(near(n)); };   // np. karta z błędnie wypełnionym polem
  /* następna karta z listy, na końcu znowu pierwsza; bez nowego wpisu w historii, bo „Wstecz” cofałoby przez cały dzień pokazu */
  pbCards.turn = function (ids) {
    var L = ids.map(find).filter(function (i) { return i >= 0; }), n = L.filter(function (i) { return i > cur; }); if (!L.length) return;
    show(n.length ? n[0] : L[0]); try { history.replaceState(history.state, '', '#' + encodeURIComponent(C[cur].id)); } catch (e) { }
  };
  show(Math.max(0, find(hash()))); fold();
}

/* widoczna karta powiększona albo zmniejszona do całego okna, pod menu; na telefonie (do 639 px) zostaje zwykły układ – trafia do eksportu przez toString */
function pbFull() {
  var root = document.documentElement, nav = document.querySelector('.pb-nav');
  function fit() {
    var b = document.querySelector('.pb-card:not([hidden])>.pb-full'), k = b && b.firstElementChild, n, r, s; if (!k) return;
    k.style.transform = b.style.width = b.style.height = ''; if (window.innerWidth < 640) return;
    n = nav ? Math.ceil(nav.getBoundingClientRect().height) : 0; root.style.setProperty('--pbn', n + 'px');
    r = k.getBoundingClientRect(); s = Math.min(root.clientWidth / r.width, (window.innerHeight - n) / r.height); if (!(s > 0) || !isFinite(s)) return;
    k.style.transform = 'scale(' + s + ')'; b.style.width = Math.floor(r.width * s) + 'px'; b.style.height = Math.floor(r.height * s) + 'px';
  }
  pbCards.fit = function () { fit(); fit(); };   // drugi raz: pasek przewijania mógł zniknąć
  window.addEventListener('resize', pbCards.fit); window.addEventListener('load', pbCards.fit);
}
// karty zapisanej strony na całym ekranie; ustawienie jest wspólne dla wszystkich kart
const siteFull = (list = tabs.map(t => t.id === activeTab ? panel : t.panel)) => list.some(p => p.siteFit === true);

/* karty zmieniają się same co sec sekund, np. na ekranie w recepcji; w = [napis „zatrzymaj”, napis „wznów”] – trafia do eksportu przez toString */
function pbAuto(sec, ids, w) {
  var b = document.querySelector('.pb-auto'), on = true, t = 0, lock = null;
  function arm(s) { clearTimeout(t); if (on) t = setTimeout(next, s * 1000); }
  function hold() { arm(Math.max(sec, 60)); }   // ktoś klika albo pisze: karta nie może mu uciec
  function next() {
    // film albo nagranie gra do końca (zapętlone nigdy by się nie skończyło, a lista muzyki trwałaby godzinę)
    var M = document.querySelectorAll('.pb-card:not([hidden]) video,.pb-card:not([hidden]) audio'), i, z = document.querySelector('[data-pblb]');
    for (i = 0; i < M.length; i++) if (!M[i].paused && !M[i].ended && !M[i].loop && !M[i].closest('[data-pbmus]')) { arm(0.5); return; }
    if (z && z.pbKey) z.pbKey(new KeyboardEvent('keydown', { key: 'Escape' }));   // zdjęcie zostawione w powiększeniu zasłaniałoby kolejne karty
    pbCards.turn(ids); arm(sec);
  }
  function awake() {   // ekran nie gaśnie; przeglądarka sama zdejmuje blokadę, gdy strona jest niewidoczna
    if (!on) { if (lock) lock.release().catch(function () { }); lock = null; return; }
    if (!navigator.wakeLock || document.hidden || (lock && !lock.released)) return;
    navigator.wakeLock.request('screen').then(function (k) { if (on && (!lock || lock.released)) lock = k; else k.release(); }).catch(function () { });
  }
  function face() {
    b.title = w[on ? 0 : 1]; b.setAttribute('aria-label', b.title); b.classList.toggle('pb-off', !on);
    b.querySelector('path').setAttribute('d', on ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z');
  }
  ['pointerdown', 'keydown', 'wheel', 'input'].forEach(function (k) { document.addEventListener(k, hold, { capture: true, passive: true }); });
  window.addEventListener('blur', function () { var a = document.activeElement; if (a && a.tagName === 'IFRAME') hold(); });   // kliknięcia w osadzonej stronie nie docierają tutaj
  document.addEventListener('visibilitychange', awake);
  b.addEventListener('click', function () { on = !on; face(); arm(sec); awake(); });
  face(); arm(sec); awake();
}
// co ile sekund zmieniają się karty zapisanej strony (0 = nie zmieniają się); ustawienie jest wspólne dla wszystkich kart
const siteSec = (list = tabs.map(t => t.id === activeTab ? panel : t.panel)) => list.map(p => +p.siteAuto).find(s => AUTO_SEC.includes(s)) || 0;

/* kopie wszystkich kart z identyfikatorami unikalnymi w całej stronie; names = { stare ID: nowe ID } danej karty */
function siteCards() {
  stashTab();
  const taken = new Set(['pb-project-data', 'next', 'prev', 'back', ...tabs.flatMap(t => t.elements.map(e => e.aiId))]), seen = new Set();
  const free = (s, sep) => { let k = s, n = 2; while (taken.has(k)) k = s + sep + n++; taken.add(k); return k; };
  const slugs = tabs.map((t, i) => free(String(t.panel.title || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'karta-' + (i + 1), '-'));
  return tabs.map((t, i) => {
    const names = {}, before = new Set(seen), P = `k${i + 1}_`, id = v => v ? P + v : v;
    t.elements.forEach(e => { if (!e.aiId) return; if (before.has(e.aiId)) names[e.aiId] = names[e.aiId] || free(e.aiId, '_'); seen.add(e.aiId); });
    const nm = a => names[a] || (/_do$/.test(a) && names[a.slice(0, -3)] ? names[a.slice(0, -3)] + '_do' : a);   // „_do” = koniec zakresu od–do
    const els = JSON.parse(JSON.stringify(t.elements), (k, v) => typeof v === 'string' && v.includes('{') ? v.replace(/\{([^\s{}$]+)(\$?)\}/g, (m, a, s) => `{${nm(a)}${s}}`) : v);
    els.forEach(e => {
      if (e.aiId) e.aiId = nm(e.aiId); if (e.searchBy) e.searchBy = nm(e.searchBy);
      ['id', 'fromId', 'toId', 'tabOf', 'groupId'].forEach(k => { if (e[k]) e[k] = id(e[k]); });
      if (e.an) e.an.forEach(a => { a.id = id(a.id); });
      if (e.ifId && e.ifId !== 'fx') e.ifId = id(e.ifId);
      if (e.actTo) e.actTo = /^g:/.test(e.actTo) ? 'g:' + id(e.actTo.slice(2)) : id(e.actTo);
      if (e.type === 'radio') e.group = id(e.group || 'grupa1');   // ta sama nazwa grupy na dwóch kartach to dwie osobne grupy
      if (e.goTo && !/^(next|prev|back)$/.test(e.goTo)) { const n = tabs.findIndex(x => x.id === e.goTo); e.goTo = slugs[n] || ''; if (n >= 0) e.goTitle = tabs[n].panel.title || ''; }
    });
    return { tab: t, slug: slugs[i], names, panel: t.panel, elements: els };
  });
}
let siteOn = false;   // trwa składanie strony ze wszystkich kart: tylko w niej przejścia mają dokąd prowadzić
function exportSite(live = true) {   // live = false: prezentacja w programie sama zmienia i skaluje karty
  const cards = siteCards(), full = [], keep = { panel, elements }, need = {}, big = live && siteFull(cards.map(c => c.panel)), on = (k, v) => { if (v) need[k] = need[k] || v; };
  let css = '', body = '', images = {}, lang = '', loc = null;
  try {
    siteOn = true;
    cards.forEach((c, i) => {
      ({ panel, elements } = c);
      const mode = phMode(['scale', 'stack'].includes(panel.mobileMode) ? panel.mobileMode : 'fixed'), R = `.pbk${i}`, size = `width:${panel.width}px;height:${phH()}px;`;
      const html = panelContainerHtml(mode);
      css += `\n${R} .panel-container{position:relative;flex:none;${size}background:${safeColor(panel.bgColor, '#fff')};box-shadow:0 8px 24px rgba(0,0,0,.12);border-radius:6px;overflow:hidden}` +
        (mode === 'fixed' ? '' : `\n@media screen and (max-width:639px){${R}{padding:0;background:#fff}${R} .panel-container{box-shadow:none;border-radius:0}}`) + (mode === 'stack' ? '\n' + stackCss(R).join('\n') : '') + phCss(R + ' ') + flowCss(R + ' ') +
        (big && !phDev() && !isGradient(panel.bgColor) ? `\n@media screen and (min-width:640px){${R}{background:${safeColor(panel.bgColor, '#fff')}}}` : '');   // tło karty sięga brzegów ekranu, także gdy ma ona inne proporcje
      body += `<section class="pb-card pbk${i}" id="${esc(c.slug)}" data-title="${esc(panel.title || '')}" aria-label="${esc(panel.title || '')}"${panel.remember === true ? '' : ' data-pbnokeep'}${i ? ' hidden' : ''}>\n` +
        (big ? `<div class="pb-full">${phWrap(fitWrap(mode, html))}</div>` : phWrap(fitWrap(mode, html))) + '\n</section>\n';
      if (!i) lang = panelLoc().slice(0, 2);
      if (elements.some(e => !isOut(e) && inPanel(e))) full.push(c);
      on('fit', mode !== 'fixed'); on('dev', !!phDev()); on('go', elements.some(goIs)); on('slide', elements.some(e => goIs(e) && e.goFx)); on('cal', calNeeded()); on('sig', sigNeeded()); on('vis', visNeeded()); on('cond', condNeeded()); on('media', mediaNeeded()); on('gal', galNeeded()); on('mus', musNeeded()); on('quiz', quizNeeded()); on('clk', clkNeeded()); on('submit', submitNeeded()); on('keep', keepNeeded());
      if (fxNeeded()) { need.fx = true; loc = loc || panelLoc(); }
      Object.assign(images, usedImgs(elements.filter(e => isOut(e) || !inPanel(e)), true));
    });
    panel = { ...cards[0].panel, locale: loc || cards[0].panel.locale };   // zapis liczb w formułach: wg pierwszej karty, która je ma
    const menu = cards.filter(c => c.panel.inMenu !== false), title = cards[0].panel.title || 'panel';
    // same zmieniają się karty z menu; bez menu wszystkie. Puste pomijamy
    const list = menu.length > 1 ? full.filter(c => menu.includes(c)) : full, sec = live && list.length > 1 ? siteSec(cards.map(c => c.panel)) : 0;
    const js = [need.fit && `${pbFitPanel}\npbFitPanel();`, need.cal && calScript(), need.sig && sigInner(), need.fx && fxInner(), need.vis && visInner(!!need.cond), need.media && mediaInner(), need.gal && galleryInner(), need.mus && musicInner(), need.quiz && quizInner(), need.clk && clkInner(), need.submit && submitInner(), need.keep && keepInner(), need.slide && `${pbGhost}\n${pbSlide}`, `${pbCards}\n${big ? `${pbFull}\npbFull();\n` : ''}pbCards();`, sec && `${pbAuto}\npbAuto(${sec}, ${JSON.stringify(list.map(c => c.slug))}, ${JSON.stringify(lang === 'pl' ? ['Zatrzymaj zmianę kart', 'Wznów zmianę kart'] : ['Pause changing pages', 'Resume changing pages'])});`].filter(Boolean);
    const data = JSON.stringify({ v:3, active:cards[0].tab.id, tabs:cards.map(c => ({ id:c.tab.id, panel:noNotes(c.panel), elements:c.tab.elements, nextId:c.tab.nextId, names:c.names })), ...(Object.keys(images).length ? { images } : {}) }).replace(/</g, '\\u003c');
    return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>${pageMeta(cards.map(c => c.panel))}
<link rel="icon" type="image/svg+xml" href="${PB_FAVICON}">${fontTag(cards.flatMap(c => c.elements))}
<style>
body{margin:0;font-family:'Segoe UI',Arial,sans-serif;background:#f0f2f5}
.pb-nav{position:sticky;top:0;left:0;z-index:10000;box-sizing:border-box;max-width:100vw;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.15)}
.pb-nav div{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:8px}
.pb-nav button{display:none;box-sizing:border-box;width:100%;min-height:48px;align-items:center;gap:12px;padding:8px 16px;border:0;background:#fff;color:#0f172a;font:600 16px/1.3 'Segoe UI',Arial,sans-serif;text-align:left;cursor:pointer}
.pb-nav svg{flex:none}
.pb-fold button{display:flex}
.pb-fold div{display:none;position:absolute;left:0;right:0;top:100%;box-sizing:border-box;max-height:calc(100vh - 48px);overflow-y:auto;background:#fff;box-shadow:0 8px 16px rgba(0,0,0,.18)}
.pb-fold.pb-open div{display:block}
.pb-nav.pb-fold a{display:block;padding:12px 14px}
.pb-nav a{padding:8px 14px;border-radius:6px;font-size:15px;line-height:1.3;color:#0f172a;text-decoration:none}
.pb-nav a:hover{background:#e2e8f0}
.pb-nav a[aria-current]{background:#0f172a;color:#fff}
.pb-card{display:flex;justify-content:safe center;box-sizing:border-box;padding:24px 0}
.pb-card[hidden]{display:none}${sec ? '\n.pb-auto{position:fixed;right:12px;bottom:12px;z-index:10001;display:flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border:2px solid #fff;border-radius:50%;background:#0f172a;color:#fff;cursor:pointer;opacity:.35;transition:opacity .2s}\n.pb-auto:hover,.pb-auto:focus-visible,.pb-auto.pb-off{opacity:1}' : ''}${big ? '\n.pb-full{display:flex;align-items:flex-start;flex:none}\n.pb-full>*{transform-origin:0 0}\n@media screen and (min-width:640px){.pb-card{align-items:center;min-height:calc(100vh - var(--pbn,0px));padding:0}.pb-card .pb-full>.panel-container,.pb-card .pb-full>.pb-fit>.panel-container{border-radius:0;box-shadow:none}}\n@media screen and (max-width:639px){.pb-full{display:contents}}\n@media print{.pb-full{display:contents}.pb-full>*{transform:none!important}}' : ''}${need.go ? '\n[data-pbgo]{cursor:pointer}' : ''}${need.dev ? '\n@media screen and (max-width:639px){.pb-nav{display:none}}' : ''}${need.vis ? '\n[data-pbo]{display:none!important}' : ''}${css}
@media print{.pb-nav${sec ? ',.pb-auto' : ''}{display:none}.pb-card,.pb-card[hidden]{display:block;padding:0;break-after:page}${need.dev ? '.pb-dev{width:fit-content}' : ''}.pb-card:last-child{break-after:auto}}
</style>
</head>
<body>
${menu.length > 1 ? `<nav class="pb-nav" aria-label="Menu"><button type="button" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" role="img" aria-label="Menu"><path d="M3 5h14M3 10h14M3 15h14"/></svg><span></span></button><div>${menu.map(c => `<a href="#${encodeURIComponent(c.slug)}" data-pbgo="${esc(c.slug)}">${esc(c.panel.title || c.slug)}</a>`).join('')}</div></nav>\n` : ''}<main class="pb-cards">
${body}</main>${sec ? '\n<button type="button" class="pb-auto"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d=""/></svg></button>' : ''}
${js.map(s => `<script>\n${s}\n<\/script>\n`).join('')}<!-- Metadane PanelBuilder (pozwalają ponownie wczytać ten plik do edytora) -->
<script id="pb-project-data" type="application/json">${data}<\/script>
</body>
</html>`;
  } finally { siteOn = false; panel = keep.panel; elements = keep.elements; }
}

/* Gotowa strona w nowej karcie przeglądarki, bez zapisywania pliku. Kolejne użycie odświeża tę samą kartę.
   Adres blob:, a nie document.write: działa odświeżanie, „Wstecz” i adresy #karta. Wywołuj wprost z kliknięcia, inaczej przeglądarka zablokuje okno. */
let siteUrl = '';
function openSite() {
  let url = '', w = null;
  siteTry = true;
  try { url = URL.createObjectURL(new Blob([tabs.length > 1 ? exportSite() : exportHtml()], { type:'text/html' })); w = window.open(url, 'pb-site'); }
  catch (err) { console.error(err); }
  finally { siteTry = false; }
  if (!w) { if (url) URL.revokeObjectURL(url); toast('Przeglądarka zablokowała nową kartę – zezwól na wyskakujące okna i spróbuj ponownie'); return; }
  if (siteUrl) URL.revokeObjectURL(siteUrl);
  siteUrl = url;
  try { w.focus(); } catch {}
}

/* przycisk „Przejdź do karty”: ustawienia (działanie w Podglądzie: js/widgets/phone.js) */
const goFields = (e, F) => e.action !== 'card' ? '' :
  F.select('Która karta', 'goTo', e.goTo || 'next', goOpts()) + goFxField(e, F) +
  '<p class="text-[10px] leading-snug text-ink-500">Działa w Podglądzie i na stronie ze wszystkich kart („Zapisz” → HTML → „Wszystkie karty – strona z menu”). W eksporcie jednej karty przycisk nic nie robi. W Podglądzie wpisane dane nie przechodzą między kartami – całość sprawdzisz przyciskiem „Otwórz stronę” obok listy kart.</p>';

