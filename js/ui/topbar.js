'use strict';
/* =====================================================================
   PASEK GÓRNY
   ===================================================================== */
function setLive(on) {
  if (ui.crop) endCrop(false); if (ui.poly) polyFinish();
  ui.live = on; goLog = []; ui.tool = 'select'; $('#toolbar').classList.toggle('hidden', on); setSel([]);
  $('#left').classList.toggle('hidden', on); inspector.classList.toggle('hidden', on);
  const b = $('#btn-preview'); b.classList.toggle('btn-on', on);
  b.innerHTML = on ? `${ic('pencil')} Edycja` : `${ic('play')} Podgląd`;
  if (on) fitZoom(); else refresh();   // bez nowego rysowania film i muzyka z Podglądu grałyby dalej w edytorze
}
/* Rozwijana lista „Zapisz” (okno przyczepione do <body>, bo pasek górny ma overflow) */
const saveMenu = document.createElement('div');
saveMenu.id = 'save-menu'; saveMenu.className = 'fixed z-[150] hidden w-64 rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
document.body.appendChild(saveMenu);
let saveMenuPng = false, saveMenuHtml = false, saveMenuPdf = false, saveMenuJson = false;
function closeSaveMenu() { saveMenu.classList.add('hidden'); saveMenuPng = false; saveMenuHtml = false; saveMenuPdf = false; saveMenuJson = false; }
const fileRow = (act, label, name, key, tip) => `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-act="${act}" title="${tip}">${ic(act === 'filesave' ? 'file' : 'copy', 'w-4 h-4')}<span class="shrink-0">${label}</span><span class="min-w-0 flex-1 truncate text-right text-[10px] text-ink-500" data-no-i18n>${esc(name || key)}</span></button>`;
function renderSaveMenu() {
  const it = (act, label, hint, extra = '') => `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800 ${extra}" data-act="${act}">${ic('download', 'w-4 h-4')}<span class="flex-1">${label}</span><span class="text-[10px] text-ink-500">${hint}</span></button>`;
  const cur = imgScale();
  // Obraz ▸ formaty (PNG, JPEG, WebP, GIF, BMP ×4, ICO) + wybór rozdzielczości (wspólny dla wszystkich formatów)
  const sub = Object.entries(IMG_FORMATS).map(([k, f]) => `<button class="flex w-full items-center gap-2 rounded-md py-1.5 pl-9 pr-2.5 text-left text-xs text-ink-300 hover:bg-ink-800 hover:text-ink-50" data-act="imgout:${k}"><span class="flex-1">${f.label}</span><span class="text-[10px] text-ink-500">${f.hint}</span></button>`).join('') +
    `<div class="flex items-center gap-1 py-1.5 pl-9 pr-2.5 text-xs text-ink-400"><span class="flex-1">Rozdzielczość</span>${Object.entries(PNG_SCALES).map(([k, n]) => `<button type="button" class="rounded px-1.5 py-0.5 ${k === cur ? 'bg-ink-700 text-ink-50' : 'text-ink-300 hover:bg-ink-800'}" data-imgscale="${k}" title="${n}" aria-pressed="${k === cur}">${k}x</button>`).join('')}</div>`;
  const subItem = (act, label, tip) => `<button class="flex w-full items-center gap-2 rounded-md py-1.5 pl-9 pr-2.5 text-left text-xs text-ink-300 hover:bg-ink-800" data-act="${act}" title="${tip}">${label}</button>`;
  const htmlSub = subItem('dlhtml', 'Cała strona (plik .html)', 'Samodzielny plik HTML do otwarcia lub wgrania na serwer') + subItem('dlsite', 'Wszystkie karty – strona z menu', 'Jeden plik HTML ze wszystkimi otwartymi kartami i menu do przełączania') + subItem('fragcopy', 'Fragment – do schowka', 'Blok do wklejenia w istniejącą stronę (style i skrypty ograniczone do panelu)') + subItem('fragdl', 'Fragment – plik', 'Blok do wklejenia w istniejącą stronę, zapisany jako plik') + subItem('ifrcopy', 'Iframe – do schowka', 'Panel w ramce iframe – w pełni odizolowany od stylów strony') + subItem('ifrdl', 'Iframe – plik', 'Panel w ramce iframe, zapisany jako plik');
  saveMenu.innerHTML = fileRow('filesave', 'Zapisz', projFile ? projFile.name : '', 'Ctrl+S', projFile ? 'Zapisuje cały projekt do tego samego pliku' : 'Zapisuje cały projekt do pliku .json, który wybierzesz') + fileRow('filesaveas', 'Zapisz jako…', '', 'Ctrl+Shift+S', 'Zapisuje cały projekt do nowego pliku .json') + '<div class="my-1 border-t border-ink-700"></div>' + `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-savehtml>${ic('download', 'w-4 h-4')}<span class="flex-1">HTML</span><span class="text-[10px] text-ink-500">.html</span>${ic('chevron', 'w-3.5 h-3.5')}</button>` + (saveMenuHtml ? htmlSub : '') + `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-savejson>${ic('download', 'w-4 h-4')}<span class="flex-1">JSON</span><span class="text-[10px] text-ink-500">projekt</span>${ic('chevron', 'w-3.5 h-3.5')}</button>` + (saveMenuJson ? subItem('dljsonall', `Wszystkie karty (${tabs.length} kart.)`, 'Wszystkie otwarte karty w jednym pliku .json – do dalszej edycji') + subItem('dljson', 'Ta karta', 'Tylko bieżąca karta jako plik .json') : '') +
    `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-savepng>${ic('download', 'w-4 h-4')}<span class="flex-1">Obraz</span><span class="text-[10px] text-ink-500">PNG, JPEG, BMP… ${cur}x</span>${ic('chevron', 'w-3.5 h-3.5')}</button>` +
    (saveMenuPng ? sub + (tabs.length > 1 ? `<div class="flex items-center gap-1 py-1.5 pl-9 pr-2.5 text-xs text-ink-300"><span class="flex-1" title="Każda karta jako osobny obraz, wszystkie w jednym pliku .zip">Karty w pliku ZIP</span>${ZIP_IMG.map(k => `<button type="button" class="rounded px-1.5 py-0.5 text-ink-300 hover:bg-ink-800 hover:text-ink-50" data-act="imgzip:${k}" title="Każda karta jako osobny obraz, wszystkie w jednym pliku .zip">${IMG_FORMATS[k].label}</button>`).join('')}</div>` : '') + subItem('screens', 'Plansza ze wszystkimi ekranami…', 'Wszystkie karty obok siebie na jednym obrazie, z nazwami i strzałkami przejść') : '') + it('svg', 'SVG', 'wektor') +
    `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-savepdf>${ic('download', 'w-4 h-4')}<span class="flex-1">PDF</span><span class="text-[10px] text-ink-500">wektor</span>${ic('chevron', 'w-3.5 h-3.5')}</button>` +
    (saveMenuPdf ? subItem('pdfdl', 'Pobierz PDF – ta karta', 'Gotowy plik wektorowy w rozmiarze panelu, bez okna drukowania') + subItem('pdfdl:all', `Pobierz PDF – wszystkie karty (${tabs.length} str.)`, 'Jeden plik wektorowy, każda karta na swojej stronie') + (formAny() ? subItem('pdfdl:form', 'Formularz do wypełniania – ta karta', 'Pola formularza działają w czytniku PDF, a wypełniony plik można zapisać') : '') + (tabs.length > 1 && formAny(true) ? subItem('pdfdl:formall', `Formularz do wypełniania – wszystkie karty (${tabs.length} str.)`, 'Pola formularza działają w czytniku PDF, a wypełniony plik można zapisać') : '') + (notesAny() ? subItem('notespdf', 'Notatki do prezentacji (A4)', 'Dla prowadzącego: miniatura każdej karty i jej notatki, gotowe do druku') : '') + '<p class="pb-0.5 pl-9 pr-2.5 pt-1.5 text-[10px] text-ink-500">Przez okno drukowania</p>' + subItem('pdf:A3', 'Dopasuj do A3', 'Ta karta – cały panel skalowany na jedną stronę A3') + subItem('pdf:A4', 'Dopasuj do A4', 'Ta karta – cały panel skalowany na jedną stronę A4') + subItem('pdfall:A3', `Wszystkie karty – A3 (${tabs.length} str.)`, 'Każda karta na osobnej stronie A3') + subItem('pdfall:A4', `Wszystkie karty – A4 (${tabs.length} str.)`, 'Każda karta na osobnej stronie A4') + subItem('nup', 'Kilka kart na arkuszu…', 'Od 2 do 9 kart na jednej stronie albo broszura do złożenia na pół') + subItem('poster', 'Plakat z kilku kartek…', 'Duży panel podzielony na kartki A4 lub A3 do sklejenia') : '') +
    (xlsxTables().length ? it('xlsxall', 'Tabele do Excela', '.xlsx') : '') +
    it('serial', 'Seryjnie z Excela…', 'PDF, druk, ZIP');
}
$('#btn-save').addEventListener('click', e => {
  e.stopPropagation();
  if (!saveMenu.classList.contains('hidden')) { closeSaveMenu(); return; }
  renderSaveMenu(); saveMenu.classList.remove('hidden');
  const r = e.currentTarget.getBoundingClientRect();
  saveMenu.style.left = Math.max(8, Math.min(r.left, innerWidth - 264)) + 'px'; saveMenu.style.top = r.bottom + 4 + 'px';
});
saveMenu.addEventListener('click', e => {
  if (e.target.closest('[data-savehtml]')) { e.stopPropagation(); saveMenuHtml = !saveMenuHtml; renderSaveMenu(); return; }
  if (e.target.closest('[data-savejson]')) { e.stopPropagation(); saveMenuJson = !saveMenuJson; renderSaveMenu(); return; }
  if (e.target.closest('[data-savepdf]')) { e.stopPropagation(); saveMenuPdf = !saveMenuPdf; renderSaveMenu(); return; }
  if (e.target.closest('[data-savepng]')) { e.stopPropagation(); saveMenuPng = !saveMenuPng; renderSaveMenu(); return; }
  const sc = e.target.closest('[data-imgscale]');
  if (sc) { e.stopPropagation(); try { localStorage.setItem('panelbuilder_pngscale', sc.dataset.imgscale); } catch {} renderSaveMenu(); return; }
  if (e.target.closest('[data-act]')) closeSaveMenu();
});
document.addEventListener('pointerdown', e => { if (!saveMenu.classList.contains('hidden') && !e.target.closest('#save-menu, #btn-save')) closeSaveMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSaveMenu(); });
/* Rozwijana lista „Wczytaj”: projekt (.html / .json) albo PDF jako podkład */
const loadMenu = document.createElement('div');
loadMenu.id = 'load-menu'; loadMenu.className = 'fixed z-[150] hidden w-60 rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
document.body.appendChild(loadMenu);
const closeLoadMenu = () => loadMenu.classList.add('hidden');
function renderLoadMenu() {
  const it = (act, label, hint, tip) => `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-lact="${act}" title="${tip}">${ic('upload', 'w-4 h-4')}<span class="flex-1">${label}</span><span class="text-[10px] text-ink-500">${hint}</span></button>`;
  loadMenu.innerHTML = it('file', 'Projekt', '.html / .json', 'Wczytaj plik .html lub .json') + it('pdf', 'PDF jako podkład', 'zablokowany', 'Każda strona PDF = karta z zablokowanym tłem – rysujesz nad nim i zapisujesz nowy PDF') + it('pdftext', 'PDF do edycji', 'teksty', 'Teksty z PDF stają się polami do edycji, a obrazy i linie zostają zablokowanym tłem') + it('svg', 'SVG jako kształty', 'edytowalne', 'Każda figura z pliku SVG staje się osobnym kształtem lub linią do edycji') +
    `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-lact="backups" title="Wcześniejsze wersje projektu, zapisywane automatycznie">${ic('history', 'w-4 h-4')}<span class="flex-1">Kopie zapasowe…</span></button>` +
    (fileRecent.length ? '<div class="my-1 border-t border-ink-700"></div><div class="flex items-center px-2.5 py-1 text-[10px] text-ink-500"><span class="flex-1">Ostatnie pliki</span><button type="button" class="hover:text-ink-100" data-lact="recentoff" title="Usuwa nazwy z listy. Pliki na dysku zostają">Wyczyść listę</button></div>' +
      fileRecent.map((r, i) => `<button class="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800" data-lact="recent:${i}">${ic('file', 'w-4 h-4')}<span class="min-w-0 flex-1 truncate" data-no-i18n>${esc(r.name)}</span></button>`).join('') : '');
}
$('#btn-load').addEventListener('click', e => {
  e.stopPropagation();
  if (!loadMenu.classList.contains('hidden')) { closeLoadMenu(); return; }
  renderLoadMenu(); loadMenu.classList.remove('hidden');
  const r = e.currentTarget.getBoundingClientRect();
  loadMenu.style.left = Math.max(8, Math.min(r.left, innerWidth - 248)) + 'px'; loadMenu.style.top = r.bottom + 4 + 'px';
});
loadMenu.addEventListener('click', e => {
  const b = e.target.closest('[data-lact]'); if (!b) return;
  closeLoadMenu(); if (ui.live) return;
  const k = b.dataset.lact; if (k === 'pdf' || k === 'pdftext') return openPdf(k === 'pdftext');
  if (k === 'backups') return openBackups();
  if (k === 'recentoff') return fileForget();
  if (k.startsWith('recent:')) return fileOpenRecent(+k.slice(7));
  if (k === 'svg') $('#svg-loader').click(); else fileOpen();
});
document.addEventListener('pointerdown', e => { if (!loadMenu.classList.contains('hidden') && !e.target.closest('#load-menu, #btn-load')) closeLoadMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLoadMenu(); });
// Ikona aplikacji (SVG) – dwa warianty zależne od motywu
function pbIconSvg(light) {
  const c = light
    ? { b1:'#ffffff', b2:'#dbe7fb', st:'#93b4f0', h1:'#2563eb', h2:'#4f46e5', l:'#3b82f6', rt:'#7c3aed', rb:'#0ea5e9' }
    : { b1:'#22304a', b2:'#0e1525', st:'#3a4a68', h1:'#22d3ee', h2:'#3b82f6', l:'#3b82f6', rt:'#a855f7', rb:'#22d3ee' };
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs>' +
    `<linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.b1}"/><stop offset="1" stop-color="${c.b2}"/></linearGradient>` +
    `<linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${c.h1}"/><stop offset="1" stop-color="${c.h2}"/></linearGradient></defs>` +
    `<rect x="12" y="12" width="488" height="488" rx="120" fill="url(#a)" stroke="${c.st}" stroke-width="${light ? 8 : 6}" stroke-opacity="${light ? 1 : .8}"/>` +
    '<rect x="76" y="76" width="360" height="76" rx="22" fill="url(#b)"/>' +
    `<rect x="76" y="180" width="164" height="256" rx="22" fill="${c.l}"/>` +
    `<rect x="272" y="180" width="164" height="108" rx="22" fill="${c.rt}"/>` +
    `<rect x="272" y="320" width="164" height="116" rx="22" fill="${c.rb}"/></svg>`;
}
const pbIconUri = light => 'data:image/svg+xml;base64,' + btoa(pbIconSvg(light));
function applyTheme(light) {
  const lg = document.getElementById('logo'); if (lg) lg.src = pbIconUri(light);
  const fv = document.querySelector('link[rel=icon]'); if (fv) fv.href = pbIconUri(light);
  document.documentElement.classList.toggle('theme-light', light);
  const b = $('#btn-theme'); if (b) { b.innerHTML = ic(light ? 'moon' : 'sun'); b.title = light ? 'Przełącz na motyw ciemny' : 'Przełącz na motyw jasny'; }
  if (typeof drawRulers === 'function') drawRulers();
}
function toggleTheme() {
  const light = !document.documentElement.classList.contains('theme-light');
  try { localStorage.setItem('panelbuilder_theme', light ? 'light' : 'dark'); } catch {}
  applyTheme(light);
}
document.addEventListener('click', e => { if (e.target.closest('#btn-theme')) toggleTheme(); });
/* ---------- Język interfejsu ---------- */
const langMenu = document.createElement('div');
langMenu.id = 'lang-menu'; langMenu.className = 'fixed z-[150] hidden w-64 rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
document.body.appendChild(langMenu);
const closeLangMenu = () => langMenu.classList.add('hidden');
function updateLangBtn() { const b = $('#btn-lang'); if (b) b.textContent = PB.i18n.lang.toUpperCase(); }
function renderLangMenu() {
  const I = PB.i18n, it = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800';
  langMenu.innerHTML = I.list().map(l => `<div class="flex items-center gap-1"><button class="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-ink-800 ${l.code === I.lang ? 'text-ink-50' : 'text-ink-300'}" data-lang="${l.code}"><span class="w-3">${l.code === I.lang ? '✓' : ''}</span><span class="flex-1 truncate" data-no-i18n>${esc(l.name)}</span><span class="text-[10px] uppercase text-ink-500" data-no-i18n>${l.code}</span></button>${l.custom ? `<button class="ib ib-sm" data-lang-del="${l.code}" title="Usuń ten język">${ic('x', 'w-3.5 h-3.5')}</button>` : ''}</div>`).join('') +
    '<div class="my-1 border-t border-ink-700"></div>' +
    `<button class="${it}" data-lang-add>${ic('upload', 'w-4 h-4')}<span class="flex-1">Dodaj język z pliku (.json)…</span></button>` +
    `<button class="${it}" data-lang-tpl>${ic('download', 'w-4 h-4')}<span class="flex-1">Pobierz szablon do tłumaczenia (.json)</span></button>`;
}
$('#btn-lang').addEventListener('click', e => {
  e.stopPropagation();
  if (!langMenu.classList.contains('hidden')) { closeLangMenu(); return; }
  renderLangMenu(); langMenu.classList.remove('hidden');
  const r = ($('#btn-setup') || e.currentTarget).getBoundingClientRect();   // ukryty przycisk języka nie ma położenia – menu kotwiczy się przy zębatce
  langMenu.style.left = Math.max(8, Math.min(r.left, innerWidth - 264)) + 'px'; langMenu.style.top = r.bottom + 4 + 'px';
});
langMenu.addEventListener('click', e => {
  const sel = e.target.closest('[data-lang]'), del = e.target.closest('[data-lang-del]');
  if (sel) { PB.i18n.setLang(sel.dataset.lang); closeLangMenu(); return; }
  if (del) { const code = del.dataset.langDel; askDel('Usunąć ten język z przeglądarki?', (PB.i18n.langs[code] || {}).name).then(v => { if (v) { PB.i18n.removePack(code); renderLangMenu(); } }); return; }
  if (e.target.closest('[data-lang-tpl]')) {
    closeLangMenu();
    saveBlob(new Blob([JSON.stringify(PB.i18n.template(), null, 2)], { type: 'application/json' }), 'panelbuilder-jezyk-szablon.json').then(ok => { if (ok) toast('Zapisano szablon tłumaczenia'); });
    return;
  }
  if (e.target.closest('[data-lang-add]')) {
    closeLangMenu();
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      f.text().then(txt => {
        const code = PB.i18n.addPack(JSON.parse(txt)); PB.i18n.setLang(code);
        toast('Dodano język: ' + PB.i18n.langs[code].name);
      }).catch(() => toast('To nie jest poprawny plik języka (.json)'));
    };
    inp.click();
  }
});
document.addEventListener('pointerdown', e => { if (!langMenu.classList.contains('hidden') && !e.target.closest('#lang-menu, #btn-lang, #btn-setup')) closeLangMenu(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLangMenu(); });
PB.i18n.listeners.push(() => { updateLangBtn(); if (typeof renderInspector === 'function') { try { refresh(); } catch (e) { pbWarn('odświeżenie po zmianie języka', e); } } });
function initTop() {
  $('#btn-undo').innerHTML = ic('undo'); $('#btn-redo').innerHTML = ic('redo'); $('#btn-hist').innerHTML = ic('history');
  $('#btn-grid').innerHTML = `${ic('grid')} Siatka`; $('#btn-guides').innerHTML = `${ic('guides')} Linie`;
  $('#zoom-out').innerHTML = ic('minus'); $('#zoom-in').innerHTML = ic('plus'); $('#zoom-fit').innerHTML = ic('fit');
  $('#btn-save').innerHTML = `${ic('download')} Zapisz ${ic('chevron', 'w-3.5 h-3.5')}`; $('#btn-example').innerHTML = `${ic('sparkles')} Szablony`; $('#btn-clear').innerHTML = `${ic('trash')} Wyczyść`; $('#btn-new').innerHTML = `${ic('file')} Nowy`; $('#btn-load').innerHTML = `${ic('upload')} Wczytaj ${ic('chevron', 'w-3.5 h-3.5')}`;
  $('#btn-preview').innerHTML = `${ic('play')} Podgląd`;
  applyTheme(localStorage.getItem('panelbuilder_theme') === 'light'); updateLangBtn();
  $('#btn-cb-copy').innerHTML = `${ic('copy')} Kopiuj`; $('#btn-cb-paste').innerHTML = `${ic('paste')} Wstaw`;
  buildToolbar(); toolbarCompactInit();
}
$('#btn-undo').addEventListener('click', undo);
$('#btn-redo').addEventListener('click', redo);
/* Historia zmian: lista kroków cofania z opisem (liczonym z różnicy między kolejnymi migawkami); kliknięcie wraca do wybranego kroku */
const histPop = document.createElement('div');
histPop.id = 'hist-pop'; histPop.setAttribute('role', 'listbox'); histPop.setAttribute('aria-label', 'Historia zmian');
histPop.className = 'fixed z-[150] hidden max-h-[60vh] w-72 overflow-auto rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
document.body.appendChild(histPop);
const closeHist = () => histPop.classList.add('hidden');
function histLabels() {
  const nm = e => (TYPES[e.type] && TYPES[e.type].name) || e.type;
  let prev = null;
  return hist.map(s => {
    const cur = JSON.parse(s), out = !prev ? 'Stan początkowy' : (() => {
      const pm = new Map(prev.elements.map(e => [e.id, JSON.stringify(e)])), cm = new Map(cur.elements.map(e => [e.id, JSON.stringify(e)]));
      const add = cur.elements.filter(e => !pm.has(e.id)), del = prev.elements.filter(e => !cm.has(e.id)), chg = cur.elements.filter(e => pm.has(e.id) && pm.get(e.id) !== cm.get(e.id));
      const lab = (pre, l) => l.length === 1 ? `${pre}: ${nm(l[0])}` : `${pre} elementy: ${l.length}`;
      return add.length ? lab('Dodano', add) : del.length ? lab('Usunięto', del) : chg.length ? lab('Zmieniono', chg) : 'Zmiana ustawień panelu';
    })();
    prev = cur; return out;
  });
}
function renderHist() {
  const L = histLabels();
  histPop.innerHTML = L.map((t, i) => `<button role="option" aria-selected="${i === hi}" data-hi="${i}" class="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-ink-800 ${i === hi ? 'bg-ink-800 text-ink-50' : i > hi ? 'text-ink-500' : 'text-ink-300'}"><span class="w-6 shrink-0 text-right text-[10px] text-ink-500">${i + 1}</span><span class="min-w-0 flex-1 truncate">${esc(t)}</span></button>`).reverse().join('');
}
$('#btn-hist').addEventListener('click', () => {
  if (!histPop.classList.contains('hidden')) { closeHist(); return; }
  renderHist();
  const r = $('#btn-hist').getBoundingClientRect(); histPop.style.left = Math.max(8, r.left) + 'px'; histPop.style.top = r.bottom + 6 + 'px';
  histPop.classList.remove('hidden');
  const cur = histPop.querySelector('[aria-selected="true"]'); if (cur) { cur.focus(); cur.scrollIntoView({ block:'nearest' }); }
});
histPop.addEventListener('click', e => { const b = e.target.closest('[data-hi]'); if (b) { restoreTo(+b.dataset.hi); renderHist(); } });
histPop.addEventListener('keydown', e => {   // strzałki przechodzą po krokach, Enter wraca do kroku, Esc zamyka
  const bs = [...histPop.querySelectorAll('[data-hi]')], i = bs.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' && i < bs.length - 1) { bs[i + 1].focus(); e.preventDefault(); }
  else if (e.key === 'ArrowUp' && i > 0) { bs[i - 1].focus(); e.preventDefault(); }
  else if (e.key === 'Escape') { e.stopPropagation(); closeHist(); $('#btn-hist').focus(); }   // bez tego Esc odznaczałby też element na płótnie
});
document.addEventListener('pointerdown', e => { if (!histPop.classList.contains('hidden') && !e.target.closest('#hist-pop, #btn-hist')) closeHist(); });
// po kliknięciu kroku lista się przerysowuje i traci fokus, więc Esc łapiemy na poziomie dokumentu (faza przechwytywania)
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !histPop.classList.contains('hidden')) { e.stopPropagation(); closeHist(); }
}, true);
{
  const gs = $('#grid-step'), steps = [...new Set([1, 2, 4, 5, 8, 10, 12, 16, 20, 24, 25, 32, 40, 50, GRID])].sort((a, b) => a - b);
  gs.innerHTML = steps.map(n => `<option value="${n}">${n} px</option>`).join(''); gs.value = GRID;
  gs.addEventListener('change', () => { GRID = +gs.value; try { localStorage.setItem('panelbuilder_grid', GRID); } catch {} renderBoard(); toast('Skok siatki: ' + GRID + ' px'); });
}
$('#btn-grid').addEventListener('click', e => { ui.grid = !ui.grid; e.currentTarget.classList.toggle('btn-on', ui.grid); renderBoard(); });
$('#btn-guides').addEventListener('click', e => { ui.guides = !ui.guides; e.currentTarget.classList.toggle('btn-on', ui.guides); });
$('#zoom-in').addEventListener('click', () => setZoom(ui.zoom + .1));
$('#zoom-out').addEventListener('click', () => setZoom(ui.zoom - .1));
$('#zoom-label').addEventListener('click', () => setZoom(1));
$('#zoom-fit').addEventListener('click', fitZoom);
$('#btn-preview').addEventListener('click', () => setLive(!ui.live));
$('#btn-clear').addEventListener('click', () => { if (ui.live) return; if (!elements.length) return toast('Panel jest już pusty'); const n = elements.length; elements = []; commit(); setSel([]); refresh(); toast('Wyczyszczono panel: usunięto ' + n + ' el. (Ctrl+Z cofa)'); });
$('#btn-new').addEventListener('click', () => { if (elements.length || tabs.length > 1) newTab(true); else toast('Ta karta jest już pusta'); });
$('#file-loader').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  e.target.value = ''; fileLoad(f, null);
});
/* Stary przycisk „Przykład” zastąpiła galeria (js/io/templates.js + examples/manifest.js). Poniższy kod – już nie podpięty – został jako wzór. */
const legacyExample = () => {
  if (elements.length) newTab();
  panel = { ...DEFAULT_PANEL(), title:'Rezerwacja wizyty', width:640, height:440, bgColor:'#f1f5f9', aiDescription:'Formularz rezerwacji wizyty. Użytkownik podaje dane kontaktowe, wybiera usługę i priorytet, ustawia opcje powiadomień oraz termin w kalendarzu. „Zarezerwuj” waliduje pola i wysyła rezerwację, „Anuluj” czyści formularz.' };
  nextId = 1; elements = [];
  const add = (type, aiId, aiNote, x, y, w, h, label, extra = {}) => { elements.push(mk(type, { aiId, aiNote, x, y, w, h, label, ...extra })); };
  const lab = (aiId, x, y, text) => add('text', aiId, 'Etykieta pola', x, y, 280, 20, text, { fontSize:12, fontWeight:'600', textColor:'#475569' });
  add('box', 'header_bg', 'Tło nagłówka', 0, 0, 640, 68, '', { bgColor:'#1e3a8a', radius:0, borderWidth:0 });
  add('heading', 'title_booking', 'Tytuł formularza', 24, 10, 400, 30, 'Rezerwacja wizyty', { fontSize:22, textColor:'#ffffff' });
  add('text', 'subtitle', 'Podtytuł', 24, 40, 400, 20, 'Wybierz termin i uzupełnij dane kontaktowe', { fontSize:12, textColor:'#bfdbfe' });
  add('box', 'card_left', 'Karta z danymi kontaktowymi', 16, 84, 296, 340, '', { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10, boxShadow:true });
  add('box', 'card_right', 'Karta z wyborem terminu', 328, 84, 296, 340, '', { bgColor:'#ffffff', borderWidth:1, borderColor:'#e2e8f0', radius:10, boxShadow:true });
  lab('lbl_name', 32, 96, 'Imię i nazwisko');
  add('input', 'input_name', 'Pole wymagane: imię i nazwisko klienta', 32, 118, 264, 34, '', { placeholder:'Jan Kowalski' });
  lab('lbl_email', 32, 160, 'Adres e-mail');
  add('input', 'input_email', 'Pole wymagane: poprawny adres e-mail', 32, 182, 264, 34, '', { placeholder:'jan@example.com', inputType:'email' });
  lab('lbl_service', 32, 224, 'Rodzaj usługi');
  add('select', 'select_service', 'Wybór rodzaju usługi', 32, 246, 264, 34, 'Konsultacja, Przegląd, Serwis, Montaż');
  lab('lbl_priority', 32, 288, 'Priorytet');
  add('slider', 'slider_priority', 'Priorytet zgłoszenia 0–100', 32, 310, 264, 24, '', { value:60 });
  add('checkbox', 'chk_sms', 'Wysyłaj przypomnienie SMS dzień przed wizytą', 32, 342, 264, 28, 'Przypomnienie SMS', { checked:true });
  add('switch', 'sw_email', 'Włącza powiadomienia e-mail o zmianach terminu', 32, 374, 264, 30, 'Powiadomienia e-mail', { checked:true });
  lab('lbl_date', 344, 96, 'Data wizyty');
  add('date', 'date_visit', 'Wybrana data wizyty – zsynchronizowana z kalendarzem', 344, 118, 264, 34, '', { value:'2026-12-18' });
  add('calendar', 'calendar_visit', 'Kalendarz wyboru terminu; kliknięcie dnia ustawia pole daty', 344, 164, 264, 200, '', { value:'2026-12-18', accent:'#2563eb' });
  add('button', 'btn_cancel', 'Czyści formularz', 344, 378, 110, 36, 'Anuluj', { bgColor:'#e2e8f0', textColor:'#334155', fontWeight:'600', textAlign:'center', radius:8 });
  add('button', 'btn_book', 'Waliduje formularz i wysyła rezerwację', 466, 378, 142, 36, 'Zarezerwuj', { bgColor:'#2563eb', textColor:'#ffffff', fontWeight:'700', textAlign:'center', radius:8 });
  selIds = []; commit(); refresh(); fitZoom(); toast('Załadowano przykład: Rezerwacja wizyty');
};


/* Menu ustawień (zębatka): motyw, język, napisy pod ikonami i przewodnik w jednym miejscu.
   Oryginalne przyciski zostają ukryte w #setup-src i są uruchamiane programowo, więc ich obsługa się nie zmienia. */
const setupMenu = document.createElement('div');
setupMenu.id = 'setup-menu'; setupMenu.setAttribute('role', 'menu');
setupMenu.className = 'fixed z-[150] hidden w-64 rounded-lg border border-ink-600 bg-ink-900 p-1 shadow-2xl';
document.body.appendChild(setupMenu);
const setupBtn = $('#btn-setup');
if (setupBtn) setupBtn.innerHTML = ic('gear');
const closeSetup = () => { setupMenu.classList.add('hidden'); if (setupBtn) setupBtn.setAttribute('aria-expanded', 'false'); };
// zajęte miejsce w pamięci przeglądarki z podziałem na to, co je zajmuje
function storageInfo() {
  const photos = Object.entries(usedImgs(allElements())).reduce((a, [k, v]) => a + (imgSaved.has(k) ? v.length : 0), 0), u = storageUse(), mb = n => { const s = (n / 1048576).toFixed(1); return PB.i18n.lang === 'en' ? s : s.replace('.', ','); }, lim = 5;   // 5 MB to typowy limit; powyżej niego przeglądarka ma widocznie większy
  const over = u.total > lim * 1048576, pct = Math.min(100, Math.round(u.total / (lim * 1048576) * 100)), col = saveFail ? 'bg-red-500' : saveLow || (!over && pct >= 80) ? 'bg-amber-400' : 'bg-emerald-500';
  const rows = [['tabs', 'Karty'], ['templates', 'Moje szablony'], ['components', 'Komponenty'], ['icons', 'Moje ikony'], ['other', 'Pozostałe']].filter(([k]) => u[k] >= 52429);
  return `<div class="px-2.5 py-1.5 text-[11px] text-ink-400" id="storage-info"><div class="flex justify-between gap-2"><span>Pamięć przeglądarki</span><span>${over ? `${mb(u.total)} MB` : `${mb(u.total)} z ok. ${lim} MB`}</span></div>` +
    (over ? '' : `<div class="my-1 h-1.5 overflow-hidden rounded bg-ink-700"><div class="h-full ${col}" style="width:${Math.max(1, pct)}%"></div></div>`) +
    rows.map(([k, n]) => `<div class="flex justify-between gap-2 text-ink-500"><span>${n}</span><span>${mb(u[k])} MB</span></div>`).join('') + (photos >= 52429 ? `<div class="mt-1 flex justify-between gap-2 border-t border-ink-700 pt-1"><span>Zdjęcia kart (osobna, większa pamięć)</span><span>${mb(photos)} MB</span></div>` : '') + '</div>';
}
function renderSetupMenu() {
  const light = document.documentElement.classList.contains('theme-light'), compact = $('#toolbar').classList.contains('compact');
  const row = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-xs text-ink-100 hover:bg-ink-800';
  const item = (k, icon, text, right = '') => `<button type="button" role="menuitem" class="${row}" data-setup="${k}">${icon}<span class="flex-1">${text}</span>${right}</button>`;
  setupMenu.innerHTML =
    item('cmd', ic('search', 'w-4 h-4'), 'Wyszukiwarka poleceń', '<span class="text-[10px] text-ink-500" data-no-i18n>Ctrl+K</span>') +
    item('theme', ic(light ? 'moon' : 'sun', 'w-4 h-4'), light ? 'Przełącz na motyw ciemny' : 'Przełącz na motyw jasny') +
    item('lang', ic('globe', 'w-4 h-4'), 'Język interfejsu', `<span class="rounded bg-ink-700 px-1.5 py-0.5 text-[10px] font-bold text-ink-200" data-no-i18n>${PB.i18n.lang.toUpperCase()}</span>`) +
    item('labels', '<span class="w-4 text-center text-[10px] font-bold" data-no-i18n>Aa</span>', 'Pokaż napisy pod ikonami narzędzi', compact ? '' : '<span class="text-emerald-400" data-no-i18n>✓</span>') +
    '<div class="my-1 border-t border-ink-700"></div>' +
    item('help', '<span class="w-4 text-center font-bold">?</span>', 'Przewodnik: jak zacząć') +
    '<div class="my-1 border-t border-ink-700"></div>' + storageInfo() +
    '<div class="my-1 border-t border-ink-700"></div>' +
    `<button type="button" role="menuitem" class="${row} !text-red-400" data-setup="reset" title="Usuwa wszystkie dane programu z tej przeglądarki (karty, własne szablony, komponenty i ikony, ustawienia) oraz pamięć podręczną aplikacji">${ic('trash', 'w-4 h-4')}<span class="flex-1">Zresetuj program</span></button>`;
}
if (setupBtn) {
  setupBtn.addEventListener('click', e => {
    e.stopPropagation();
    if (!setupMenu.classList.contains('hidden')) { closeSetup(); return; }
    renderSetupMenu(); setupMenu.classList.remove('hidden'); setupBtn.setAttribute('aria-expanded', 'true');
    const r = setupBtn.getBoundingClientRect();
    setupMenu.style.left = Math.max(8, Math.min(r.left, innerWidth - 264)) + 'px'; setupMenu.style.top = r.bottom + 4 + 'px';
    const f = setupMenu.querySelector('[role=menuitem]'); if (f) f.focus();
  });
  setupMenu.addEventListener('click', e => {
    const b = e.target.closest('[data-setup]'); if (!b) return;
    closeSetup();
    if (b.dataset.setup === 'cmd') { openCmd(); return; }
    if (b.dataset.setup === 'reset') { setTimeout(resetProgram, 0); return; }   // resetProgram pyta o potwierdzenie
    const src = { theme:'#btn-theme', lang:'#btn-lang', labels:'#tb-labels', help:'#btn-help' }[b.dataset.setup];
    if (src) setTimeout(() => $(src).click(), 0);   // po zamknięciu menu, żeby okno języka nie zamknęło się przy tym samym kliknięciu
  });
  setupMenu.addEventListener('keydown', e => {
    const items = [...setupMenu.querySelectorAll('[role=menuitem]')], i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeSetup(); setupBtn.focus(); }
  });
  document.addEventListener('pointerdown', e => { if (!setupMenu.classList.contains('hidden') && !e.target.closest('#setup-menu, #btn-setup')) closeSetup(); });
}

/* Paski przewijane w poziomie (górny i narzędzi) bez suwaków: zanikanie przy krawędzi pokazuje, że za nią są kolejne przyciski */
function scrollFade(el) {
  if (!el) return;
  const upd = () => {
    const l = el.scrollLeft > 2, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    el.style.setProperty('--fl', l ? '28px' : '0px'); el.style.setProperty('--fr', r ? '28px' : '0px');
  };
  el.addEventListener('scroll', upd, { passive: true });
  new ResizeObserver(upd).observe(el);
  new MutationObserver(upd).observe(el, { childList: true, subtree: true });   // pasek narzędzi jest budowany od nowa
  window.addEventListener('resize', upd); upd();
}
scrollFade($('#topbar-main')); scrollFade($('#toolbar'));
