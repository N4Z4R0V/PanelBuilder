'use strict';
/* =====================================================================
   KOPIE ZAPASOWE PROJEKTU: autozapis pamięta tylko ostatni stan, a tu zostają wcześniejsze – z ostatniej godziny, doby i dwóch tygodni.
   Kopie leżą w osobnej bazie IndexedDB: „meta” to krótkie opisy do listy, „data” to treść kart. Zdjęcia nie są powielane – kopia trzyma ich klucze,
   a sprzątanie zdjęć (imgBoot) omija te, z których korzysta jakaś kopia.
   ===================================================================== */
const BAK_DB = 'panelbuilder-backups' + (window.name === 'pbtest' ? '-test' : ''), BAK_EVERY = 10 * 60e3, BAK_HOUR = 36e5, BAK_DAY = 24 * BAK_HOUR, BAK_DAYS = 14;
const BAK_MAX = 60, BAK_SIZE = 40e6;   // łączny rozmiar w znakach; najstarsze odpadają pierwsze
let bakDbP = null, bakLast = null, bakFirst = true;   // bakFirst: pierwsza kopia po starcie nie czeka, bo zachowuje stan z poprzedniego razu

function bakDb(mode, fn) {
  if (!bakDbP) {
    bakDbP = new Promise((ok, no) => {
      const r = indexedDB.open(BAK_DB, 1); r.onupgradeneeded = () => { r.result.createObjectStore('meta'); r.result.createObjectStore('data'); }; r.onerror = () => no(r.error);
      r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); bakDbP = null; }; db.onclose = () => { bakDbP = null; }; ok(db); };
    });
    bakDbP.catch(() => { bakDbP = null; });
  }
  return bakDbP.then(db => new Promise((ok, no) => { const tx = db.transaction(['meta', 'data'], mode), q = fn(tx.objectStore('meta'), tx.objectStore('data')); tx.oncomplete = () => ok(q && q.result); tx.onabort = tx.onerror = () => no(tx.error); }));
}
const bakReset = () => new Promise(ok => { try { const r = indexedDB.deleteDatabase(BAK_DB); r.onsuccess = r.onerror = r.onblocked = ok; } catch { ok(); } setTimeout(ok, 1000); });
const bakList = async () => (await bakDb('readonly', m => m.getAll())).sort((a, b) => b.t - a.t);
// klucze zdjęć używanych w kopiach; null = nie wiadomo, więc nie wolno niczego sprzątać
const bakImgs = () => bakList().then(l => l.flatMap(m => m.imgs || []), () => null);

/* Które kopie usunąć: z ostatniej godziny zostają wszystkie, z doby jedna na godzinę, starsze jedna na dzień; po 14 dniach żadna. l od najnowszej. */
function bakOld(l, now) {
  const seen = new Set(); let n = 0, size = 0;
  return l.filter(m => {
    const age = now - m.t, d = new Date(m.t), key = age < BAK_HOUR ? 'x' + m.id : age < BAK_DAY ? 'h' + Math.floor(m.t / BAK_HOUR) : 'd' + d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
    if (age > BAK_DAYS * BAK_DAY || seen.has(key) || n >= BAK_MAX || (n && size + m.size > BAK_SIZE)) return true;
    seen.add(key); n++; size += m.size; return false;
  });
}
/* Wołane po każdym udanym autozapisie oraz (now) przed zamknięciem lub zastąpieniem kart. Treść zbieramy od razu, bo za chwilę może być inna. */
async function bakTick(now) {
  if (winState === 'off' || (!now && !bakFirst && bakLast && Date.now() - bakLast.t < BAK_EVERY)) return false;
  stashTab(); const els = tabs.reduce((n, t) => n + t.elements.length, 0); if (!els) return false;
  const list = tabs.map(t => ({ id:t.id, panel:t.panel, elements:t.elements, nextId:t.nextId })), body = JSON.stringify(list), sum = fileSum(body), images = usedImgs(tabs.flatMap(t => t.elements));
  Object.keys(images).forEach(k => { if (imgSaved.has(k)) delete images[k]; });   // zdjęcia, których baza jeszcze nie ma, muszą trafić do samej kopii
  const s = JSON.stringify({ v:3, active:activeTab, tabs:list, images }), t = Date.now(), id = t.toString(36) + Math.random().toString(36).slice(2, 5);
  const meta = { id, t, sum, els, size:s.length, names:tabs.map(x => x.panel.title || ''), imgs:imgKeys(tabs.flatMap(x => x.elements)) };
  try {
    if (!bakLast) bakLast = (await bakList())[0] || null;
    bakFirst = false; if (bakLast && bakLast.sum === sum) { bakLast.t = t; return false; }   // nic się nie zmieniło; liczymy czas od nowa
    bakLast = { t, sum }; await bakDb('readwrite', (m, d) => { m.put(meta, id); d.put(s, id); });
    const old = bakOld(await bakList(), t); if (old.length) await bakDb('readwrite', (m, d) => { old.forEach(o => { m.delete(o.id); d.delete(o.id); }); });
    return true;
  } catch (err) { pbWarn('bakTick', err); return false; }
}

/* ---------- okno z kopiami ---------- */
function bakDay(t) {
  const d = new Date(t), k = x => x.getFullYear() * 400 + x.getMonth() * 32 + x.getDate(), y = new Date(); y.setDate(y.getDate() - 1);
  return k(d) === k(new Date()) ? PB.i18n.t('Dzisiaj') : k(d) === k(y) ? PB.i18n.t('Wczoraj') : d.toLocaleDateString(PB.i18n.lang, { weekday:'long', day:'numeric', month:'long' });
}
async function openBackups() {
  if ($('#bak-modal')) return;
  await bakTick(true);   // bieżący stan też ma być na liście, żeby było do czego wrócić
  let l = []; try { l = await bakList(); } catch (err) { pbWarn('openBackups', err); }
  const back = document.activeElement, m = document.createElement('div'); m.id = 'bak-modal'; m.className = 'fixed inset-0 z-[190] flex items-center justify-center bg-black/60 p-4';
  let cur = null, data = null, day = '';
  const time = t => new Date(t).toLocaleTimeString(PB.i18n.lang, { hour:'2-digit', minute:'2-digit' });
  const rows = l.map(b => {
    const d = bakDay(b.t), head = d === day ? '' : `<div class="group-title !mt-2 first-letter:uppercase" data-no-i18n>${esc(d)}</div>`; day = d;
    return head + `<button type="button" role="option" aria-selected="false" data-bak="${b.id}" class="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-200 hover:bg-ink-800 aria-selected:bg-ink-700 aria-selected:text-ink-50"><span class="shrink-0 font-semibold tabular-nums" data-no-i18n>${time(b.t)}</span><span class="min-w-0 flex-1 truncate text-ink-400" data-no-i18n>${esc(b.names.join(', '))}</span></button>`;
  }).join('');
  m.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="bak-t" class="flex h-[560px] max-h-[92vh] w-[820px] max-w-full flex-col rounded-xl border border-ink-600 bg-ink-900 shadow-2xl">
    <div class="flex items-center justify-between border-b border-ink-700 px-4 py-3"><h2 id="bak-t" class="text-sm font-bold text-ink-50">Kopie zapasowe</h2><button type="button" class="ib" data-bakx title="Zamknij (Esc)" aria-label="Zamknij">${ic('x', 'w-4 h-4')}</button></div>
    <div class="flex min-h-0 flex-1 flex-col sm:flex-row"><div role="listbox" aria-label="Kopie zapasowe" class="max-h-[34%] shrink-0 overflow-y-auto border-b border-ink-700 p-2 sm:max-h-none sm:w-64 sm:border-b-0 sm:border-r">${rows || '<p class="p-2 text-xs text-ink-400">Nie ma jeszcze żadnej kopii. Pierwsza powstanie, gdy dodasz coś do panelu.</p>'}</div>
      <div class="min-h-0 min-w-0 flex-1 overflow-y-auto p-4" id="bak-view" aria-live="polite"></div></div>
    <div class="flex flex-wrap items-center gap-2 border-t border-ink-700 px-4 py-3"><p class="min-w-[180px] flex-1 text-[11px] leading-snug text-ink-500">Kopie powstają same co 10 minut pracy i zostają w tej przeglądarce do 14 dni.</p>
      ${l.length ? '<button type="button" class="btn btn-danger" data-bakoff>Usuń wszystkie kopie</button><button type="button" class="btn" data-bakadd title="Otwiera karty z kopii obok obecnych">Dodaj do otwartych</button><button type="button" class="btn btn-primary" data-bakuse title="Zastępuje obecne karty. Ich stan zostaje na liście kopii">Przywróć</button>' : ''}</div></div>`;
  const q = s => m.querySelector(s);
  const close = () => { window.removeEventListener('keydown', key, true); m.remove(); if (back && back.isConnected) back.focus({ preventScroll:true }); };
  const show = async id => {
    cur = id; data = null; m.querySelectorAll('[data-bak]').forEach(b => b.setAttribute('aria-selected', b.dataset.bak === id));
    let d = null; try { d = JSON.parse(await bakDb('readonly', (_, s) => s.get(id))); const w = libLoad([{ cards:d.tabs, images:d.images }]); if (w) await w; } catch (err) { pbWarn('bakShow', err); }
    if (cur !== id || !m.isConnected) return;   // w międzyczasie wybrano inną kopię
    data = d; if (!d) { q('#bak-view').innerHTML = '<p class="text-xs text-ink-400">Nie udało się odczytać tej kopii</p>'; return; }
    const shown = d.tabs.slice(0, 6);
    q('#bak-view').innerHTML = `<p class="mb-3 text-xs text-ink-400">Karty: ${d.tabs.length}</p><div class="flex flex-wrap gap-3">${shown.map(t => `<figure class="overflow-hidden rounded-lg border border-ink-600 bg-ink-700" inert>${tplThumb({ id:'bak', mine:true, panel:t.panel, elements:t.elements }, shown.length > 1 ? 224 : 460, shown.length > 1 ? 150 : 330)}<figcaption class="truncate bg-ink-800 px-2 py-1.5 text-[11px] text-ink-200" style="max-width:${shown.length > 1 ? 224 : 460}px" data-no-i18n>${esc(t.panel.title || '–')}</figcaption></figure>`).join('')}</div>`;
  };
  const load = async replace => {
    if (!data) return; const d = data; close(); await bakTick(true);
    try {
      if (replace && allElements().length) rememberTabs(tabs);
      loadTabs(d, d.tabs, replace || !allElements().length); toast(replace ? 'Przywrócono kopię zapasową' : 'Dodano karty z kopii zapasowej');
    } catch (err) { toast('Nie udało się wczytać pliku: ' + err.message); }
  };
  const key = e => {
    if (askOpen) return;   // pytanie leży nad tym oknem i samo obsługuje klawisze
    e.stopPropagation(); const b = [...m.querySelectorAll('[data-bak]')], i = b.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && i >= 0) { e.preventDefault(); const n = b[i + (e.key === 'ArrowDown' ? 1 : -1)]; if (n) { n.focus(); show(n.dataset.bak); } }
    else if (e.key === 'Tab') { e.preventDefault(); const f = [...m.querySelectorAll('button')].filter(n => !n.dataset.bak || n.dataset.bak === cur), k = f.indexOf(document.activeElement); f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  };
  m.addEventListener('click', e => {
    const t = e.target, b = t.closest('[data-bak]'); if (b) show(b.dataset.bak);
    else if (t === m || t.closest('[data-bakx]')) close(); else if (t.closest('[data-bakuse]')) load(true); else if (t.closest('[data-bakadd]')) load(false);
    else if (t.closest('[data-bakoff]')) askDel('Usunąć wszystkie kopie zapasowe?', '', 'Tego nie da się cofnąć. Otwarte karty zostają bez zmian.').then(async v => { if (!v) return; close(); await bakDb('readwrite', (x, y) => { x.clear(); y.clear(); }).catch(err => pbWarn('bakOff', err)); toast('Usunięto kopie zapasowe'); });
  });
  window.addEventListener('keydown', key, true); document.body.appendChild(m);
  const first = q('[data-bak]'); (first || q('[data-bakx]')).focus(); if (first) await show(first.dataset.bak);
}
