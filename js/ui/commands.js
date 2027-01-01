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

// polecenie z sekcji ustawień panelu: najpierw ją otwiera, żeby było widać skutek
const cmdIn = (id, act) => Object.assign(() => { cmdSection(id); cmdAct(act); }, { act });
function cmdLeft(id) { if (panelCtl.left.isCollapsed()) panelCtl.left.set(false); cmdAct('ltab:' + id); $(id === 'layers' ? '#layers-search' : '#palette [data-type]').focus(); }

/* pozycja: [nazwa, ikona, działanie (nazwa akcji lub funkcja), dodatkowe słowa po polsku i angielsku, skrót] */
function cmdBuild() {
  const out = [], sel = selected(), many = sel.length > 1, one = sel.length === 1 ? sel[0] : null, shapes = sel.length === 2 && sel.every(boolOK) || !!(one && one.boolSrc);
  const add = (grp, rows) => rows.forEach(([name, icon, run, kw = '', key = '', raw = false]) => out.push({ grp, name, icon, key, raw, act:typeof run === 'string' ? run : run.act || '', id:grp + '|' + name, run:typeof run === 'string' ? () => cmdAct(run) : run,
    hay:cmdNorm([name, raw ? '' : PB.i18n.t(name), kw, grp, PB.i18n.t(grp)].join(' ')), names:[cmdNorm(name), raw ? '' : cmdNorm(PB.i18n.t(name))] }));
  if (sel.length) add('Zaznaczone', [
    ['Duplikuj', 'copy', 'dup', 'powiel kopia copy', 'Ctrl + D'], ['Usuń zaznaczone', 'trash', 'del', 'skasuj remove', 'Delete'],
    ['Kopiuj', 'copy', () => doCopy(false, false), 'schowek clipboard', 'Ctrl + C'], ['Wytnij', 'cut', () => doCopy(true, false), 'schowek clipboard', 'Ctrl + X'],
    ...(one ? [['Kopiuj wygląd', 'copy', 'stlcopy', 'styl malarz formatów format painter']] : []), ...(ui.painter ? [['Wklej wygląd', 'paste', 'stlpaste', 'styl malarz formatów format painter']] : []),
    ['Wyrównaj do lewej', 'aL', 'align:left', 'układ'], ['Wyśrodkuj poziomo', 'aC', 'align:center', 'wyrównaj środek układ'], ['Wyrównaj do prawej', 'aR', 'align:right', 'układ'],
    ['Wyrównaj do góry', 'aT', 'align:top', 'układ'], ['Wyśrodkuj pionowo', 'aM', 'align:middle', 'wyrównaj środek układ'], ['Wyrównaj do dołu', 'aB', 'align:bottom', 'układ'],
    ...(sel.length > 2 ? [['Rozłóż równo w poziomie', 'dH', 'dist:h', 'odstępy wyrównaj spacing'], ['Rozłóż równo w pionie', 'dV', 'dist:v', 'odstępy wyrównaj spacing'], ['Rozłóż po okręgu', 'ellipse', 'dist:circle', 'koło']] : []),
    ...(many ? [['Ta sama szerokość', 'dH', 'size:w', 'rozmiar wyrównaj'], ['Ta sama wysokość', 'dV', 'size:h', 'rozmiar wyrównaj']] : []),
    ...(sel.some(x => x.rot) ? [['Resetuj obrót', 'undo', 'resetrot', 'kąt rotacja']] : []), ...(sel.some(x => HAS_TEXT.includes(x.type)) ? [['Pogrubienie', 'bold', 'toggle:bold', 'tekst czcionka', 'Ctrl + B'], ['Kursywa', 'italic', 'toggle:italic', 'tekst czcionka'], ['Podkreślenie', 'underline', 'toggle:underline', 'tekst czcionka']] : []),
    ...(one && linkable(one) ? [['Potomek', 'plus', 'addchild', 'mapa myśli blok mind map', 'Tab']] : []),
    ...(shapes ? [['Połącz kształty', 'shapes', 'shop:union', 'suma operacje'], ['Odejmij kształty', 'shapes', 'shop:diff', 'różnica operacje'], ['Część wspólna kształtów', 'shapes', 'shop:inter', 'przecięcie operacje']] : []), ...(one && one.boolSrc ? [['Rozdziel na kształty', 'shapes', 'shop:release', 'operacje']] : []),
    ...(one && isLine(one) && (one.fromId || one.toId) ? [['Odłącz od elementów', 'arrow', 'unlink', 'łącznik']] : []),
    ...(one && one.type === 'image' ? [['Przytnij obraz', 'crop', 'img:crop', 'kadruj zdjęcie'], ...(one.cw || one.ch ? [['Resetuj przycięcie', 'crop', 'img:uncrop', 'kadr zdjęcie']] : []), ['Zmień obraz…', 'upload', 'img:pick', 'podmień zdjęcie'], ['Usuń tło', 'image', 'img:rmbg', 'przezroczyste zdjęcie transparent'], ['Koło (Awatar)', 'ellipse', 'img:avatar', 'okrągłe zdjęcie profilowe'],
      ['Dopasuj panel do obrazu', 'crop', 'img:fitpanel', 'rozmiar zdjęcie'], ['Przywróć proporcje obrazu', 'image', 'img:ratio', 'zdjęcie'], ['Oryginalny rozmiar obrazu', 'image', 'img:orig', 'zdjęcie']] : []),
    ...(one && one.type === 'table' ? [['Wczytaj Excel lub CSV', 'upload', 'tbl:csv', 'dane plik xlsx arkusz tabela'], ['Zapisz tabelę do Excela', 'download', 'tbl:xlsx', 'eksport dane plik xlsx arkusz export'], ['Zapisz tabelę do CSV', 'download', 'tbl:csvout', 'eksport dane plik excel arkusz export'], ...(tcRange(one) ? [['Wypełnij w dół', 'download', 'tc:fill', 'formuła kopiuj komórki tabela fill down']] : []), ...(one.searchBy ? [] : [['Dodaj pole szukania', 'search', 'tbl:addsearch', 'filtr tabela']])] : []), ...(one && one.type === 'chart' ? [['Wczytaj Excel lub CSV', 'upload', 'chartcsv', 'dane plik xlsx arkusz wykres']] : []),
    ...(sel.some(x => x.shared) && shMissing(sel).length ? [['Dodaj do brakujących kart', 'layers', 'sharedadd', 'wspólny shared']] : []), ...(sel.some(x => x.shared) && tabs.length > 1 ? [['Usuń ze wszystkich kart', 'trash', 'sharedel', 'wspólny shared']] : []),
    ...(many ? [['Grupuj', 'layers', 'group', 'połącz razem', 'Ctrl + G']] : []), ...(sel.some(x => x.groupId) ? [['Rozgrupuj', 'layers', 'ungroup', 'rozdziel', 'Ctrl + Shift + G']] : []),
    ...(sel.every(x => x.type === 'blur') ? [['Usuń treść na stałe', 'blur', 'redact', 'ukryj zasłona dane cenzura redact']] : []),
    ...(sel.length === 2 ? [['Połącz strzałką', 'arrow', 'connect', 'łącznik connector', 'Ctrl + L']] : []),
    [sel.every(x => x.shared) ? 'Rozdziel wspólny element' : 'Wspólny na wszystkich kartach', 'layers', 'shared', 'nagłówek logo stopka header footer all tabs'],
    [sel[0].locked ? 'Odblokuj' : 'Zablokuj', 'lock', 'lock', 'blokada'], ['Na wierzch', 'front', 'z:front', 'kolejność warstwa order'], ['Na spód', 'back', 'z:back', 'kolejność warstwa order'],
    ['Powiel w siatce…', 'grid', 'grid', 'kopie rozmnóż'], ['Zapisz jako komponent…', 'copy', 'savecomp', 'własny element'],
    ['Odznacz', 'cursor', () => setSel([]), 'wyczyść zaznaczenie', 'Esc'], ['Właściwości', 'gear', () => cmdTab('props'), 'ustawienia elementu'], ['Treść', 'text', () => cmdTab('content'), 'tekst kliknięcie przejście do karty przewijanie widoczność warunek walidacja pokaż ukryj content click visibility'], ['Efekty', 'sparkles', () => cmdTab('fx'), 'cień poświata szkło rozmycie shadow glow blur'], ['Animacja', 'play', () => cmdTab('anim'), 'ruch motion'], ['Akcje', 'bolt', () => cmdTab('act'), 'styl duplikuj usuń grupuj komponent wspólny style']
  ]);
  if (sel.length) add('Styl', styleLoad().map((s, i) => [s.name, 'copy', 'stluse:' + i, 'zastosuj wygląd style', '', true]));
  add('Plik', [
    ['Nowa karta', 'file', () => $('#btn-new').click(), 'pusty panel nowy projekt'],
    ['Duplikuj kartę', 'copy', () => dupTab(activeTab), 'kopia panelu copy'], ['Zmień nazwę karty', 'pencil', () => renameTab(activeTab), 'tytuł panelu', 'F2'], ['Zamknij kartę', 'x', () => closeTab(activeTab), 'usuń panel close'], ...(tabs.length > 1 ? [['Zamknij pozostałe karty', 'x', () => closeTabs(activeTab, 'others'), 'usuń inne close others'], ...(tabs[tabs.length - 1].id !== activeTab ? [['Zamknij karty po prawej', 'x', () => closeTabs(activeTab, 'right'), 'usuń close right']] : []), ['Zamknij wszystkie karty', 'x', () => closeTabs(activeTab, 'all'), 'usuń close all']] : []), ...(closedTabs.length ? [['Przywróć zamkniętą kartę', 'undo', restoreTabs, 'cofnij zamknięcie otwórz ponownie reopen restore']] : []),
    ...(tabs[0].id !== activeTab ? [['Przesuń kartę w lewo', 'file', () => moveTabBy(activeTab, -1), 'kolejność order']] : []), ...(tabs[tabs.length - 1].id !== activeTab ? [['Przesuń kartę w prawo', 'file', () => moveTabBy(activeTab, 1), 'kolejność order']] : []),
    ['Szablony', 'sparkles', openTplModal, 'przykłady galeria wzory'],
    ['Wczytaj projekt', 'upload', fileOpen, 'otwórz plik html json import load'], ...fileRecent.map((r, i) => [r.name, 'file', () => fileOpenRecent(i), 'ostatni plik wczytaj otwórz recent file', '', true]), ['Kopie zapasowe…', 'history', openBackups, 'przywróć wcześniejsza wersja projektu backup restore version'], ['Wczytaj PDF jako podkład', 'upload', () => openPdf(false), 'otwórz import tło'], ['Wczytaj PDF do edycji', 'upload', () => openPdf(true), 'otwórz import teksty z pdf popraw edytuj'], ['Wczytaj SVG jako kształty', 'upload', () => $('#svg-loader').click(), 'otwórz import wektor'],
    ['Zapisz projekt (.json)', 'download', 'filesave', 'wszystkie karty plik save', 'Ctrl + S'], ['Zapisz projekt jako…', 'copy', 'filesaveas', 'wszystkie karty nowy plik kopia save as', 'Ctrl + Shift + S'], ...(tabs.length > 1 ? [['Zapisz tylko tę kartę (.json)', 'download', 'dljson', 'projekt jedna karta kopia']] : []),
    ['Zapisz HTML', 'download', 'dlhtml', 'strona www eksport web page export'], ['Zapisz HTML – wszystkie karty z menu', 'download', 'dlsite', 'strona www eksport witryna website export'],
    ['Kopiuj fragment HTML', 'copy', 'fragcopy', 'wstaw na stronę osadź embed'], ['Zapisz fragment HTML', 'download', 'fragdl', 'osadź embed'], ['Kopiuj kod iframe', 'copy', 'ifrcopy', 'osadź ramka embed'], ['Zapisz kod iframe', 'download', 'ifrdl', 'osadź ramka embed'],
    ['Pobierz PDF – ta karta', 'download', 'pdfdl', 'wektorowy plik eksport vector file'], ['Pobierz PDF – wszystkie karty', 'download', 'pdfdl:all', 'wektorowy plik eksport vector file'], ['Formularz PDF do wypełniania – ta karta', 'download', 'pdfdl:form', 'pola ankieta umowa eksport fillable form'], ['Formularz PDF do wypełniania – wszystkie karty', 'download', 'pdfdl:formall', 'pola ankieta umowa eksport fillable form'], ['Zapisz PDF – ta karta, A4', 'download', 'pdf:A4', 'drukuj wydruk print'], ['Zapisz PDF – ta karta, A3', 'download', 'pdf:A3', 'drukuj wydruk print'], ['Zapisz PDF – wszystkie karty, A4', 'download', 'pdfall:A4', 'drukuj wydruk print'], ['Zapisz PDF – wszystkie karty, A3', 'download', 'pdfall:A3', 'drukuj wydruk print'], ['Zapisz notatki do PDF', 'download', 'notespdf', 'prezentacja prowadzący drukuj wydruk miniatury speaker notes print handout'], ['Kilka kart na arkuszu…', 'download', 'nup', 'drukuj wydruk 2 4 na stronie broszura książeczka booklet pages per sheet print'], ['Plakat z kilku kartek…', 'download', 'poster', 'drukuj wydruk duży podział sklejenie poster print tile'],
    ...(xlsxTables().length ? [['Zapisz wszystkie tabele do Excela', 'download', 'xlsxall', 'eksport dane plik xlsx arkusze karty export all tables sheets']] : []), ['Dokumenty seryjne z Excela…', 'download', 'serial', 'korespondencja seryjna dyplomy etykiety identyfikatory wizytówki bilety csv xlsx mail merge labels badges certificates'], ['Plansza ze wszystkimi ekranami…', 'download', 'screens', 'zapisz obraz makieta aplikacja przepływ mapa karty storyboard flow screens board'], ...(tabs.length > 1 ? ZIP_IMG.map(k => ['Zapisz wszystkie karty jako obrazy ' + IMG_FORMATS[k].label + ' (ZIP)', 'download', 'imgzip:' + k, 'archiwum paczka zdjęcia grafika export all images zip']) : []), ['Zapisz SVG', 'download', 'svg', 'wektor eksport vector export'], ...Object.entries(IMG_FORMATS).map(([k, f]) => ['Zapisz obraz ' + f.label, 'download', 'imgout:' + k, 'zdjęcie grafika eksport picture export ' + f.ext]),
    ['Kopiuj panel jako obraz', 'copy', 'panelcopy', 'schowek clipboard'], ['Zrzut ekranu', 'screen', 'shot:0', 'zdjęcie ekran okno capture'], ['Zrzut za 3 s', 'timer', 'shot:3', 'zdjęcie ekran okno opóźnienie capture'], ['Wstaw zdjęcie…', 'camera', 'insertimg', 'obraz grafika photo']
  ]);
  add('Edycja', [
    ...(hi > 0 ? [['Cofnij', 'undo', undo, 'wstecz back', 'Ctrl + Z']] : []), ...(hi < hist.length - 1 ? [['Ponów', 'redo', redo, 'dalej', 'Ctrl + Y']] : []), ['Historia zmian', 'history', () => $('#btn-hist').click(), 'cofnij kroki'],
    ['Znajdź i zamień', 'search', 'find', 'szukaj tekst search', 'Ctrl + F'], ...(elements.some(x => x.type === 'blur') ? [['Usuń na stałe treść pod zasłonami', 'blur', () => redactBlurs(), 'ukryj zasłona dane cenzura rozmycie redact']] : []), ['Zaznacz wszystko', 'rsel', () => setSel(elements.filter(x => !isHid(x)).map(x => x.id)), '', 'Ctrl + A'],
    ['Wklej', 'paste', 'cbpaste', 'schowek clipboard', 'Ctrl + V'], ['Dopasuj panel do elementów', 'crop', 'panel:fit', 'przytnij rozmiar trim size'], [ui.multi ? 'Zaznaczanie wielu: wyłącz' : 'Zaznaczanie wielu: włącz', 'rsel', () => setMulti(!ui.multi), 'dotyk kilka touch'],
    ['Importuj style', 'upload', 'stlimp', 'wygląd wczytaj json'], ['Wstaw plik wideo lub dźwięku', 'media', () => mediaPick(), 'film audio mp4 mp3 webm muzyka nagranie video sound'], ['Wstaw galerię zdjęć', 'gallery', () => { const e = mk('gallery'); e.x = Math.max(0, Math.round((panel.width - e.w) / 2)); e.y = Math.max(0, Math.round((panel.height - e.h) / 2)); elements.push(e); commit(); setSel([e.id]); refresh(); galPick(e.id); }, 'album miniatury fotografie obrazy lightbox photos thumbnails'], ['Wstaw odtwarzacz muzyki', 'music', () => { const e = mk('music'); e.x = Math.max(0, Math.round((panel.width - e.w) / 2)); e.y = Math.max(0, Math.round((panel.height - e.h) / 2)); elements.push(e); commit(); setSel([e.id]); refresh(); }, 'playlista lista utworów piosenki mp3 audio radio player playlist songs'], ['Wczytaj krój z pliku', 'upload', 'fontadd', 'czcionka pismo font typeface ttf otf woff'], ...(styleLoad().length ? [['Eksportuj style', 'download', 'stlexp', 'wygląd zapisz json']] : []), ['Wyczyść panel', 'trash', () => $('#btn-clear').click(), 'usuń wszystko']
  ]);
  add('Widok', [
    ['Podgląd', 'play', () => setLive(true), 'test sprawdź', 'Ctrl + Enter'], ['Otwórz gotową stronę w przeglądarce', 'newwin', 'siteopen', 'podgląd test wszystkie karty witryna preview website', 'Ctrl + Shift + Enter'], ['Automatyczny pokaz', 'play', 'present:auto', 'prezentacja slajdy karty same recepcja ekran kiosk autoplay slideshow'], ['Prezentacja na pełnym ekranie', 'screen', 'present', 'slajdy pokaz karty slideshow presentation fullscreen', 'Alt + Enter'], ['Dopasuj do okna', 'fit', fitZoom, 'zoom powiększenie skala', 'Ctrl + 0'], ['Powiększ', 'plus', () => $('#zoom-in').click(), 'zoom przybliż skala'], ['Pomniejsz', 'minus', () => $('#zoom-out').click(), 'zoom oddal skala'], ['Zresetuj do 100%', 'search', () => $('#zoom-label').click(), 'zoom powiększenie skala'],
    ['Siatka', 'grid', () => $('#btn-grid').click(), 'przyciąganie snap'], ['Skok siatki', 'grid', () => $('#grid-step').focus(), 'przyciąganie odstęp px snap'], ['Linie wyrównania', 'guides', () => $('#btn-guides').click(), 'przyciąganie prowadnice snap'],
    ['Zwiń lub rozwiń lewy panel', 'layers', panelCtl.left.toggle, 'ukryj pokaż hide show', 'Alt + 1'], ['Zwiń lub rozwiń prawy panel', 'layers', panelCtl.right.toggle, 'ukryj pokaż hide show', 'Alt + 2'], ['Zwiń lub rozwiń oba panele', 'layers', panelBoth, 'ukryj pokaż skupienie hide show', 'Alt + 0'],
    ['Lista warstw', 'layers', () => cmdLeft('layers'), 'szukaj elementu lewy panel layers'], ['Lista elementów', 'plus', () => cmdLeft('add'), 'paleta dodaj lewy panel'], ['Nowa warstwa', 'layers', 'ly:add', 'dodaj layer'],
    ...(visStartHid().length ? [[ui.hideOff ? 'Pokaż ukryte na starcie' : 'Schowaj ukryte na starcie', ui.hideOff ? 'eye' : 'eyeoff', 'visedit', 'okna pola widoczność edytor']] : []), ['Pozostaw narzędzie aktywne po narysowaniu', 'pin', 'pin', 'pinezka przypnij rysowanie'],
    ['Motyw: ciemny / jasny', 'moon', () => $('#btn-theme').click(), 'wygląd programu kolory'], ['Język interfejsu', 'text', () => $('#btn-lang').click(), 'polski angielski polish english'], ['Pokaż napisy pod ikonami narzędzi', 'text', 'tblabels', 'pasek etykiety'],
    ['Skróty klawiszowe', 'gear', openShortcuts, 'klawisze pomoc help keys', '?'], ['Przewodnik: jak zacząć', 'sparkles', openWelcome, 'pomoc instrukcja help'], ['Zresetuj program', 'trash', resetProgram, 'usuń dane ustawienia fabryczne reset']
  ]);
  add('Ustawienia panelu', [
    ['p-main', 'Wymiary i tło', 'rozmiar format A4 A3 A5 A2 nazwa kolor tła pionowo poziomo size background makieta telefonu ramka iphone android ipad tablet aplikacja mobilna ekran przewijany mobile app phone mockup frame'], ['p-theme', 'Motywy kolorystyczne', 'własny motyw kolory'], ['p-colors', 'Kolory projektu', 'paleta marka palette brand'], ['p-canvas', 'Marginesy i dopasowanie', 'margines'],
    ['p-scale', 'Skala rysunku (wymiary)', 'rysunek techniczny 1:10'], ['p-mobile', 'Eksport HTML na telefonie', 'mobilny responsywny mobile responsive'], ['p-card', 'Strona z kilku kart', 'menu witryna website karty zmieniają się same automatycznie pokaz recepcja kiosk auto pełny ekran dopasuj telewizor fullscreen fit screen'], ['p-share', 'Udostępnianie strony', 'opis obrazek link miniatura seo og social share description'], ['p-notes', 'Notatki do prezentacji', 'prowadzący mówca zegar slajdy speaker presenter notes'], ['p-pdf', 'Stopka w PDF', 'numer strony page number'],
    ['p-form', 'Dane formularza', 'pamiętaj zapamiętaj remember'], ['p-locale', 'Język i format panelu', 'data liczby kalendarz date numbers'], ['p-a11y', 'Dostępność', 'audyt kontrast wcag'], ['p-guides', 'Linijki i prowadnice', 'linijka']
  ].map(([id, name, kw]) => [name, 'gear', () => cmdSection(id), kw]).concat([
    ['Dodaj margines wokół panelu', 'crop', Object.assign(() => { cmdSection('p-canvas'); $('#margin-val').focus(); $('#margin-val').select(); }, { act:'panel:margin' }), 'powiększ odstęp'], ['Sprawdź dostępność', 'check', cmdIn('p-a11y', 'a11yrun'), 'audyt kontrast wcag'],
    ['Dodaj kolor', 'plus', cmdIn('p-colors', 'clradd'), 'kolory projektu paleta'], ...(clrList().length ? [] : [['Dodaj kolory z panelu', 'pick', cmdIn('p-colors', 'clrscan'), 'kolory projektu paleta']]), ['Wspólna lista dla wszystkich kart', 'layers', cmdIn('p-colors', 'clrshare'), 'kolory projektu paleta'],
    ...((panel.guides || []).length ? [['Usuń wszystkie prowadnice', 'trash', 'clearguides', 'linijka wyczyść']] : [])
  ]));
  add('Rozmiar panelu', [...[...PAPER_SIZES, ...SCREEN_SIZES].map(([n, s]) => [n, 'crop', 'preset:' + s, s + ' format arkusz wymiary']), ['Panel pionowo', 'crop', 'orient:p', 'obróć pion zamień szerokość wysokość orientacja portrait'], ['Panel poziomo', 'crop', 'orient:l', 'obróć poziom zamień szerokość wysokość orientacja landscape'], ['Przezroczyste tło', 'crop', 'panelclear', 'kolor tła panelu bez tła przezroczystość transparent'], ...PHONES.map(([n, s], i) => [n, 'smartphone', 'phone:' + i, s + ' ekran telefon makieta aplikacja mobile app phone frame']), [+panel.screenH ? 'Wyłącz przewijany ekran' : 'Włącz przewijany ekran', 'smartphone', 'phscr', 'telefon makieta scroll']]);
  add('Element', $$('#palette [data-type]').map(b => { const id = b.dataset.type, st = id.startsWith('stamp:') ? STAMPS[id.slice(6)] : null, m = st || TOOLS[id] || TYPES[id]; return [m.name, st ? st.icon : TOOLS[id] ? TOOLS[id].icon : id, () => b.click(), (m.pl || '') + ' ' + PB.i18n.t(m.pl || '') + ' dodaj wstaw insert']; }));
  add('Komponent', compList().map(c => [c.name, 'copy', () => insertComponent(c.id), '', '', true]));
  add('Narzędzie', [['Wybierz', 'cursor', () => setTool('select'), 'strzałka kursor zaznacz', 'V'],
    ['Wypełnij', 'fill', () => setTool('fill'), 'wiadro kolor zamaluj', 'F'], ['Selektor kolorów', 'pick', () => setTool('pick'), 'pipeta pobierz kolor eyedropper', 'I'],
    ...Object.entries({ ...TOOLS, ...REGION_DEF }).filter(([id]) => id !== 'rect' && id !== 'ellipse').map(([id, t]) => [id === 'rsel' ? 'Zaznaczenie prostokątne' : t.name, t.icon, () => setTool(id), 'rysuj draw', t.key.toUpperCase()])]);
  add('Kształt', SHAPE_LIST.map(([id, n]) => [n, 'shape', () => { ui.shapeKind = id; setTool('shapes'); }, 'rysuj figura draw']));
  add('Motyw', [['Bez motywu', 'undo', 'themeoff', 'zresetuj standardowe kolory'], ...(tabs.length > 1 ? [['Motyw na wszystkich kartach naraz', 'layers', cmdIn('p-theme', 'themeall'), 'kolory']] : []), ['Motyw koloruje też adnotacje', 'arrow', cmdIn('p-theme', 'themeann'), 'strzałki dymki kolory'], ['Własny motyw', 'plus', cmdIn('p-theme', 'themeedit:new'), 'nowy utwórz kolory'],
    ['Importuj motywy', 'upload', 'themeimp', 'wczytaj json'], ...(themesOwn().length ? [['Eksportuj motywy', 'download', 'themeexp', 'zapisz json']] : [])]);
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
