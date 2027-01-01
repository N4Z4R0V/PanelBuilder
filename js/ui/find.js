'use strict';
/* =====================================================================
   ZNAJDŹ I ZAMIEŃ TEKST (Ctrl+F): w bieżącej karcie albo we wszystkich otwartych.
   Pomijane są rzeczy, które zamiana mogłaby zepsuć: identyfikatory, formuły, własny kod HTML i hasło Wi-Fi.
   ===================================================================== */
const FND = { q:'', r:'', cs:false, word:false, all:false, cur:null };
let fndHits = [];
const FND_FIELDS = [['quizTitle', 'Tytuł'], ['quizIntro', 'Wstęp'], ['quizGood', 'Komunikat po ukończeniu lub zaliczeniu'], ['quizPoor', 'Komunikat po niezaliczeniu'], ['clockDone', 'Napis po zakończeniu'], ['chartTitle', 'Tytuł wykresu'], ['chartSeries', 'Nazwy serii'], ['label', 'Tekst'], ['placeholder', 'Podpowiedź (placeholder)'], ['text', 'Wymiar'], ['tol', 'Tolerancja'], ['prefix', 'Prefiks'], ['suffix', 'Sufiks'], ['trendSuffix', 'Jednostka trendu'], ['url', 'Adres strony'],
  ['codeValue', 'Treść kodu'], ['actionUrl', 'Adres odbiorcy'], ['actionSubject', 'Temat wiadomości'], ['okMsg', 'Komunikat po wysłaniu'], ['errMsg', 'Komunikat o błędzie'], ['afterUrl', 'Adres strony „Dziękujemy”'], ['vmsg', 'Własny komunikat błędu'], ['ariaLabel', 'Opis dla czytników ekranu']];
const FND_QR = { text:[['qrText', 'Adres www lub tekst']], tel:[['qrTel', 'Numer telefonu']], wifi:[['qrSsid', 'Nazwa sieci (SSID)']],
  vcard:[['qrName', 'Imię i nazwisko'], ['qrOrg', 'Firma'], ['qrJob', 'Stanowisko'], ['qrPhone', 'Numer telefonu'], ['qrMail', 'Adres e-mail'], ['qrWww', 'Strona www']] };

function fndRe() {
  if (!FND.q) return null;
  const s = FND.q.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&').replace(/[ \u00a0]/g, '[ \\u00a0]');   // spacja znajduje też twardą spację
  return new RegExp(FND.word ? `(?<![\\p{L}\\p{N}_])${s}(?![\\p{L}\\p{N}_])` : s, FND.cs ? 'gu' : 'giu');
}
const fndPlain = (s, re, to) => { let n = 0; const out = s.replace(re, () => { n++; return to; }); return { text:s, n, out }; };
// hipertekst: szukamy w samym tekście (także przez granice pogrubienia itp.), znaczniki zostają; zamiennik przejmuje format pierwszej litery
function fndRich(html, re, to) {
  const body = new DOMParser().parseFromString('<body>' + html, 'text/html').body, seg = []; let text = '';
  const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  while (w.nextNode()) { const n = w.currentNode; if (n.nodeType === 3) { seg.push({ n, at:text.length, len:n.nodeValue.length }); text += n.nodeValue; } else if (n.tagName === 'BR') text += '\n'; }
  const m = [...text.matchAll(re)];
  m.slice().reverse().forEach(x => {   // od końca, żeby wcześniejsze pozycje pozostały aktualne
    const a = x.index, b = a + x[0].length; let put = false;
    seg.forEach(s => {
      const p = Math.max(a, s.at), q = Math.min(b, s.at + s.len); if (p >= q) return;
      s.n.nodeValue = s.n.nodeValue.slice(0, p - s.at) + (put ? '' : to) + s.n.nodeValue.slice(q - s.at); put = true;
    });
  });
  return { text, n:m.length, out:m.length ? cleanHtml(body.innerHTML, 'store') : html };
}
// wykres: tylko nazwy przed dwukropkiem, żeby zamiana nie zmieniła wartości
function fndChart(s, re, to) {
  let n = 0; const names = [];
  const out = s.split('\n').map(l => { const i = l.indexOf(':'), r = fndPlain(i < 0 ? l : l.slice(0, i), re, to.replace(/:/g, ' ')); n += r.n; names.push(r.text); return r.out + (i < 0 ? '' : l.slice(i)); }).join('\n');
  return { text:names.join('\n'), n, out };
}
// quiz: wiersz ze zdjęciem zmienia się tylko w opisie, bo klucz lub adres pliku musi zostać
function fndQuiz(s, re, to) {
  let n = 0; const seen = [], put = x => { const r = fndPlain(x, re, to); n += r.n; seen.push(r.text); return r.out; };
  const out = s.split('\n').map((l, i) => { const m = i && QUIZ_PIC.test(l) ? /^([^|]*\|?)(.*)$/.exec(l) : null; return m ? m[1] + put(m[2]) : put(l); }).join('\n');
  return { text:seen.join('\n'), n, out };
}
function fndScan(t, re, to) {
  const out = [], ly = new Map((t.panel.layers || []).map(l => [l.id, l]));
  const add = (el, key, name, r, set) => { if (r.n) out.push({ id:[t.id, el ? el.id : '', key].join('|'), tab:t, el, name, text:r.text, n:r.n, lock:!!el && (!!el.locked || !!(ly.get(el.layer) || {}).locked), apply:() => set(r.out) }); };
  add(null, 'title', 'Nazwa panelu', fndPlain(String(t.panel.title || ''), re, to), v => { t.panel.title = v; });
  add(null, 'desc', 'Opis strony', fndPlain(String(t.panel.desc || ''), re, to), v => { t.panel.desc = v; });
  add(null, 'notes', 'Notatki', fndPlain(String(t.panel.notes || ''), re, to), v => { t.panel.notes = v; });
  t.elements.forEach(el => {
    (el.type === 'qrcode' ? FND_FIELDS.concat(FND_QR[el.qrKind || 'text'] || []) : FND_FIELDS).forEach(([k, name]) => {
      if (typeof el[k] !== 'string' || !el[k] || (k === 'label' && (el.type === 'image' || (el.type === 'icon' && el.iconName)))) return;   // nazwa pliku zdjęcia i zapasowy znak ikony nie są treścią
      add(el, k, name, k === 'label' && el.type === 'text' && el.rich ? fndRich(el[k], re, to) : k === 'label' && el.type === 'quiz' ? fndQuiz(el[k], re, to) : fndPlain(el[k], re, to), v => { el[k] = v; });
    });
    if (el.type === 'chart' && el.data) add(el, 'data', 'Dane', fndChart(String(el.data), re, to), v => { el.data = v; });
    if (el.type === 'gallery') galList(el).forEach((p, i) => { if (p.cap) add(el, 'g' + i, 'Podpis zdjęcia', fndPlain(p.cap, re, to), v => { p.cap = v; }); });
    if (el.type === 'music') musList(el).forEach((t, i) => { if (t.title) add(el, 'm' + i, 'Tytuł utworu', fndPlain(t.title, re, to), v => { t.title = v; }); });
    if (el.type === 'table' && Array.isArray(el.rows)) el.rows.forEach((row, r) => Array.isArray(row) && row.forEach((c, i) => {
      const s = String(c ?? ''); if (!s.trim().startsWith('=')) add(el, 'c' + r + ',' + i, 'Komórka', fndPlain(s, re, to), v => { row[i] = v; });
    }));
  });
  return out;
}
function fndSearch() {
  const re = fndRe(); stashTab();
  fndHits = re ? tabs.filter(t => FND.all || t.id === activeTab).flatMap(t => fndScan(t, re, FND.r)) : [];
}
// jedna operacja = jeden krok cofania w każdej zmienionej karcie (także tej, której nie widać)
function fndApply(list) {
  const todo = list.filter(h => !h.lock), other = new Set(todo.map(h => h.tab).filter(t => t.id !== activeTab));
  const snap = t => JSON.stringify({ panel:t.panel, elements:t.elements, nextId:t.nextId });
  other.forEach(t => { if (!t.hist.length) { t.hist = [snap(t)]; t.hi = 0; } });
  todo.forEach(h => h.apply());
  other.forEach(t => { t.hist = t.hist.slice(0, t.hi + 1).concat(snap(t)).slice(-100); t.hi = t.hist.length - 1; });
  if (todo.length) { commit(); saveExported = false; autosave(); refresh(); renderTabs(); }
  return todo.reduce((a, h) => a + h.n, 0);
}

const fndBox = () => $('#find-box');
function fndSnip(h) {
  const re = fndRe(); re.lastIndex = 0; const m = re.exec(h.text); if (!m) return '';
  const a = Math.max(0, m.index - 18), e = m.index + m[0].length;
  return (a ? '…' : '') + esc(h.text.slice(a, m.index)) + `<mark class="rounded-sm bg-amber-300 text-black">${esc(m[0])}</mark>` + esc(h.text.slice(e, e + 40)) + (h.text.length > e + 40 ? '…' : '');
}
function fndRender() {
  const b = fndBox(); if (!b) return;
  if (ui.live) return closeFind();
  fndSearch();
  let i = fndHits.findIndex(h => h.id === FND.cur); if (i < 0) FND.cur = null;
  const total = fndHits.reduce((a, h) => a + h.n, 0), lock = fndHits.filter(h => h.lock).length, free = fndHits.length - lock, list = b.querySelector('#find-list');
  b.querySelector('#find-count').textContent = !FND.q ? '' : total ? 'Znaleziono: ' + total : 'Brak wyników';
  b.querySelector('#find-lock').textContent = lock ? 'Zablokowane (zamiana je pomija): ' + lock : '';
  const had = list.contains(document.activeElement), top = list.scrollTop;
  list.innerHTML = fndHits.slice(0, 200).map((h, k) => `<button type="button" data-find="${k}" aria-current="${k === i}" class="flex w-full flex-col gap-0.5 rounded-md px-2 py-1.5 text-left text-xs hover:bg-ink-800 ${k === i ? 'bg-ink-800 ring-1 ring-brand' : ''}">
    <span class="flex w-full items-center gap-1 text-[10px] text-ink-500">${h.lock ? ic('lock', 'w-3 h-3') : ''}<span>${h.el ? esc(TYPES[h.el.type].name) : 'Panel'}</span><span>·</span><span>${h.name}</span>${h.n > 1 ? `<span>× ${h.n}</span>` : ''}${FND.all ? `<span class="ml-auto max-w-[110px] truncate" data-no-i18n>${esc(h.tab.panel.title)}</span>` : ''}</span>
    <span class="w-full truncate text-ink-100" data-no-i18n>${fndSnip(h)}</span></button>`).join('') + (fndHits.length > 200 ? '<p class="p-2 text-[11px] text-ink-500">Pokazano pierwsze 200 miejsc. „Zamień wszystko” obejmuje wszystkie.</p>' : '');
  list.classList.toggle('hidden', !fndHits.length); list.scrollTop = top;
  if (had) { const c = list.querySelector('[aria-current=true]') || list.querySelector('button'); if (c) c.focus({ preventScroll:true }); }
  b.querySelector('[data-find-act=one]').disabled = !(i >= 0 && !fndHits[i].lock);
  b.querySelector('[data-find-act=all]').disabled = !free;
  b.querySelectorAll('[data-find-act=prev], [data-find-act=next]').forEach(x => { x.disabled = !fndHits.length; });
}
function fndGo(k) {
  if (!fndHits.length) return;
  k = (k + fndHits.length) % fndHits.length; const h = fndHits[k]; FND.cur = h.id;
  if (h.tab.id !== activeTab) switchTab(h.tab.id);
  setSel(h.el ? [h.el.id] : []);
  const n = h.el && board.querySelector(`.el[data-id="${h.el.id}"]`);
  if (n) {   // przewijamy tylko wtedy, gdy elementu nie widać albo zasłania go okno wyszukiwania
    const r = n.getBoundingClientRect(), a = area.getBoundingClientRect(), f = fndBox().getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < a.left || cx > a.right || cy < a.top || cy > a.bottom || (cx > f.left && cx < f.right && cy > f.top && cy < f.bottom)) {
      const free = f.left - a.left > 160 ? (a.left + f.left) / 2 : (a.left + a.right) / 2;
      area.scrollLeft += cx - free; area.scrollTop += cy - (free > f.left ? Math.min(a.bottom - 40, (f.bottom + a.bottom) / 2) : (a.top + a.bottom) / 2); drawRulers();
    }
  }
  fndRender();
  const c = fndBox().querySelector('[aria-current=true]'); if (c) c.scrollIntoView({ block:'nearest' });
}
const fndStep = d => { const i = fndHits.findIndex(h => h.id === FND.cur); fndGo(i < 0 ? (d > 0 ? 0 : -1) : i + d); };
function fndOne() {
  fndSearch(); const i = fndHits.findIndex(h => h.id === FND.cur); if (i < 0 || fndHits[i].lock) return;
  const id = fndHits[i].id; fndApply([fndHits[i]]); fndSearch();
  if (fndHits.length) fndGo(fndHits[i] && fndHits[i].id === id ? i + 1 : Math.min(i, fndHits.length - 1)); else fndRender();   // zamiennik może zawierać szukany tekst – wtedy idziemy dalej
}
function fndAll() {
  fndSearch(); const many = new Set(fndHits.filter(h => !h.lock).map(h => h.tab.id)).size > 1, n = fndApply(fndHits);
  if (n) toast(many ? `Zamieniono: ${n} (Ctrl+Z cofa w każdej karcie osobno)` : `Zamieniono: ${n} (Ctrl+Z cofa)`);
  fndRender();
}
function closeFind() { const b = fndBox(); if (b) b.remove(); FND.cur = null; }
function openFind() {
  if (ui.live) return;
  if (!fndBox()) {
    const b = document.createElement('div'), a = area.getBoundingClientRect(), narrow = innerWidth < 640, chk = (k, t) => `<label class="flex cursor-pointer items-center gap-1.5"><input type="checkbox" data-find-opt="${k}" ${FND[k] ? 'checked' : ''}><span>${t}</span></label>`;
    b.id = 'find-box'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Znajdź i zamień');
    b.className = 'fixed z-[120] flex flex-col gap-2 rounded-xl border border-ink-600 bg-ink-900 p-3 text-xs text-ink-200 shadow-2xl';
    const w = Math.min(320, innerWidth - 16); b.style.width = w + 'px'; b.style.left = Math.max(8, Math.min(a.right - w - 16, innerWidth - w - 8)) + 'px'; b.style.top = (narrow ? 8 : a.top + 28) + 'px';   // wąski ekran: okno zasłania paski, a nie panel
    b.innerHTML = `<div class="flex items-center justify-between"><h2 class="text-sm font-bold text-ink-50">Znajdź i zamień</h2><button type="button" class="ib" data-find-act="close" title="Zamknij (Esc)">${ic('x', 'w-4 h-4')}</button></div>
      <input class="field" id="find-q" type="text" autocomplete="off" placeholder="Znajdź" aria-label="Znajdź" value="${esc(FND.q)}">
      <input class="field" id="find-r" type="text" autocomplete="off" placeholder="Zamień na" aria-label="Zamień na" value="${esc(FND.r)}">
      <div class="flex flex-wrap gap-x-4 gap-y-1.5">${chk('cs', 'Wielkość liter')}${chk('word', 'Całe słowa')}${chk('all', 'We wszystkich kartach')}</div>
      <div class="flex items-center gap-1"><span class="flex-1 text-ink-400" id="find-count" role="status"></span><button type="button" class="ib" data-find-act="prev" title="Poprzedni (Shift+Enter)">${ic('chevron', 'w-4 h-4 rotate-180')}</button><button type="button" class="ib" data-find-act="next" title="Następny (Enter)">${ic('chevron', 'w-4 h-4')}</button></div>
      <div class="overflow-y-auto" style="max-height:${narrow ? '64px' : '34vh'}" id="find-list"></div><p class="text-[11px] text-ink-500 empty:hidden" id="find-lock"></p>
      <div class="flex gap-2"><button type="button" class="btn btn-sm flex-1 justify-center" data-find-act="one" title="Zamień w wybranym miejscu i przejdź dalej">Zamień</button><button type="button" class="btn btn-sm flex-1 justify-center" data-find-act="all">Zamień wszystko</button></div>`;
    b.addEventListener('input', e => {
      if (e.target.id === 'find-q') { FND.q = e.target.value; FND.cur = null; } else if (e.target.id === 'find-r') FND.r = e.target.value; else if (e.target.dataset.findOpt) FND[e.target.dataset.findOpt] = e.target.checked;
      fndRender();
    });
    b.addEventListener('click', e => {
      const h = e.target.closest('[data-find]'), c = e.target.closest('[data-find-act]');
      if (h) fndGo(+h.dataset.find); else if (c) ({ close:closeFind, prev:() => fndStep(-1), next:() => fndStep(1), one:fndOne, all:fndAll })[c.dataset.findAct]();
    });
    b.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); closeFind(); return; }
      if (e.key === 'Enter' && /^find-[qr]$/.test(e.target.id)) { e.preventDefault(); if (e.target.id === 'find-r') fndOne(); else fndStep(e.shiftKey ? -1 : 1); }
      if (!e.ctrlKey && !e.metaKey) e.stopPropagation();   // Delete lub litera w oknie nie może usunąć elementu ani zmienić narzędzia
    });
    document.body.appendChild(b);
  }
  fndRender(); const q = $('#find-q'); q.focus(); q.select();
}
// lista ma być aktualna także po cofnięciu, edycji i zmianie karty
const fndRefresh = () => { if (fndBox()) fndRender(); };
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'f' && !ui.live) { e.preventDefault(); openFind(); } }, true);
