'use strict';
/* =====================================================================
   WYSZUKIWARKA POLECEŃ (Ctrl+K): jedno okienko do uruchamiania funkcji, wyboru narzędzi, wstawiania elementów,
   zmiany motywu, otwierania szablonów i przechodzenia do ustawień panelu lub innej karty.
   Lista powstaje przy otwarciu z tych samych źródeł co przyciski, więc nowy element lub motyw pojawia się tu sam.
   ===================================================================== */
let cmdItems = [], cmdHits = [], cmdCur = 0, cmdBack = null;
const cmdRecent = [];   // tylko do zamknięcia programu
const CMD_MAX = 60;
const cmdNorm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');   // „zolty” znajduje też „żółty”

// akcja interfejsu bez przycisku na ekranie – obsługa zostaje w jednym miejscu (actions.js)
function cmdAct(act) { const b = document.createElement('button'); b.dataset.act = act; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }
function cmdSection(id) {
  if (panelCtl.right.isCollapsed()) panelCtl.right.set(false);
  if (ui.tool !== 'select') setTool('select');
  ui.open.add(id); setSel([]); renderInspector();
  const d = inspector.querySelector(`[data-sec="${id}"]`); if (!d) return;
  d.scrollIntoView({ block:'start' }); d.querySelector('summary').focus({ preventScroll:true });
}
function cmdTab(id) { if (panelCtl.right.isCollapsed()) panelCtl.right.set(false); renderInspector(); setInspTab(id, true); }

/* pozycja: [nazwa, ikona, działanie (nazwa akcji lub funkcja), dodatkowe słowa po polsku i angielsku, skrót] */
function cmdBuild() {
  const out = [], sel = selected(), many = sel.length > 1;
  const add = (grp, rows) => rows.forEach(([name, icon, run, kw = '', key = '', raw = false]) => out.push({ grp, name, icon, key, raw, id:grp + '|' + name, run:typeof run === 'string' ? () => cmdAct(run) : run,
    hay:cmdNorm([name, raw ? '' : PB.i18n.t(name), kw, grp, PB.i18n.t(grp)].join(' ')), names:[cmdNorm(name), raw ? '' : cmdNorm(PB.i18n.t(name))] }));
  if (sel.length) add('Zaznaczone', [
    ['Duplikuj', 'copy', 'dup', 'powiel kopia copy', 'Ctrl + D'], ['Usuń zaznaczone', 'trash', 'del', 'skasuj remove', 'Delete'],
    ...(many ? [['Grupuj', 'layers', 'group', 'połącz razem', 'Ctrl + G']] : []), ...(sel.some(x => x.groupId) ? [['Rozgrupuj', 'layers', 'ungroup', 'rozdziel', 'Ctrl + Shift + G']] : []),
    ...(sel.length === 2 ? [['Połącz strzałką', 'arrow', 'connect', 'łącznik connector', 'Ctrl + L']] : []),
    [sel.every(x => x.shared) ? 'Rozdziel wspólny element' : 'Wspólny na wszystkich kartach', 'layers', 'shared', 'nagłówek logo stopka header footer all tabs'],
    [sel[0].locked ? 'Odblokuj' : 'Zablokuj', 'lock', 'lock', 'blokada'], ['Na wierzch', 'front', 'z:front', 'kolejność warstwa order'], ['Na spód', 'back', 'z:back', 'kolejność warstwa order'],
    ['Powiel w siatce…', 'grid', 'grid', 'kopie rozmnóż'], ['Zapisz jako komponent…', 'copy', 'savecomp', 'własny element'],
    ['Efekty', 'sparkles', () => cmdTab('fx'), 'cień poświata szkło rozmycie shadow glow blur'], ['Animacja', 'play', () => cmdTab('anim'), 'ruch motion'], ['Akcje', 'bolt', () => cmdTab('act'), 'styl widoczność warunek pokaż ukryj visibility']
  ]);
  add('Plik', [
    ['Nowa karta', 'file', () => $('#btn-new').click(), 'pusty panel nowy projekt'],
    ['Duplikuj kartę', 'copy', () => dupTab(activeTab), 'kopia panelu copy'],
    ...(tabs[0].id !== activeTab ? [['Przesuń kartę w lewo', 'file', () => moveTabBy(activeTab, -1), 'kolejność order']] : []), ...(tabs[tabs.length - 1].id !== activeTab ? [['Przesuń kartę w prawo', 'file', () => moveTabBy(activeTab, 1), 'kolejność order']] : []),
    ['Szablony', 'sparkles', openTplModal, 'przykłady galeria wzory'],
    ['Wczytaj projekt', 'upload', () => $('#file-loader').click(), 'otwórz plik html json import load'], ['Wczytaj PDF jako podkład', 'upload', () => $('#pdf-loader').click(), 'otwórz import tło'], ['Wczytaj SVG jako kształty', 'upload', () => $('#svg-loader').click(), 'otwórz import wektor'],
    ['Zapisz projekt (.json)', 'download', () => cmdAct(tabs.length > 1 ? 'dljsonall' : 'dljson'), 'wszystkie karty kopia', 'Ctrl + S'],
    ['Zapisz HTML', 'download', 'dlhtml', 'strona www eksport web page export'], ['Zapisz HTML – wszystkie karty z menu', 'download', 'dlsite', 'strona www eksport witryna website export'],
    ['Kopiuj fragment HTML', 'copy', 'fragcopy', 'wstaw na stronę osadź embed'], ['Zapisz fragment HTML', 'download', 'fragdl', 'osadź embed'], ['Kopiuj kod iframe', 'copy', 'ifrcopy', 'osadź ramka embed'], ['Zapisz kod iframe', 'download', 'ifrdl', 'osadź ramka embed'],
    ['Zapisz PDF – ta karta, A4', 'download', 'pdf:A4', 'drukuj wydruk print'], ['Zapisz PDF – ta karta, A3', 'download', 'pdf:A3', 'drukuj wydruk print'], ['Zapisz PDF – wszystkie karty, A4', 'download', 'pdfall:A4', 'drukuj wydruk print'], ['Zapisz PDF – wszystkie karty, A3', 'download', 'pdfall:A3', 'drukuj wydruk print'],
    ['Zapisz SVG', 'download', 'svg', 'wektor eksport vector export'], ...Object.entries(IMG_FORMATS).map(([k, f]) => ['Zapisz obraz ' + f.label, 'download', 'imgout:' + k, 'zdjęcie grafika eksport picture export ' + f.ext]),
    ['Kopiuj panel jako obraz', 'copy', 'panelcopy', 'schowek clipboard'], ['Zrzut ekranu', 'camera', 'shot', 'zdjęcie ekran okno capture'], ['Wstaw zdjęcie…', 'camera', 'insertimg', 'obraz grafika photo']
  ]);
  add('Edycja', [
    ...(hi > 0 ? [['Cofnij', 'undo', undo, 'wstecz back', 'Ctrl + Z']] : []), ...(hi < hist.length - 1 ? [['Ponów', 'redo', redo, 'dalej', 'Ctrl + Y']] : []), ['Historia zmian', 'history', () => $('#btn-hist').click(), 'cofnij kroki'],
    ['Znajdź i zamień', 'search', openFind, 'szukaj tekst search', 'Ctrl + F'], ['Zaznacz wszystko', 'rsel', () => setSel(elements.filter(x => !isHid(x)).map(x => x.id)), '', 'Ctrl + A'],
    ['Wklej', 'paste', 'cbpaste', 'schowek clipboard', 'Ctrl + V'], ['Dopasuj panel do elementów', 'crop', 'panel:fit', 'przytnij rozmiar trim size'], ['Wyczyść panel', 'trash', () => $('#btn-clear').click(), 'usuń wszystko']
  ]);
  add('Widok', [
    ['Podgląd', 'play', () => setLive(true), 'test sprawdź', 'Ctrl + Enter'], ['Otwórz gotową stronę w przeglądarce', 'newwin', 'siteopen', 'podgląd test wszystkie karty witryna preview website', 'Ctrl + Shift + Enter'], ['Dopasuj do okna', 'fit', fitZoom, 'zoom powiększenie skala', 'Ctrl + 0'], ['Siatka', 'grid', () => $('#btn-grid').click(), 'przyciąganie snap'], ['Linie wyrównania', 'guides', () => $('#btn-guides').click(), 'przyciąganie prowadnice snap'],
    ['Zwiń lub rozwiń lewy panel', 'layers', panelCtl.left.toggle, 'ukryj pokaż hide show', 'Alt + 1'], ['Zwiń lub rozwiń prawy panel', 'layers', panelCtl.right.toggle, 'ukryj pokaż hide show', 'Alt + 2'],
    ['Motyw: ciemny / jasny', 'moon', () => $('#btn-theme').click(), 'wygląd programu kolory'], ['Język interfejsu', 'text', () => $('#btn-lang').click(), 'polski angielski polish english'], ['Pokaż napisy pod ikonami narzędzi', 'text', 'tblabels', 'pasek etykiety'],
    ['Skróty klawiszowe', 'gear', openShortcuts, 'klawisze pomoc help keys', '?'], ['Przewodnik: jak zacząć', 'sparkles', openWelcome, 'pomoc instrukcja help']
  ]);
  add('Ustawienia panelu', [
    ['p-main', 'Wymiary i tło', 'rozmiar format A4 A3 A5 nazwa kolor tła size background'], ['p-theme', 'Motywy kolorystyczne', 'własny motyw kolory'], ['p-colors', 'Kolory projektu', 'paleta marka palette brand'], ['p-canvas', 'Marginesy i dopasowanie', 'margines'],
    ['p-scale', 'Skala rysunku (wymiary)', 'rysunek techniczny 1:10'], ['p-mobile', 'Eksport HTML na telefonie', 'mobilny responsywny mobile responsive'], ['p-card', 'Strona z kilku kart', 'menu witryna website'], ['p-pdf', 'Stopka w PDF', 'numer strony page number'],
    ['p-form', 'Dane formularza', 'pamiętaj zapamiętaj remember'], ['p-locale', 'Język i format panelu', 'data liczby kalendarz date numbers'], ['p-a11y', 'Dostępność', 'audyt kontrast wcag'], ['p-guides', 'Linijki i prowadnice', 'linijka']
  ].map(([id, name, kw]) => [name, 'gear', () => cmdSection(id), kw]));
  add('Element', $$('#palette [data-type]').map(b => { const id = b.dataset.type, st = id.startsWith('stamp:') ? STAMPS[id.slice(6)] : null, m = st || TOOLS[id] || TYPES[id]; return [m.name, st ? st.icon : TOOLS[id] ? TOOLS[id].icon : id, () => b.click(), (m.pl || '') + ' ' + PB.i18n.t(m.pl || '') + ' dodaj wstaw insert']; }));
  add('Komponent', compList().map(c => [c.name, 'copy', () => insertComponent(c.id), '', '', true]));
  add('Narzędzie', [['Wybierz', 'cursor', () => setTool('select'), 'strzałka kursor zaznacz', 'V'],
    ...Object.entries({ ...TOOLS, ...REGION_DEF }).filter(([id]) => id !== 'rect' && id !== 'ellipse').map(([id, t]) => [id === 'rsel' ? 'Zaznaczenie prostokątne' : t.name, t.icon, () => setTool(id), 'rysuj draw', t.key.toUpperCase()])]);
  add('Kształt', SHAPE_LIST.map(([id, n]) => [n, 'shape', () => { ui.shapeKind = id; setTool('shapes'); }, 'rysuj figura draw']));
  add('Motyw', [...THEMES, ...themesOwn()].map(t => [t.name, 'sun', () => applyPanelTheme(t.id), 'kolory', '', /^own_/.test(t.id)]));
  add('Szablon', tplAll().map(t => [t.name, 'file', () => useTemplate(t), t.mine ? 'moje' : [t.cat, PB.i18n.t(t.cat)].join(' '), '', !!t.mine]));
  add('Karta', tabs.filter(t => t.id !== activeTab).map(t => [t.panel.title || '–', 'file', () => switchTab(t.id), 'przejdź otwórz', '', true]));
  return out;
}
// najpierw nazwa zaczynająca się od wpisanego tekstu, potem początek słowa w nazwie, na końcu słowa dodatkowe
function cmdFind(q) {
  const s = cmdNorm(q).trim(), w = s.split(/\s+/);
  if (!s) { const rec = cmdRecent.map(id => cmdItems.find(c => c.id === id)).filter(Boolean); return [...rec, ...cmdItems.filter(c => !rec.includes(c))]; }
  const rank = c => Math.min(...c.names.map(n => !n ? 9 : n.startsWith(s) ? 0 : w.every(x => (' ' + n).includes(' ' + x)) ? 1 : w.every(x => n.includes(x)) ? 2 : 3));
  return cmdItems.filter(c => w.every(x => c.hay.includes(x))).map((c, i) => [rank(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
function cmdMark(i, scroll) {
  const l = $('#cmd-list'), rows = l.children; if (!cmdHits.length) return;
  if (rows[cmdCur]) rows[cmdCur].setAttribute('aria-selected', 'false');
  cmdCur = (i + cmdHits.length) % cmdHits.length;
  rows[cmdCur].setAttribute('aria-selected', 'true'); $('#cmd-q').setAttribute('aria-activedescendant', 'cmd-' + cmdCur);
  if (scroll) rows[cmdCur].scrollIntoView({ block:'nearest' });
}
function cmdRender() {
  const all = cmdFind($('#cmd-q').value), l = $('#cmd-list'); cmdHits = all.slice(0, CMD_MAX); cmdCur = 0;
  l.innerHTML = cmdHits.map((c, i) => `<div role="option" id="cmd-${i}" data-cmd="${i}" aria-selected="false" class="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-xs text-ink-100 aria-selected:bg-ink-700">${ic(c.icon, 'w-4 h-4 shrink-0')}<span class="min-w-0 flex-1 truncate" ${c.raw ? 'data-no-i18n' : ''}>${esc(c.name)}</span>` +
    `${c.key ? `<kbd class="shrink-0 rounded border border-ink-600 bg-ink-800 px-1.5 py-0.5 text-[10px] text-ink-300" data-no-i18n>${c.key}</kbd>` : ''}<span class="shrink-0 text-[10px] text-ink-500">${c.grp}</span></div>`).join('');
  l.scrollTop = 0; $('#cmd-q').removeAttribute('aria-activedescendant');
  $('#cmd-info').textContent = !all.length ? 'Brak wyników' : all.length > CMD_MAX ? 'Wpisz więcej, aby zawęzić listę' : '';
  cmdMark(0);
}
function closeCmd(focusBack) { const m = $('#cmd-modal'); if (!m) return; m.remove(); if (focusBack && cmdBack && cmdBack.isConnected) cmdBack.focus({ preventScroll:true }); cmdBack = null; }
function cmdRun(i) {
  const c = cmdHits[i]; if (!c) return;
  if (!c.raw) {   // karty i komponenty mogą mieć takie same nazwy, więc ich nie zapamiętujemy
    const at = cmdRecent.indexOf(c.id); if (at >= 0) cmdRecent.splice(at, 1);
    cmdRecent.unshift(c.id); cmdRecent.length = Math.min(cmdRecent.length, 5);
  }
  closeCmd(); c.run();
}
function openCmd() {
  if (ui.live || ui.crop || $('#cmd-modal, #sc-modal, #tpl-modal, #welcome-modal')) return;
  cmdBack = document.activeElement; cmdItems = cmdBuild();
  const m = document.createElement('div'); m.id = 'cmd-modal'; m.className = 'fixed inset-0 z-[190] flex items-start justify-center bg-black/50 p-4 pt-[10vh]';
  m.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Wyszukiwarka poleceń" class="flex max-h-[70vh] w-[560px] max-w-full flex-col gap-2 rounded-xl border border-ink-600 bg-ink-900 p-3 shadow-2xl">
    <div class="flex items-center gap-2"><input class="field flex-1" id="cmd-q" type="text" role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="Wpisz, co chcesz zrobić, np. PDF, motyw, tabela" aria-label="Wyszukiwarka poleceń"><button type="button" class="ib" data-cmd-close title="Zamknij (Esc)">${ic('x', 'w-4 h-4')}</button></div>
    <div role="listbox" id="cmd-list" aria-label="Polecenia" class="min-h-0 flex-1 overflow-y-auto"></div><p id="cmd-info" role="status" class="px-1 text-[11px] text-ink-500 empty:hidden"></p></div>`;
  m.addEventListener('input', cmdRender);
  m.addEventListener('mousemove', e => { const r = e.target.closest('[data-cmd]'); if (r && +r.dataset.cmd !== cmdCur) cmdMark(+r.dataset.cmd); });
  m.addEventListener('click', e => {
    e.stopPropagation();   // to samo kliknięcie nie może zamknąć okna, które właśnie otworzyło polecenie
    const r = e.target.closest('[data-cmd]');
    if (r) cmdRun(+r.dataset.cmd); else if (e.target === m || e.target.closest('[data-cmd-close]')) closeCmd(true);
  });
  m.addEventListener('keydown', e => {
    const step = { ArrowDown:1, ArrowUp:-1, PageDown:8, PageUp:-8 }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); closeCmd(true); }
    else if (step) { e.preventDefault(); cmdMark(Math.abs(step) > 1 ? clamp(cmdCur + step, 0, cmdHits.length - 1) : cmdCur + step, true); }
    else if (e.key === 'Enter' && !e.isComposing && !e.target.closest('button')) { e.preventDefault(); cmdRun(cmdCur); }
    else if (e.key === 'Tab') { e.preventDefault(); (e.target.id === 'cmd-q' ? m.querySelector('[data-cmd-close]') : $('#cmd-q')).focus(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') closeCmd();   // Ctrl+F otworzył już okno „Znajdź i zamień”
    e.stopPropagation();   // litery i Delete nie mogą trafić do płótna
  });
  document.body.appendChild(m); cmdRender(); $('#cmd-q').focus();
}
// w edytowanym tekście Ctrl+K wstawia link, więc tam wyszukiwarki nie otwieramy
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k' || document.activeElement.isContentEditable) return;
  e.preventDefault(); e.stopPropagation(); if ($('#cmd-modal')) closeCmd(true); else openCmd();
}, true);
