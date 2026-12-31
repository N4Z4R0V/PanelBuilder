'use strict';
/* =====================================================================
   ODTWARZACZ MUZYKI
   tracks = [{ src, title, len, size }] – src to adres pliku w internecie albo „pbimg:klucz” (plik zapisany w projekcie, tam gdzie zdjęcia), len = czas w sekundach.
   Lista jest zawsze podmieniana, a nie zmieniana na miejscu, bo pusta lista z ustawień domyślnych jest wspólna dla wszystkich nowych odtwarzaczy.
   Muzyka gra w Podglądzie i na stronie. W edytorze, PDF, SVG i na obrazach widać ten sam wygląd bez działających przycisków.
   ===================================================================== */
const MUS_MAX = 100, MUS_SUM = 100;   // utworów na liście i MB w projekcie: większej strony przeglądarka mogłaby nie zapisać
const musList = e => Array.isArray(e.tracks) ? e.tracks.filter(t => t && t.src) : [];
const musTime = s => s > 0 && Number.isFinite(+s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '';
const musNeeded = () => elements.some(e => e.type === 'music' && !isOut(e) && inPanel(e) && musList(e).length);

/* Odtwarzanie na stronie i w Podglądzie (toString – bez odwołań do edytora). live = funkcja: czy Podgląd jest włączony. */
function pbMusic(live) {
  function list(n, s) { return Array.prototype.slice.call(n.querySelectorAll(s)); }
  function time(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function init(n) {
    var a = n.querySelector('audio'), T = list(n, '[data-pbtrk]'), w = n.getAttribute('data-pbmus').split('|'), cur = 0, hist = [], left = [], bad = 0, url = '', ready = false, seeking = false;
    function q(k) { return n.querySelector('[data-k="' + k + '"]'); }
    function on(k) { return q(k).getAttribute('aria-pressed') === 'true'; }
    function face() {
      var p = !a.paused; q('play').title = p ? w[1] : w[0]; q('play').setAttribute('aria-label', p ? w[1] : w[0]); q('play').querySelector('path').setAttribute('d', p ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z');
    }
    function clock() {
      var d = a.duration, fin = isFinite(d) && d > 0, r = q('seek'); r.disabled = !fin; r.max = fin ? Math.floor(d) : 1; if (!seeking) r.value = fin ? a.currentTime : 0;   // radio internetowe nie ma końca
      r.setAttribute('aria-valuetext', time(a.currentTime)); q('at').textContent = time(seeking ? +r.value : a.currentTime); q('len').textContent = fin ? time(d) : T[cur].getAttribute('data-len') || '';
    }
    function load(i) {
      var s = T[i].getAttribute('data-src'), k, b, u, j; cur = i; ready = true; if (url) URL.revokeObjectURL(url); url = '';
      if (/^data:/.test(s)) try {   // Safari nie odtwarza adresów data:
        k = s.indexOf(','); b = atob(s.slice(k + 1)); u = new Uint8Array(b.length); for (j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
        s = url = URL.createObjectURL(new Blob([u], { type: s.slice(5, k).split(';')[0] }));
      } catch (e) { }
      a.src = s; q('now').textContent = T[i].getAttribute('data-pbtrk');
      T.forEach(function (t, x) { t.style.fontWeight = x === i ? '700' : ''; t.style.color = x === i ? n.getAttribute('data-ac') : ''; if (x === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
      var L = q('list'), t = T[i], y = t.offsetTop - L.offsetTop; if (y < L.scrollTop) L.scrollTop = y; else if (y + t.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = y + t.offsetHeight - L.clientHeight;   // przewija się sama lista, a nie strona
      clock();
    }
    function start() { list(document, 'audio,video').forEach(function (m) { if (m !== a && !m.paused && !m.muted) m.pause(); }); var p = a.play(); if (p && p.catch) p.catch(function () { }); }
    function open(i, back) { if (!back && ready) hist.push(cur); left = left.filter(function (x) { return x !== i; }); load(i); start(); }
    // następny na liście; przy losowaniu każdy utwór gra raz, zanim któryś się powtórzy. auto = poprzedni skończył się sam
    function next(auto) {
      var i = cur + 1;
      if (on('mix')) {
        if (!left.length) { if (auto && !on('loop')) { stop(); return; } left = T.map(function (t, x) { return x; }).filter(function (x) { return x !== cur || T.length === 1; }); }
        i = left[Math.floor(Math.random() * left.length)];
      } else if (i >= T.length) { if (auto && !on('loop')) { stop(); return; } i = 0; }
      open(i);
    }
    function stop() { load(0); hist = []; left = T.map(function (t, x) { return x; }).slice(1); face(); }
    function prev() { if (a.currentTime > 3 || (!hist.length && !cur)) { a.currentTime = 0; clock(); } else if (hist.length) open(hist.pop(), true); else open(cur - 1, true); }
    n.addEventListener('click', function (e) {
      var b = e.target.closest('button'), k; if (!b) return; bad = 0;
      if (b.hasAttribute('data-pbtrk')) { k = T.indexOf(b); if (ready && k === cur) { if (a.paused) start(); else a.pause(); } else open(k); return; }
      k = b.getAttribute('data-k');
      if (k === 'play') { if (!a.paused) a.pause(); else { if (!ready || a.error) load(cur); start(); } }
      else if (k === 'next') next(); else if (k === 'prev') prev();
      else if (k === 'mix' || k === 'loop') { b.setAttribute('aria-pressed', String(!on(k))); b.style.opacity = on(k) ? '1' : '.45'; left = k === 'mix' ? T.map(function (t, x) { return x; }).filter(function (x) { return x !== cur; }) : left; }
    });
    q('seek').addEventListener('input', function () { seeking = true; clock(); });
    q('seek').addEventListener('change', function () { seeking = false; a.currentTime = +this.value; clock(); });
    if (q('vol')) q('vol').addEventListener('input', function () { a.volume = this.value / 100; });
    ['play', 'pause'].forEach(function (k) { a.addEventListener(k, face); }); ['timeupdate', 'loadedmetadata', 'durationchange'].forEach(function (k) { a.addEventListener(k, clock); });
    a.addEventListener('playing', function () { bad = 0; });
    a.addEventListener('ended', function () { next(true); });
    a.addEventListener('error', function () {   // zepsuty link nie zatrzymuje listy, a gdy nie działa żaden, odtwarzacz przestaje próbować
      if (!a.getAttribute('src')) return; T[cur].style.textDecoration = 'line-through'; T[cur].title = w[2]; if (++bad < T.length) next(true); else { q('now').textContent = w[2]; face(); }
    });
    n.pbMus = a; if (+n.getAttribute('data-mix')) { left = T.map(function (t, x) { return x; }); cur = Math.floor(Math.random() * T.length); q('now').textContent = T[cur].getAttribute('data-pbtrk'); left.splice(cur, 1); }
  }
  function tick() {
    if (live && !live()) return;
    list(document, '[data-pbmus]').forEach(function (n) { if (!n.pbMus) init(n); else if (!n.pbMus.paused && !n.hasAttribute('data-pbon') && !n.getClientRects().length) n.pbMus.pause(); });   // inna karta lub zamknięte okno
  }
  document.addEventListener('pointerdown', tick); tick(); setInterval(tick, 400);
}
const musicInner = () => `${pbMusic}\npbMusic();`;
pbMusic(() => ui.live);

/* Podgląd rysuje jedną kartę naraz, a „Graj dalej po przejściu na inną kartę” ma działać jak na stronie: na czas pokazywania innej karty odtwarzacz czeka w ukrytym miejscu.
   Przeniesienie w obrębie strony nie zatrzymuje dźwięku, usunięcie już tak. */
const musBox = Object.assign(document.createElement('div'), { hidden:true }); musBox.setAttribute('data-no-i18n', ''); document.body.append(musBox);
let musTab = '';
const musOff = n => { n.pbMus.pause(); n.remove(); }, musDrop = () => [...musBox.children].forEach(n => { if (!tabs.some(t => t.id === n.pbAt.tab)) musOff(n); });   // zamknięta karta nie gra dalej, także gdy oglądana jest inna
function musHold() {
  const id = n => (n.closest('[data-id]') || { dataset:{} }).dataset.id, all = () => [...board.querySelectorAll('[data-pbmus][data-pbon]')], pos = n => n.querySelector('[data-k="list"]');
  if (ui.live) all().forEach(n => { if (n.pbMus && n.pbMus.getAttribute('src')) { n.pbAt = { tab:musTab, id:id(n), top:pos(n).scrollTop }; musBox.append(n); } });
  return () => {   // po narysowaniu karty: odtwarzacz wraca na swoje miejsce, a po wyjściu z Podglądu, zamknięciu karty lub usunięciu elementu znika
    musTab = ui.live ? activeTab : '';
    [...musBox.children].forEach(n => {
      const at = n.pbAt; if (ui.live && at.tab !== activeTab && tabs.some(t => t.id === at.tab)) return;
      const to = ui.live && at.tab === activeTab && all().find(x => id(x) === at.id); if (to) { to.replaceWith(n); pos(n).scrollTop = at.top; } else musOff(n);
    });
  };
}

const MUS_IC = { play:'M8 5v14l11-7z', prev:'M6 5h2.5v14H6zM19 5v14l-9.5-7z', next:'M15.5 5H18v14h-2.5zM5 5v14l9.5-7z' };
const MUS_LN = { mix:'M3 7h3.5c5 0 5.5 10 10.5 10H21M3 17h3.500c1.8 0 3-1.3 4-3M13.5 9.500C14.4 8 15.5 7 17 7h4M18 4l3 3-3 3M18 14l3 3-3 3', loop:'M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3', vol:'M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11' };

PB.register('music', {
  name:'Odtwarzacz muzyki', pl:'Odtwarzacz muzyki z listą utworów (linki, pliki lub folder)', icon:'music', group:'Tekst i media',
  caps:{ text:1, frame:1, accent:1, editable:false },
  defaults: { w:340, h:320, tracks:[], label:'', musShow:true, musLoop:true, musMix:false, musKeep:false, bgColor:'#ffffff', textColor:'#1f2937', fontSize:14, borderWidth:1, borderColor:'#cbd5e1', radius:12, accent:'#2563eb' },
  acts:['mus'],
  onAction(els, act, p, v) {
    const e = els[0]; if (!e || e.type !== 'music') return;
    if (p === 'file' || p === 'dir') { musPick(e.id, p === 'dir'); return; }
    if (p === 'url') { musUrls(e.id); return; }
    if (p === 'clear') { e.tracks = []; return true; }
    const L = [...musList(e)], i = +v; if (!L[i]) return;
    if (p === 'del') L.splice(i, 1); else { const j = p === 'up' ? i - 1 : i + 1; if (!L[j]) return; [L[i], L[j]] = [L[j], L[i]]; }
    e.tracks = L; return true;
  },
  render(el, c) {
    const { attrs, common, T, frame, flex, bc, ac, o, live, exp } = c, on = (live || exp) && !o.snap && !o.seal, pl = /^pl/i.test(panelLoc()), L = musList(el), tc = safeColor(el.textColor, '#1f2937');
    if (!L.length) return `<div${attrs} style="${common}${flex}justify-content:center;gap:6px;${frame}${on || o.snap || o.seal ? '' : 'background:#e5e7eb;color:#4b5563;'}font:12px 'Segoe UI',sans-serif;">` + (on || o.snap || o.seal ? '' : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON.music}</svg>${PB.i18n.t('Odtwarzacz muzyki')}`) + '</div>';
    const W = pl ? ['Odtwórz', 'Pauza', 'Nie udało się odtworzyć', 'Poprzedni utwór', 'Następny utwór', 'Losowa kolejność', 'Powtarzaj listę', 'Głośność', 'Miejsce w utworze', 'Odtwarzacz muzyki'] : ['Play', 'Pause', 'Could not be played', 'Previous track', 'Next track', 'Shuffle', 'Repeat list', 'Volume', 'Position in track', 'Music player'];
    const cut = 'min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;', fs = +el.fontSize || 14, small = Math.max(10, fs - 2);
    const icon = (k, col, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" ${MUS_LN[k] ? `fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"` : `fill="${col}"`} aria-hidden="true" style="display:block;flex:none;"><path d="${MUS_LN[k] || MUS_IC[k]}"/></svg>`;
    const btn = (k, name, down) => {
      const big = k === 'play', s = `display:flex;align-items:center;justify-content:center;flex:none;width:${big ? 44 : 34}px;height:${big ? 44 : 34}px;margin:0;padding:0;border:0;border-radius:50%;background:${big ? ac : 'none'};${down === false ? 'opacity:.45;' : ''}`, g = icon(k, big ? '#ffffff' : down === undefined ? tc : ac, big ? 24 : down === undefined ? 22 : 18);
      return on ? `<button type="button" data-k="${k}" title="${name}" aria-label="${name}"${down === undefined ? '' : ` aria-pressed="${down}"`} style="${s}cursor:pointer;">${g}</button>` : `<span style="${s}">${g}</span>`;
    };
    const bar = (k, name, max, val, css) => on ? `<input type="range" data-k="${k}" min="0" max="${max}" value="${val}" step="1" aria-label="${name}" style="${css}min-width:0;height:16px;margin:0;accent-color:${ac};cursor:pointer;">`
      : `<span style="${css}position:relative;display:block;height:4px;border-radius:2px;background:#cbd5e1;"><span style="position:absolute;left:0;top:0;height:4px;width:${val / max * 100}%;border-radius:2px;background:${ac};"></span></span>`;
    const row = (t, i) => {
      const s = `display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;margin:0;padding:6px 4px;border:0;${i ? `border-top:1px solid ${bc};` : ''}background:none;text-align:left;`, time = musTime(t.len);
      const body = `<span style="flex:none;min-width:20px;text-align:right;opacity:.6;font-size:${small}px;">${i + 1}</span><span style="flex:1;${cut}">${esc(t.title || W[9])}</span><span style="flex:none;opacity:.6;font-size:${small}px;">${time}</span>`;
      return on ? `<button type="button" data-pbtrk="${esc(t.title || '')}" data-len="${time}" data-src="${esc(imgSrc(t, exp))}" style="${s}color:inherit;font:inherit;cursor:pointer;">${body}</button>` : `<div style="${s}">${body}</div>`;
    };
    return `<div${attrs}${on ? ` data-pbmus="${W.slice(0, 3).join('|')}" data-ac="${ac}"${el.musMix ? ' data-mix="1"' : ''}${el.musKeep ? ' data-pbon' : ''}` : ''} role="group" aria-label="${esc(el.ariaLabel || el.label || W[9])}" style="${common}${T}${frame}display:flex;flex-direction:column;gap:8px;box-sizing:border-box;padding:12px;overflow:hidden;">` +
      (on ? '<audio preload="none"></audio>' : '') +
      (el.label ? `<div style="flex:none;opacity:.7;font-size:${small}px;${cut}">${esc(el.label)}</div>` : '') +
      `<div${on ? ' data-k="now" aria-live="polite"' : ''} style="flex:none;font-weight:700;font-size:${fs + 2}px;${cut}">${esc(L[0].title || W[9])}</div>` +
      `<div style="flex:none;display:flex;align-items:center;gap:8px;font-size:${small}px;"><span${on ? ' data-k="at"' : ''} style="flex:none;min-width:30px;">0:00</span>${bar('seek', W[8], 100, 0, 'flex:1;')}<span${on ? ' data-k="len"' : ''} style="flex:none;min-width:30px;text-align:right;">${musTime(L[0].len)}</span></div>` +
      `<div style="flex:none;display:flex;align-items:center;justify-content:center;gap:6px;">${btn('mix', W[5], !!el.musMix)}${btn('prev', W[3])}${btn('play', W[0])}${btn('next', W[4])}${btn('loop', W[6], el.musLoop !== false)}${el.w >= 300 ? `<span style="flex:none;display:flex;align-items:center;gap:4px;margin-left:8px;">${icon('vol', tc, 18)}${bar('vol', W[7], 100, 100, 'width:56px;')}</span>` : ''}</div>` +
      `<div${on ? ' data-k="list"' : ''} style="${el.musShow === false ? 'display:none;' : ''}flex:1 1 0;min-height:0;overflow:${on ? 'auto' : 'hidden'};">${L.map(row).join('')}</div></div>`;
  },
  inspector(e, F) {
    const L = musList(e), b = (act, i, icon, name, off) => `<button class="ib" data-act="mus:${act}:${i}" title="${name}" aria-label="${name}"${off ? ' disabled' : ''}>${icon === 'trash' ? ic(icon, 'w-3.5 h-3.5') : ic('chevron', 'w-3.5 h-3.5' + (icon === 'up' ? ' rotate-180' : ''))}</button>`, tip = s => `<p class="text-[10px] leading-snug text-ink-500">${s}</p>`, sum = L.reduce((s, t) => s + (t.size || 0), 0);
    return `<div class="flex gap-2"><button class="btn flex-1 justify-center" data-act="mus:file" title="MP3, M4A, WAV, OGG lub FLAC, do 20 MB każdy. Możesz wybrać kilka plików naraz albo upuścić je na odtwarzacz.">${ic('upload')} Dodaj pliki…</button><button class="btn flex-1 justify-center" data-act="mus:dir" title="Dodaje wszystkie nagrania z wybranego folderu, w kolejności nazw">${ic('folder')} Dodaj folder…</button></div>` +
      `<label class="fld"><span class="lbl">Linki do utworów</span><textarea class="field" rows="2" data-musurls data-no-i18n placeholder="https://…/song.mp3" spellcheck="false"></textarea></label><button class="btn w-full justify-center" data-act="mus:url">${ic('link')} Dodaj linki</button>` +
      tip('Link musi prowadzić wprost do pliku z muzyką lub radia internetowego. Kilka linków wpisz jeden pod drugim. YouTube wstawisz elementem „Wideo i dźwięk”.') +
      F.text('Nazwa listy', 'label', e.label) +
      (L.length ? `<div class="flex items-center justify-between gap-2 text-[11px] text-ink-400"><span><span>Utwory na liście:</span> <span data-no-i18n>${L.length}${sum ? ' (' + medSize(sum) + ')' : ''}</span></span><button class="btn btn-sm" data-act="mus:clear">Wyczyść listę</button></div>` : '') +
      L.map((t, i) => `<div class="flex items-center gap-1.5"><span class="w-5 shrink-0 text-right text-[11px] text-ink-500" data-no-i18n>${i + 1}</span><input class="field min-w-0 flex-1" type="text" data-mustrk="${i}" value="${esc(t.title || '')}" placeholder="Tytuł utworu" aria-label="Tytuł utworu ${i + 1}">${b('up', i, 'up', 'Wcześniej', !i)}${b('down', i, 'down', 'Później', i === L.length - 1)}${b('del', i, 'trash', 'Usuń utwór')}</div>`).join('') +
      F.check('Pokaż listę utworów', 'musShow', e.musShow !== false) + F.check('Powtarzaj listę', 'musLoop', e.musLoop !== false) + F.check('Losowa kolejność', 'musMix', e.musMix) + F.check('Graj dalej po przejściu na inną kartę', 'musKeep', e.musKeep) +
      tip('Muzyka gra w Podglądzie, prezentacji i na zapisanej stronie, po naciśnięciu przycisku. Pliki są zapisywane w projekcie (razem do 100 MB) i działają bez internetu.');
  },
  accentFields: (e, F) => F.color('Kolor akcentu', 'accent', e.accent)
});
// tytuł: w trakcie pisania zmienia się sam element, a krok cofania powstaje po zakończeniu
const musTitleSet = t => { const e = selected()[0], i = +t.dataset.mustrk; if (!e || e.type !== 'music') return false; e.tracks = musList(e).map((x, j) => j === i ? { ...x, title:t.value } : x); return true; };
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.mustrk !== undefined && musTitleSet(e.target)) fastRefresh(); });
document.addEventListener('change', e => { if (e.target.dataset && e.target.dataset.mustrk !== undefined && musTitleSet(e.target)) commit(); });

/* ---------- dodawanie utworów ---------- */
const musTitle = s => String(s).replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_/g, ' ').replace(/^\s*\d{1,3}\s*[.-]\s*(?=\S)/, '').trim();   // „01 - Tytuł.mp3” to „Tytuł”
/* czas nagrania w sekundach (0 = nieznany, np. radio) albo null, gdy przeglądarka go nie odtworzy */
const musProbe = (url, ms) => new Promise(ok => {
  const a = document.createElement('audio'), end = v => { clearTimeout(t); a.onerror = a.onloadedmetadata = null; a.removeAttribute('src'); a.load(); ok(v); }, t = setTimeout(() => end(null), ms);
  a.preload = 'metadata'; a.onerror = () => end(null); a.onloadedmetadata = () => end(Number.isFinite(a.duration) ? Math.round(a.duration) : 0); a.src = url;
});
function musPush(id, got) { const e = byId(id); if (!e || e.type !== 'music' || !got.length) return false; e.tracks = [...musList(e), ...got].slice(0, MUS_MAX); commit(); refresh(); return true; }
async function musAdd(files, id) {
  const all = [...files].filter(f => /^audio/.test(medType(f))).sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, undefined, { numeric:true }));
  if (!all.length) return toast('Nie ma tu plików z muzyką');
  const had = musList(byId(id) || {}), got = []; let sum = had.reduce((s, t) => s + (t.size || 0), 0), big = 0, bad = 0; toast('Wczytywanie utworów…');
  for (const f of all) {
    if (f.size > MED_MAX * 1048576 || sum + f.size > MUS_SUM * 1048576 || had.length + got.length >= MUS_MAX) { big++; continue; }
    const mime = medType(f), url = URL.createObjectURL(f.type === mime ? f : new Blob([f], { type:mime })); let len = null; try { len = await musProbe(url, 15000); } finally { URL.revokeObjectURL(url); }
    if (len === null) { bad++; continue; }
    try {
      const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(f); }), key = medKey('med');
      regImg(key, `data:${mime};base64,` + data.slice(data.indexOf(',') + 1)); try { await imgStore([key]); } catch {}   // najpierw baza: autozapis nie zmieściłby muzyki
      got.push({ src:'pbimg:' + key, title:musTitle(f.name), len, size:f.size }); sum += f.size;
    } catch (err) { console.error(err); bad++; }
  }
  const ok = musPush(id, got);
  if (big) toast('Pominięto utwory ponad limit: ' + big + ' (20 MB na plik, 100 MB i 100 utworów na listę)'); else if (bad) toast('Nie udało się wczytać utworów: ' + bad); else if (ok) toast('Dodano utwory: ' + got.length);
}
async function musUrls(id) {
  const box = document.querySelector('[data-musurls]'), all = box ? box.value.split(/\s+/).filter(Boolean) : []; if (!all.length) { if (box) box.focus(); return toast('Wklej link do pliku z muzyką'); }
  const urls = all.filter(u => safeUrl(u) && !['embed', 'bad'].includes(medSrc({ src:u }).k)); if (!urls.length) return toast('To nie jest link do pliku z muzyką. YouTube wstawisz elementem „Wideo i dźwięk”.');
  toast('Sprawdzanie linków…'); const lens = await Promise.all(urls.map(u => musProbe(safeUrl(u), 8000))), name = u => { let s = u.split(/[?#]/)[0].replace(/\/+$/, '').split('/').pop(); try { s = decodeURIComponent(s); } catch {} return musTitle(s) || u; };
  if (!musPush(id, urls.map((u, i) => ({ src:u, title:name(u), len:lens[i] || 0 })))) return;
  const off = lens.filter(v => v === null).length; toast(off ? 'Dodano, ale te linki teraz nie działają: ' + off : all.length > urls.length ? 'Dodano tylko linki do plików z muzyką' : 'Dodano utwory: ' + urls.length);
}
function musPick(id, dir) { const inp = document.createElement('input'); inp.type = 'file'; if (dir) inp.webkitdirectory = true; else { inp.accept = 'audio/*,' + Object.keys(MED_MIME).filter(k => /^audio/.test(MED_MIME[k])).map(k => '.' + k).join(','); inp.multiple = true; } inp.onchange = () => { if (inp.files.length) musAdd(inp.files, id); }; inp.click(); }
