'use strict';
/* =====================================================================
   GALERIA „Przykłady i szablony”: szablony z examples/manifest.js (PB.examples), opcjonalnie examples/index.json (HTTP)
   oraz własne szablony użytkownika (localStorage + eksport .json). Miniatury = prawdziwy render widgetów w skali.
   ===================================================================== */
const TPL_KEY = 'panelbuilder_templates';
let tplCat = 'Wszystkie', tplLoaded = false;
const tplMine = () => { try { return JSON.parse(localStorage.getItem(TPL_KEY)) || []; } catch { return []; } };
const tplSaveMine = list => { try { localStorage.setItem(TPL_KEY, JSON.stringify(list)); return true; } catch { toast('Brak miejsca w pamięci przeglądarki – użyj „Pobierz .json”'); return false; } };
let tplWhole = false;   // zapis własnego szablonu: tylko bieżąca karta czy wszystkie
const tplCards = t => [t, ...(Array.isArray(t.cards) ? t.cards : [])].filter(c => c && c.panel && Array.isArray(c.elements));
/* Numery elementów: strzałki, warunki, zakładki i przyciski wskazują na nie, więc zapisane numery muszą zostać. Gotowe szablony ich nie mają – dostają kolejne.
   Własne szablony sprzed wersji 1.59 są zapisane bez numerów; pierwotny numer da się odczytać z identyfikatora „typ_numer”, jeśli nikt go nie zmienił. */
function tplIds(els, old) {
  const seen = new Set(), ok = id => /^el_\d+$/.test(id || '') && !seen.has(id) && !!seen.add(id);
  const ids = els.map(e => ok(e.id) ? e.id : ''); let n = 1;
  if (old && !seen.size) els.forEach((e, i) => { const m = new RegExp('^' + e.type + '_(\\d+)$').exec(e.aiId || ''); if (m && ok('el_' + m[1])) ids[i] = 'el_' + m[1]; });
  // zmieniony identyfikator: element dostaje numer, na który nic nie wskazuje – lepiej brak połączenia niż błędne
  if (old) n = 1 + Math.max(0, ...[...(JSON.stringify(els) + ids.join()).matchAll(/el_(\d+)/g)].map(m => +m[1]));
  els.forEach((e, i) => { if (!ids[i]) { let id = !old && ok('el_' + (i + 1)) ? 'el_' + (i + 1) : ''; while (!id) { if (ok('el_' + n)) id = 'el_' + n; n++; } ids[i] = id; } });
  return els.map((e, i) => ({ ...e, id:ids[i] }));
}
// numer dla następnego elementu: grupy i warstwy biorą numery z tej samej puli
const tplNext = c => Math.max(+c.nextId || 1, ...c.elements.flatMap(e => [e.id, e.groupId]).concat((c.panel.layers || []).map(l => l.id)).map(v => (parseInt(String(v || '').replace(/\D/g, '').slice(0, 9)) || 0) + 1));
const tplAll = () => [...(PB.examples || []), ...tplMine().map(t => ({ ...t, cat:'Moje', mine:true }))];

/* opcjonalne szablony z examples/index.json – po cichu, tylko gdy strona działa po HTTP(S) */
function tplFetchExtra() {
  if (tplLoaded || !/^https?:$/.test(location.protocol) || !window.fetch) return;
  tplLoaded = true;
  fetch('examples/index.json', { cache:'no-cache' }).then(r => r.ok ? r.json() : null).then(j => {
    (j && Array.isArray(j.templates) ? j.templates : []).forEach(t => { if (t && t.id && t.name && t.panel && Array.isArray(t.elements) && !(PB.examples || []).some(x => x.id === t.id)) (PB.examples = PB.examples || []).push({ cat:'Inne', ...t }); });
    if ($('#tpl-modal')) renderTplModal();
  }).catch(() => {});
}

/* miniatura: render widgetów w trybie „snap” w skali; na czas renderu podmieniamy globalne panel / elements (formuły widzą dane szablonu) */
const tplThumbCache = new Map();
/* makieta aplikacji: pierwsze ekrany obok siebie, każdy w swojej ramce */
function tplPhones(t, boxW, boxH) {
  const key = t.id + '|' + boxW, keep = { panel, elements, selIds }, list = tplCards(t).slice(0, 3); let html = '';
  if (!t.mine && tplThumbCache.has(key)) return tplThumbCache.get(key);
  try {
    selIds = [];
    html = list.map(c => {
      panel = { ...DEFAULT_PANEL(), ...c.panel }; elements = tplIds(JSON.parse(JSON.stringify(c.elements)), t.mine).map(normalize);
      const D = phDev() || { pad:0, r:0, R:0 }, W = panel.width, H = phH(), s = Math.min((boxW - 8 * (list.length + 1)) / list.length / (W + 2 * D.pad), (boxH - 12) / (H + 2 * D.pad));
      const inner = phShot(startVisible(elements.filter(e => !isOut(e)))).map(e => controlHtml(e, { exp:true, snap:true, pos:`position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;${e.rot ? `transform:rotate(${e.rot}deg);` : ''}` })).join('');
      return `<div style="width:${(W + 2 * D.pad) * s}px;height:${(H + 2 * D.pad) * s}px;position:relative;flex:none;color-scheme:light"><div style="position:absolute;left:0;top:0;transform:scale(${s});transform-origin:0 0;padding:${D.pad}px;border-radius:${D.R}px;background:${PH_BODY}"><div style="position:relative;width:${W}px;height:${H}px;overflow:hidden;border-radius:${D.r}px;background:${safeColor(panel.bgColor, '#fff')};font-family:'Segoe UI',Arial,sans-serif;pointer-events:none">${inner}</div>` +
        `${D.cam ? `<svg style="position:absolute;left:${D.pad}px;top:${D.pad}px" width="${W}" height="${H}" aria-hidden="true"><path d="${phCam(D.cam)}" fill="${PH_BODY}"/></svg>` : ''}</div></div>`;
    }).join('');
  } catch (err) { console.error(err); }
  finally { panel = keep.panel; elements = keep.elements; selIds = keep.selIds; }
  html = `<div style="width:${boxW}px;height:${boxH}px;display:flex;align-items:center;justify-content:center;gap:8px;overflow:hidden">${html}</div>`;
  if (!t.mine) tplThumbCache.set(key, html);
  return html;
}
function tplThumb(t, boxW, boxH) {
  if (Object.hasOwn(PH_FRAMES, t.panel.frame || '')) return tplPhones(t, boxW, boxH);
  const key = t.id + '|' + boxW + '|' + PB.i18n.lang;
  if (!t.mine && tplThumbCache.has(key)) return tplThumbCache.get(key);
  const keep = { panel, elements, selIds }, W = +t.panel.width || 640, H = +t.panel.height || 400, s = Math.min(boxW / W, boxH / H);
  let inner = '';
  try {
    const d = JSON.parse(JSON.stringify({ panel:t.panel, elements:t.elements || [] })); if (!t.mine) PB.i18n.tpl(d);   // sekcje i reguły kolorów trzeba przetłumaczyć przed rysowaniem
    panel = { ...DEFAULT_PANEL(), ...d.panel }; selIds = [];
    elements = tplIds(d.elements, t.mine).map(normalize);
    inner = startVisible(elements.filter(e => !isOut(e))).map(e => controlHtml(e, { exp:true, snap:true, pos:`position:absolute;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;${e.rot ? `transform:rotate(${e.rot}deg);` : ''}` })).join('');
  } catch (err) { console.error(err); }
  finally { panel = keep.panel; elements = keep.elements; selIds = keep.selIds; }
  const html = `<div style="width:${boxW}px;height:${boxH}px;display:flex;align-items:center;justify-content:center;overflow:hidden"><div style="width:${W * s}px;height:${H * s}px;position:relative;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.25);flex:none;color-scheme:light"><div style="position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform:scale(${s});transform-origin:0 0;background:${t.panel.bgColor === 'transparent' ? '#fff' : safeColor(t.panel.bgColor, '#fff')};font-family:'Segoe UI',Arial,sans-serif;pointer-events:none">${inner}</div></div></div>`;
  if (!t.mine) tplThumbCache.set(key, html);
  return html;
}

function useTemplate(t) { const wait = libLoad([t]); if (wait) wait.then(() => tplInsert(t)); else tplInsert(t); }
function tplInsert(t) {
  const tr = t.mine ? d => d : PB.i18n.tpl;   // własny szablon zostaje w języku, w którym powstał
  const cards = tplCards(t).map(c => tr(JSON.parse(JSON.stringify({ panel:c.panel, elements:c.elements, images:c.images, cid:c.cid, nextId:c.nextId })))), many = cards.length > 1, set = many && t.colors ? clrNew('').id : '';
  let first = null, list = null; const moved = {}, made = [];
  if (many) { clrNewSets(cards.map(c => c.panel)); shNewKeys(cards.map(c => c.elements)); }   // wspólne kolory i elementy łączą karty tego szablonu, a nie wcześniej otwarte
  cards.forEach(d => {
    if (elements.length || first) newTab();
    nextId = 1;
    d.elements = tplIds(d.elements, t.mine); d.nextId = tplNext(d);
    if (!many) { delete d.panel.colorSet; shStrip(d.elements); }
    loadProject(d); made.push(activeTab); if (d.cid) moved[d.cid] = activeTab;
    if (!first) { first = activeTab; tplColors(t.colors); list = panel.colors; }
    else if (list) { clrPutList(panel, list); list.forEach(x => clrAct('clrall', x.id)); }
    if (set) panel.colorSet = set;   // karty jednego szablonu mają wspólne kolory: jedna zmiana przemalowuje całość
    commit(); refresh(); fitZoom();
  });
  stashTab();
  // przyciski „Przejdź do karty” wskazują nowe karty; poprawka trafia do zapisanego już kroku, żeby cofanie jej nie zgubiło
  tabs.filter(x => made.includes(x.id) && x.elements.some(e => moved[e.goTo])).forEach(x => { x.elements.forEach(e => { if (moved[e.goTo]) e.goTo = moved[e.goTo]; }); x.hist[x.hi] = JSON.stringify({ panel:x.panel, elements:x.elements, nextId:x.nextId }); });
  if (first) switchTab(first);
  autosave(); closeTplModal(); toast('Załadowano szablon: ' + t.name);
}
// kolory projektu gotowego szablonu: [nazwa, kolor] – wszystkie miejsca z tym kolorem od razu są powiązane, więc szablon przemalowuje się jedną zmianą
function tplColors(list) {
  if (!Array.isArray(list)) return;
  list.forEach(([name, hex]) => { const c = clrNew(clrHex(hex), PB.i18n.t(name)); panel.colors = [...clrList(), c]; clrAct('clrall', c.id); });
}
function closeTplModal() { const m = $('#tpl-modal'); if (m) m.remove(); }
function openTplModal() {
  closeTplModal(); tplFetchExtra();
  const m = document.createElement('div'); m.id = 'tpl-modal';
  m.className = 'fixed inset-0 z-[180] flex items-center justify-center bg-black/60 p-4';
  document.body.appendChild(m); renderTplModal(); tplThumbImgs();
}
// miniatury własnych szablonów potrzebują zdjęć z bazy – najpierw pokazujemy galerię, potem je dorysowujemy
function tplThumbImgs() { const w = libLoad(tplMine()); if (w) w.then(n => { if (n) { const i = $('#tpl-name'), v = i && i.value; renderTplModal(); if (i) $('#tpl-name').value = v; } }); }
function renderTplModal() {
  const m = $('#tpl-modal'); if (!m) return;
  const all = tplAll(), cats = ['Wszystkie', ...new Set([...(PB.exampleCats || []), ...all.map(t => t.cat)])].filter(c => c === 'Wszystkie' || all.some(t => t.cat === c));
  if (!cats.includes(tplCat)) tplCat = 'Wszystkie';
  const list = all.filter(t => tplCat === 'Wszystkie' || t.cat === tplCat);
  const card = t => `<div class="group flex flex-col overflow-hidden rounded-lg border border-ink-600 bg-ink-800 transition hover:border-blue-500" data-tpl="${esc(t.id)}">
      <div class="cursor-pointer bg-ink-700" data-tpl-use="${esc(t.id)}" title="Użyj szablonu">${tplThumb(t, 232, 168)}</div>
      <div class="flex flex-1 flex-col gap-1 p-2.5"><div class="flex items-start justify-between gap-2"><span class="text-[13px] font-semibold text-ink-50">${esc(t.name)}</span><span class="shrink-0 rounded bg-ink-700 px-1.5 py-0.5 text-[10px] text-ink-300">${esc(t.cat)}</span></div>
        <p class="flex-1 text-[11px] leading-snug text-ink-400">${esc(t.desc || '')}</p>${tplCards(t).length > 1 ? `<p class="flex items-center gap-1 text-[11px] text-ink-300">${ic('layers', 'w-3.5 h-3.5')}<span>Karty: ${tplCards(t).length}</span></p>` : ''}
        <div class="mt-1 flex gap-1.5"><button class="btn btn-sm flex-1 justify-center !bg-blue-600 !text-white hover:!bg-blue-500" data-tpl-use="${esc(t.id)}">Użyj</button>${t.mine ? `<button class="btn btn-sm" data-tpl-dl="${esc(t.id)}" title="Pobierz jako .json">.json</button><button class="btn btn-sm" data-tpl-del="${esc(t.id)}" title="Usuń z moich szablonów">${ic('x', 'w-3.5 h-3.5')}</button>` : ''}</div></div></div>`;
  m.innerHTML = `<div class="flex h-[640px] max-h-[92vh] w-[920px] max-w-full flex-col rounded-xl border border-ink-600 bg-ink-900 shadow-2xl">
    <div class="flex items-center justify-between border-b border-ink-700 px-4 py-3"><h2 class="text-sm font-bold text-ink-50">Przykłady i szablony</h2><button class="ib" data-tpl-close title="Zamknij (Esc)">${ic('x', 'w-4 h-4')}</button></div>
    <div class="flex min-h-0 flex-1">
      <nav class="flex w-40 shrink-0 flex-col gap-0.5 border-r border-ink-700 p-2">${cats.map(c => `<button class="rounded-md px-2.5 py-1.5 text-left text-xs ${c === tplCat ? 'bg-ink-600 font-semibold text-ink-50' : 'text-ink-300 hover:bg-ink-800 hover:text-ink-50'}" data-tpl-cat="${esc(c)}">${esc(c)} <span class="text-ink-500">${c === 'Wszystkie' ? all.length : all.filter(t => t.cat === c).length}</span></button>`).join('')}</nav>
      <div class="min-w-0 flex-1 overflow-y-auto p-3"><div class="grid gap-3" style="grid-template-columns:repeat(auto-fill,minmax(232px,1fr))">${list.length ? list.map(card).join('') : '<p class="p-6 text-center text-xs text-ink-400">Brak szablonów w tej kategorii.</p>'}</div></div>
    </div>
    <div class="flex flex-wrap items-center gap-2 border-t border-ink-700 px-4 py-3">
      <input id="tpl-name" class="field !h-8 min-w-0 flex-1" placeholder="Nazwa własnego szablonu" value="${esc(panel.title || '')}" maxlength="60">
      ${tabs.length > 1 ? `<label class="chk" title="Szablon otworzy wszystkie karty naraz, razem ze wspólnymi elementami i kolorami"><input type="checkbox" data-tpl-whole ${tplWhole ? 'checked' : ''}> Wszystkie karty</label>` : ''}
      <button class="btn btn-sm" data-tpl-save title="Zapisuje bieżący panel w pamięci przeglądarki jako szablon w kategorii „Moje”">${ic('download', 'w-4 h-4')} Zapisz obecny panel jako mój szablon</button>
      <button class="btn btn-sm" data-tpl-import title="Wczytuje szablon z pliku .json (z „.json”, z Zapisz → JSON albo paczkę wielu szablonów)">${ic('upload', 'w-4 h-4')} Importuj .json</button>
      <button class="btn btn-sm" data-tpl-dlall ${tplMine().length ? '' : 'disabled'} title="Pobiera wszystkie własne szablony jako jedną paczkę .json – do przeniesienia na inny komputer">${ic('download', 'w-4 h-4')} Pobierz wszystkie moje</button>
    </div></div>`;
}
/* import szablonów z pliku: pojedynczy projekt {panel, elements}, paczka {templates:[…]} albo tablica; zwraca liczbę dodanych */
async function tplImportJson(text, fname) {
  let j; try { j = JSON.parse(text); } catch { return 0; }
  const arr = (Array.isArray(j) ? j : j && Array.isArray(j.templates) ? j.templates : [j]).map(t => {
    if (!t || t.panel || !Array.isArray(t.tabs)) return t;   // projekt ze wszystkimi kartami = szablon z kilku kart
    const [a, ...rest] = t.tabs.filter(x => x && x.panel && Array.isArray(x.elements)).map(x => ({ cid:x.id, panel:x.panel, elements:x.elements, nextId:x.nextId }));
    return a && { ...a, name:t.name, desc:t.desc, images:t.images, ...(rest.length ? { cards:rest } : {}) };
  });
  const ok = arr.filter(t => t && typeof t === 'object' && t.panel && Array.isArray(t.elements));
  if (!ok.length) return 0;
  const add = [], base = String(fname || 'szablon').replace(/\.json$/i, '');
  ok.forEach((t, i) => {
    const cards = tplCards(t).map(c => ({ ...(c.cid ? { cid:String(c.cid) } : {}), panel:c.panel, elements:JSON.parse(JSON.stringify(c.elements)).filter(x => x && typeof x === 'object' && x.type), ...(+c.nextId ? { nextId:+c.nextId } : {}) })), many = cards.length > 1;
    const name = String(t.name || (t.panel && t.panel.title) || base).slice(0, 60);
    add.push({ id: 'my_' + Date.now().toString(36) + i, name, desc: String(t.desc || 'Zaimportowany z pliku ' + (fname || '')).slice(0, 200), ...cards[0], panel: many ? t.panel : { ...t.panel, title: name }, ...(many ? { cards: cards.slice(1) } : {}), ...(t.images && typeof t.images === 'object' ? { images: t.images } : {}) });
  });
  const slim = await libSlim(add);
  return tplSaveMine([...tplMine(), ...slim]) ? ok.length : 0;
}
document.addEventListener('click', async e => {
  const m = $('#tpl-modal'); if (!m) return;
  const t = e.target, q = s => t.closest && t.closest(s);
  if (t === m || q('[data-tpl-close]')) return closeTplModal();
  const cat = q('[data-tpl-cat]'); if (cat) { tplCat = cat.dataset.tplCat; return renderTplModal(); }
  const use = q('[data-tpl-use]'); if (use) { const tp = tplAll().find(x => x.id === use.dataset.tplUse); if (tp) useTemplate(tp); return; }
  const del = q('[data-tpl-del]'); if (del) { const id = del.dataset.tplDel; if (await askDel('Usunąć ten szablon z „Moje”?', (tplMine().find(x => x.id === id) || {}).name)) { tplSaveMine(tplMine().filter(x => x.id !== id)); renderTplModal(); } return; }
  const dl = q('[data-tpl-dl]'); if (dl) {
    const tp = tplMine().find(x => x.id === dl.dataset.tplDl); if (!tp) return;
    await libLoad([tp]);
    // szablon z kilku kart ma postać projektu ze wszystkimi kartami, więc otworzy go też „Wczytaj”
    const C = tplCards(tp).map((c, i) => ({ id:c.cid || 'k' + (i + 1), panel:c.panel, elements:tplIds(c.elements, true), nextId:c.nextId })); C.forEach(c => { c.nextId = tplNext(c); });
    saveBlob(new Blob([JSON.stringify(C.length > 1 ? { v:3, name:tp.name, active:C[0].id, tabs:C, ...libFull(tp) } : { panel:C[0].panel, elements:C[0].elements, nextId:C[0].nextId, ...libFull(tp) }, null, 2)], { type:'application/json' }), (tp.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'szablon') + '.json');
    return;
  }
  if (q('[data-tpl-dlall]')) {
    const l = tplMine(); if (!l.length) return;
    await libLoad(l);
    saveBlob(new Blob([JSON.stringify({ panelbuilderTemplates: 1, templates: l.map(r => ({ id: r.id, name: r.name, desc: r.desc, cid: r.cid, panel: r.panel, elements: r.elements, nextId: r.nextId, cards: r.cards, ...libFull(r) })) }, null, 2)], { type: 'application/json' }), 'moje-szablony.json');
    return;
  }
  if (q('[data-tpl-import]')) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.multiple = true;
    inp.onchange = async () => { let n = 0; for (const f of inp.files) n += await tplImportJson(await f.text(), f.name); if (n) { tplCat = 'Moje'; renderTplModal(); toast('Zaimportowano szablony: ' + n); } else toast('W pliku nie ma szablonu panelu'); };
    inp.click(); return;
  }
  const wh = q('[data-tpl-whole]'); if (wh) { tplWhole = wh.checked; return; }
  if (q('[data-tpl-save]')) {
    const name = ($('#tpl-name').value || '').trim() || panel.title || PB.i18n.t('Mój szablon');
    stashTab();
    const many = tplWhole && tabs.length > 1, src = many ? tabs : tabs.filter(x => x.id === activeTab), snap = JSON.parse(JSON.stringify(src.map(x => ({ cid:x.id, panel:x.panel, elements:x.elements, nextId:x.nextId }))));
    if (!many) snap[0].panel.title = name;   // przy kilku kartach ich nazwy zostają: to one są w menu strony
    const imgsUsed = usedImgs(src.flatMap(x => x.elements)), rec = { id:'my_' + Date.now().toString(36), name, desc:'Zapisany z edytora ' + new Date().toLocaleDateString('pl-PL'), ...snap[0], ...(many ? { cards:snap.slice(1) } : {}), ...(Object.keys(imgsUsed).length ? { images:imgsUsed } : {}) };
    const [slim] = await libSlim([rec]);
    if (tplSaveMine([...tplMine(), slim])) { tplCat = 'Moje'; renderTplModal(); toast('Zapisano szablon: ' + name); }
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#tpl-modal')) { closeTplModal(); e.stopPropagation(); } }, true);
$('#btn-example').addEventListener('click', openTplModal);
$('#btn-example').title = 'Szablony – przykłady i własne szablony';
