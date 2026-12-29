'use strict';
/* =====================================================================
   DWA OKNA PROGRAMU NARAZ
   Wszystkie okna zapisują karty pod tym samym kluczem, więc bez umowy ostatni zapis po cichu kasowałby pracę z drugiego.
   Dlatego zapisuje tylko jedno okno: to, którego numer leży w WIN_KEY. Pozostałe mają wstrzymany autozapis i pasek z przyciskiem „Pracuj tutaj”.
   Okna rozmawiają przez localStorage (zdarzenie „storage” dostają tylko pozostałe okna), bo działa to także z dysku (file://).
   ===================================================================== */
const WIN_KEY = 'panelbuilder_win', WIN_MSG = 'panelbuilder_winmsg', WIN_WAIT = 1000;
const WIN_ID = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
let winState = 'wait';          // wait = czekamy na odpowiedź innego okna, own = to okno zapisuje, off = zapisuje inne okno
let winLock = true;             // false: pamięć przeglądarki nie przyjmuje zapisu, więc nie ma jak pilnować okien
let winLast = null, winBase = '';   // ostatni zapis widziany w pamięci oraz stan kart, od którego liczą się zmiany tego okna
let winWaiting = false, winTaking = false;

const winGet = k => { try { return localStorage.getItem(k); } catch { return null; } };
const winTabs = () => JSON.stringify({ tabs:tabs.map(t => t.id === activeTab ? { id:t.id, panel, elements, nextId } : { id:t.id, panel:t.panel, elements:t.elements, nextId:t.nextId }) });
/* Podpis treści karty do porównań. Ta sama karta w dwóch oknach ma różną kolejność pól, a po wczytaniu także dopisane wartości domyślne,
   dlatego jedno i drugie wyrównujemy. Warstwy dopisują się same przy pierwszym pokazaniu karty – to też nie jest zmiana użytkownika. */
const winSort = (k, v) => k === 'layer' || k === 'layers' ? undefined : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(n => [n, v[n]])) : v;
const winSig = t => JSON.stringify([{ ...DEFAULT_PANEL(), ...t.panel }, t.elements.map(e => ({ ...BASE, ...DEFAULTS[e.type], ...e }))], winSort);
const winSigs = raw => { try { return new Map(JSON.parse(raw).tabs.map(t => [t.id, winSig(t)])); } catch { return new Map(); } };
function winDirty() { const a = winSigs(winTabs()), b = winSigs(winBase); return a.size !== b.size || [...a].some(([id, s]) => b.get(id) !== s); }
function winSend(type, to) { try { localStorage.setItem(WIN_MSG, JSON.stringify({ type, to, from:WIN_ID, n:Math.random() })); localStorage.removeItem(WIN_MSG); } catch {} }

function winClaim() {
  winState = 'own'; fileMarkSoon(); try { localStorage.setItem(WIN_KEY, WIN_ID); } catch {}
  winLock = winGet(WIN_KEY) === WIN_ID; const b = $('#win-bar'); if (b) b.remove();
}
function winPause() {
  winState = 'off'; fileMarkSoon(); if ($('#win-bar')) return;
  const b = document.createElement('div'); b.id = 'win-bar'; b.setAttribute('role', 'alert');
  b.className = 'fixed bottom-20 left-1/2 z-[180] flex w-max max-w-[94vw] -translate-x-1/2 items-center gap-3 rounded-lg border border-amber-500 bg-ink-900 px-4 py-2.5 text-xs text-ink-100 shadow-2xl';
  b.innerHTML = '<span>To okno nie zapisuje zmian. Program jest otwarty w innym oknie.</span><button type="button" class="btn btn-on shrink-0">Pracuj tutaj</button>';
  b.querySelector('button').addEventListener('click', winTake); document.body.appendChild(b);
}
// pytane przed każdym autozapisem: okno uśpione przez przeglądarkę mogło przegapić, że inne przejęło zapis
function winCanSave() {
  if (winState !== 'own') { winWaiting = true; return false; }
  if (!winLock) return true;
  const o = winGet(WIN_KEY); if (o === WIN_ID) return true;
  const s = winGet(KEY); if (!o && (s === null || s === winLast)) { winClaim(); return true; }
  winPause(); return false;
}
function winSaved(s) { winLast = winBase = s; }

/* Wołane po wczytaniu kart, przed pierwszym autozapisem */
function winInit() {
  winLast = winGet(KEY); winBase = winTabs();
  if (!winGet(WIN_KEY)) return winClaim();
  winSend('hello');   // numer mógł zostać po oknie zamkniętym awaryjnie, dlatego pytamy, czy ktoś odpowie
  setTimeout(() => { if (winState !== 'wait') return; winClaim(); if (winWaiting) autosave(); }, WIN_WAIT);
}
function winFound() {
  winPause();
  pbAsk({ title:'Program jest otwarty w innym oknie', text:'Karty zapisuje tamto okno. Jeśli wybierzesz „Pracuj tutaj”, to okno przejmie aktualne karty, a tamto przestanie zapisywać.', buttons:[['take', 'Pracuj tutaj', 'primary']], focus:'take' })
    .then(v => { if (v) winTake(); });
}
window.addEventListener('storage', e => {
  if (e.key === WIN_KEY && e.newValue && e.newValue !== WIN_ID) { if (winState !== 'off') winPause(); return; }
  if (e.key !== WIN_MSG || !e.newValue) return;
  let m; try { m = JSON.parse(e.newValue); } catch { return; }
  if (m.type === 'hello' && winState === 'own') winSend('here', m.from);
  else if (m.type === 'here' && m.to === WIN_ID && winState === 'wait') winFound();
  else if (m.type === 'give' && winState === 'own') { saveFlush(); try { localStorage.setItem(WIN_KEY, m.from); } catch {} winPause(); }
});
window.addEventListener('pagehide', () => { if (winState === 'own' && winGet(WIN_KEY) === WIN_ID) try { localStorage.removeItem(WIN_KEY); } catch {} });
window.addEventListener('pageshow', e => { if (e.persisted) winCanSave(); });
window.addEventListener('focus', () => { if (winState === 'off' && !winGet(WIN_KEY)) winTake(); });   // tamto okno zostało zamknięte
window.addEventListener('beforeunload', e => { if (winState === 'off' && !saveExported && winDirty()) { e.preventDefault(); e.returnValue = ''; } });

async function winTake() {
  if (winState === 'own' || winTaking) return;
  winTaking = true; const o = winGet(WIN_KEY);
  if (o && o !== WIN_ID) { winSend('give'); for (let i = 0; i < WIN_WAIT / 50 && winGet(WIN_KEY) !== WIN_ID; i++) await new Promise(r => setTimeout(r, 50)); }   // tamto okno najpierw zapisuje swoje ostatnie zmiany
  winClaim(); winTaking = false;
  const extra = winMerge(), wait = libLoad([{ elements:allElements() }]); if (wait) { await wait; refresh(); }
  projFile = null; fileBoot(); saveNow(); toast(extra ? `Karty zmienione w obu oknach – wersje z tego okna dodano osobno: ${extra}` : 'To okno zapisuje teraz zmiany');
}
/* Łączy zapisane karty ze zmianami tego okna. Karta zmieniona tylko w jednym oknie wchodzi w nowszej wersji, a zmieniona w obu – w dwóch, żeby nic nie zginęło. */
function winMerge() {
  const raw = winGet(KEY); if (!raw || raw === winLast) return 0;
  let d; try { d = JSON.parse(raw); } catch { return 0; }
  const list = d && Array.isArray(d.tabs) ? d.tabs.filter(t => t && t.panel && Array.isArray(t.elements)) : []; if (!list.length) return 0;
  if (ui.crop) endCrop(false);
  stashTab(); const mine = tabs, base = winSigs(winBase), extra = [], now = activeTab;
  Object.entries(d.images || {}).forEach(([k, v]) => { if (!imgs[k]) regImg(k, v); });
  const next = list.map(td => {
    const m = mine.find(t => t.id === String(td.id)), b = m && base.get(m.id), a = winSig(td), s = m && winSig(m);
    if (m && (s === a || (b === a && s !== b))) return m;
    if (m && s !== b) extra.push(Object.assign(m, { id:newTabRec().id, panel:{ ...m.panel, title:(m.panel.title || '') + ' (' + PB.i18n.t('z tego okna') + ')' }, hist:[], hi:-1 }));
    loadProject(td); return Object.assign(newTabRec(), { panel, elements, nextId }, td.id ? { id:String(td.id) } : {});
  });
  // karty, których nie ma w zapisie: nowe i zmienione tutaj zostają, a zamknięte w tamtym oknie znikają także tu
  const added = mine.filter(m => !extra.includes(m) && !next.includes(m) && !next.some(t => t.id === m.id) && m.elements.length && winSig(m) !== base.get(m.id));
  tabs = [...next, ...added, ...extra]; activate(tabs.find(t => t.id === now) || tabs.find(t => t.id === d.active) || tabs[0]);
  return extra.length;
}
