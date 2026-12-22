'use strict';
/* =====================================================================
   WSPÓLNE ELEMENTY: ten sam nagłówek, logo lub stopka na wielu kartach.
   Zapis: element ma pole shared = klucz; elementy z tym samym kluczem na różnych kartach są swoimi kopiami.
   Każda karta przechowuje pełną kopię, więc eksport i pojedyncza karta nic o tym nie muszą wiedzieć.
   Po zmianie do kopii trafiają tylko zmienione cechy – to, co karta ma własne (np. ukrycie), zostaje.
   ===================================================================== */
const SH_LOCAL = new Set(['id', 'aiId', 'layer', 'groupId', 'hidden', 'shared', 'clr', 'th0', 'ln0', 'searchBy']);   // ukrycie jest własne: element można schować na jednej karcie
const SH_REFS = ['fromId', 'toId', 'tabOf', 'actTo', 'ifId'];
const shOthers = () => tabs.filter(t => t.id !== activeTab);
const shIn = (els, key) => els.find(e => e.shared === key);
const shKeys = els => new Set(els.filter(e => e.shared).map(e => e.shared));
const shMissing = els => shOthers().filter(t => els.some(e => !e.shared || !shIn(t.elements, e.shared)));
const shOwn = (e, k) => SH_LOCAL.has(k) || (e.type === 'steps' && k === 'value');   // pasek kroków na każdej karcie pokazuje inny krok

// wołane przed zapisem kroku historii: na jednej karcie klucz może wystąpić tylko raz
function shClean() {
  const seen = new Set();
  elements.forEach(e => { if (e.shared === undefined) return; if (!/^\w{1,40}$/.test(e.shared) || seen.has(e.shared)) delete e.shared; else seen.add(e.shared); });
}
// odnośnik do innego elementu przełożony na drugą kartę; null = wskazuje na coś, co nie jest wspólne
function shRef(v, src, dst) {
  if (v === 'fx') return v;
  const [id, n] = String(v).split(':'), a = src.find(e => e.id === id), b = a && a.shared && shIn(dst, a.shared);
  return b ? b.id + (n ? ':' + n : '') : null;
}
function shApply(o, e, keys, src, dst, colors) {
  const cond = !e.ifId || shRef(e.ifId, src, dst) !== null;
  keys.forEach(k => {
    if (shOwn(e, k) || ((k === 'ifOp' || k === 'ifVal') && !cond)) return;
    if (SH_REFS.includes(k)) {
      if (!e[k]) { if (o[k] && shRef(o[k], dst, src) !== null) delete o[k]; }   // własne powiązanie tej karty zostaje
      else { const r = shRef(e[k], src, dst); if (r !== null) o[k] = r; }
    } else if (k === 'an') {
      const l = (e.an || []).map(a => ({ ...a, id:shRef(a.id, src, dst) })); if (l.some(a => a.id === null)) return;
      if (l.length) o.an = l; else delete o.an;
    } else if (e[k] === undefined) delete o[k];
    else o[k] = JSON.parse(JSON.stringify(e[k]));
  });
  if (keys.includes('clr')) { if (e.clr) o.clr = { ...e.clr }; else delete o.clr; }
  // karta z własną listą kolorów: powiązanie z innym odcieniem pod tym samym id przestaje obowiązywać
  clrParts(o).forEach(p => clrCut(p, (k, id) => { const c = (colors || []).find(x => x.id === id); return !!c && c.c !== clrGet(p, k); }));
}
// po zapisaniu kroku: cechy zmienione od poprzedniego stanu trafiają do kopii na pozostałych kartach
function shShare(from) {
  if (!from || !elements.some(e => e.shared)) return;
  const was = new Map(JSON.parse(from).elements.filter(e => e.shared).map(e => [e.shared, e])), diff = [];
  elements.forEach(e => {
    const w = e.shared && was.get(e.shared); if (!w) return;
    const keys = [...new Set([...Object.keys(w), ...Object.keys(e)])].filter(k => (k === 'clr' || !shOwn(e, k)) && JSON.stringify(w[k]) !== JSON.stringify(e[k]));
    if (keys.length) diff.push([e, keys]);
  });
  if (diff.length) shOthers().forEach(t => {
    const l = diff.map(([e, keys]) => [shIn(t.elements, e.shared), e, keys]).filter(x => x[0]);
    if (l.length) clrTabStep(t, () => l.forEach(([o, e, keys]) => shApply(o, e, keys, elements, t.elements, t.panel.colors)));
  });
}
// cofnięcie lub ponowienie (dir) udostępnienia, rozdzielenia i usunięcia ze wszystkich kart dotyczy też kart, które nic po nim nie zmieniły
function shRestored(from, dir) {
  const a = shKeys(JSON.parse(from).elements), b = shKeys(elements), D = [...new Set([...a, ...b])].filter(k => a.has(k) !== b.has(k)); if (!D.length) return;
  shOthers().forEach(t => {
    const s = t.hist[t.hi + dir]; if (!s) return;
    const d = JSON.parse(s), now = shKeys(t.elements), then = shKeys(d.elements), ch = D.filter(k => now.has(k) !== then.has(k));
    if (!ch.length || !ch.every(k => then.has(k) === b.has(k))) return;
    const ids = new Set([...t.elements, ...d.elements].filter(e => ch.includes(e.shared)).map(e => e.id));
    const bare = (p, l) => JSON.stringify([p, l.filter(e => !ids.has(e.id))], (k, v) => k === 'layer' || k === 'layers' ? undefined : v);   // warstwy dopisują się same przy pierwszym pokazaniu karty
    if (bare(t.panel, t.elements) === bare(d.panel, d.elements)) Object.assign(t, { panel:d.panel, elements:d.elements, nextId:d.nextId, hi:t.hi + dir });
  });
}
// wstawia do karty t kopie elementów z bieżącej karty
function shPut(t, list) {
  const taken = new Set(t.elements.map(e => e.aiId)), gMap = {}, names = {}, hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const top = [], low = []; let under = false;
  list = elements.filter(e => list.includes(e));
  // tło i nagłówek leżące pod innymi elementami trafiają na spód, żeby nie zasłoniły treści karty; reszta na wierzch
  list.slice().reverse().forEach(e => {
    under = under || elements.slice(elements.indexOf(e) + 1).some(x => !list.includes(x) && hit(e, x));
    const c = JSON.parse(JSON.stringify(e)), L = t.panel.layers || []; c.id = 'el_' + t.nextId++;
    if (taken.has(c.aiId)) { let n = 2; while (taken.has(c.aiId + '_' + n)) n++; names[c.aiId] = c.aiId + '_' + n; c.aiId = names[c.aiId]; }
    taken.add(c.aiId); delete c.hidden; if (c.groupId) c.groupId = gMap[c.groupId] || (gMap[c.groupId] = 'g' + t.nextId++);
    if (L.length) c.layer = L[under ? L.length - 1 : 0].id; else delete c.layer;
    (under ? low : top).unshift(c);
  });
  t.elements = [...low, ...t.elements, ...top];
  [...low, ...top].forEach(c => {
    const e = shIn(elements, c.shared), g = /^g:(.*)/.exec(e.actTo || '');
    SH_REFS.forEach(k => { if (!c[k]) return; const r = k === 'actTo' && g ? (gMap[g[1]] ? 'g:' + gMap[g[1]] : null) : shRef(e[k], elements, t.elements); if (r !== null) c[k] = r; else { delete c[k]; if (k === 'ifId') { delete c.ifOp; delete c.ifVal; } } });
    if (c.an) { c.an = c.an.map(a => ({ ...a, id:shRef(a.id, elements, t.elements) })).filter(a => a.id !== null); if (!c.an.length) delete c.an; }
    if (names[c.searchBy]) c.searchBy = names[c.searchBy];
    // pole dostało inny identyfikator, bo taki już był na karcie: formuły wspólnych elementów idą za nim
    if (Object.keys(names).length) Object.keys(c).forEach(k => { if (typeof c[k] === 'string' && c[k].includes('{')) c[k] = c[k].replace(/\{([^\s{}$]+)(\$?)\}/g, (m, id, s) => names[id] ? `{${names[id]}${s}}` : m); });
  });
}
// nowa karta dostaje wspólne elementy i rozmiar karty, z której ją otwarto
function shJoin(t) {
  const l = elements.filter(e => e.shared); if (!l.length) return;
  ['width', 'height', 'bgColor', 'mobileMode', 'locale'].forEach(k => { if (panel[k] !== undefined) t.panel[k] = panel[k]; });
  shPut(t, l);
}
function shAct(k) {
  const els = selected(); if (!els.length) return;
  if (k === 'shared' && els.every(e => e.shared)) {   // rozdzielenie: na każdej karcie zostaje zwykły element
    const keys = shKeys(els);
    shOthers().forEach(t => { if (t.elements.some(e => keys.has(e.shared))) clrTabStep(t, () => t.elements.forEach(e => { if (keys.has(e.shared)) delete e.shared; })); });
    els.forEach(e => { delete e.shared; }); commit(); refresh(); toast('Rozdzielono – na każdej karcie został osobny element'); return;
  }
  if (k === 'sharedel') {
    const free = els.filter(e => !isLock(e)), keys = shKeys(free); if (!free.length) return;
    shOthers().forEach(t => { if (t.elements.some(e => keys.has(e.shared))) clrTabStep(t, () => { t.elements = t.elements.filter(e => !keys.has(e.shared)); }); });
    elements = elements.filter(e => !free.includes(e)); commit(); setSel([]); refresh(); toast('Usunięto ze wszystkich kart'); return;
  }
  els.forEach(e => { if (!e.shared) e.shared = 's' + clrNew('', '-').id; });
  shOthers().forEach(t => { const l = els.filter(e => !shIn(t.elements, e.shared)); if (l.length) clrTabStep(t, () => shPut(t, l)); });
  commit(); refresh(); toast(tabs.length > 1 ? 'Element jest teraz na wszystkich kartach' : 'Element pojawi się na każdej nowej karcie');
}
// pojedynczy wczytany plik ani szablon nie dołącza do otwartych kart, a wczytany zestaw kart dostaje własne klucze
const shStrip = els => (els || []).forEach(e => { if (e) delete e.shared; });
function shNewKeys(lists) { const m = {}; lists.forEach(l => (l || []).forEach(e => { if (e && e.shared) e.shared = m[e.shared] || (m[e.shared] = 's' + clrNew('', '-').id); })); }
function shFields(els) {
  const on = els.every(e => e.shared);
  return `<div class="group-title">Kilka kart</div><label class="chk"><input type="checkbox" data-act="shared" ${on ? 'checked' : ''}> Wspólny na wszystkich kartach</label>` +
    (!on ? '' : '<p class="text-[10px] leading-snug text-ink-500">Zmiana na jednej karcie poprawia element na wszystkich. Na każdej karcie osobno działa ukrycie elementu, kolejność na liście warstw i numer kroku w pasku kroków. Klawisz Delete usuwa element tylko z tej karty.</p>' +
      '<div class="act-grid grid grid-cols-1 gap-2">' + (shMissing(els).length ? '<button class="btn" data-act="sharedadd" title="Wstawia element na karty, na których go nie ma">Dodaj do brakujących kart</button>' : '') +
      (tabs.length > 1 ? '<button class="btn btn-danger" data-act="sharedel">Usuń ze wszystkich kart</button>' : '') + '</div>') + '<hr class="my-1 border-ink-700">';
}
