# CLAUDE.md – PanelBuilder (v1.108.0)

Wizualny kreator paneli HTML działający w całości w przeglądarce (drag & drop, eksport do HTML/obrazu/SVG/PDF). Szczegóły funkcji: `README.md`, historia: `CHANGELOG.md`. Repo: https://github.com/N4Z4R0V/PanelBuilder (demo: GitHub Pages z `main`).

## Zasady ogólne
- Odpowiadaj **po polsku**, na końcu podaj pełne podsumowanie. Przy wyborze z kilku opcji przedstaw je i poleć jedną.
- **Ignoruj folder `_archiwum/`** – nie czytaj, nie przeszukuj, nie edytuj. (Dziś nie istnieje i nie ma go w `.gitignore`; jeśli powstanie, dopisz go tam.)
- Lokalny plik `.claude/HANDOFF.md` (ignorowany przez git) zawiera szczegółowe ustalenia i mapę kodu – czytaj go przy większych zadaniach.
- Commit, push i release **tylko na wyraźną prośbę**. Commity po polsku, bez polskich znaków w tytule, autor `N4Z4R0V`. Tokenów nigdy w czacie.
- W produkcie (kod, README, CHANGELOG, komentarze) **nie może być**: Tauri, funkcji „Kopiuj opis dla AI”, żadnych informacji o AI.

## Stos
- Czysty JavaScript (`'use strict'`), HTML, CSS. **Bez** TypeScriptu, npm, bundlera, backendu, modułów ES.
- Zwykłe `<script src>` w ustalonej kolejności (`index.html`), globalne funkcje + przestrzeń `window.PB`. Musi działać z `file://` i offline.
- Tailwind 3.4.17 (lokalny `tailwind.js`, konfiguracja w `<style type="text/tailwindcss">` w `index.html`).
- PDF.js 3.11.174 w `lib/pdfjs/` (ładowany leniwie). Własne kodery BMP/GIF/ICO w `js/io/raster.js`.
- PWA: `sw.js` + `manifest.webmanifest` (na localhost wyłączone, chyba że adres ma `?pwa`).
- Dane w `localStorage`, klucze `panelbuilder_*`; zdjęcia kart, własnych szablonów i komponentów w IndexedDB (baza `panelbuilder`), w autozapisie i na listach zostają odnośniki `pbimg:klucz`.

## Struktura
- `index.html` – układ UI, konfiguracja Tailwind, **kolejność skryptów**, rejestracja SW.
- `js/app.js` – start, API `PB.*`, autozapis, pierwszy render.
- `js/core/` – `registry.js` (`PB.register`), `state.js` (stan, historia, autozapis), `imgstore.js` (zdjęcia kart w IndexedDB), `fonts.js` (własne kroje pisma z pliku: lista, zapis razem ze zdjęciami, style do HTML i SVG, kroje do PDF), `winlock.js` (dwa okna naraz: autozapis ma tylko jedno, klucz `panelbuilder_win`), `render.js`, `utils.js`, `gradient.js` (jedyne źródło gradientów: zapis, odczyt, SVG), `assets.js` (ikony `ICON`, `TOOLS`), `effects.js`.
- `js/widgets/` – elementy (`basic`, `extra`, `annotations`, `dimension`, `formula`, `table`, `chart`, `calendar`, `web`, `codes`, `signature`, `accordion`, `media`, `gallery`), `visibility.js` (pokazywanie i ukrywanie na stronie, zakładki, okna), `phone.js` (makiety aplikacji: ramka, przewijany ekran, przejścia między kartami) i silnik animacji `flow.js`.
- `js/ui/` – `actions.js` (delegowane akcje), `inspector*.js` (prawy panel w pięciu zakładkach: Właściwości / Treść (także działanie po kliknięciu, przewijanie, widoczność, walidacja) / Efekty / Animacja / Akcje; gradient obrysu ustawia się w oknie koloru, `colorpicker.js`), `styles.js` (style i malarz formatów), `a11y.js` (audyt dostępności), `toolbar.js`, `topbar.js`, `layers.js` (wyszukiwarka i grupy), `find.js` (znajdź i zamień), `commands.js` (wyszukiwarka poleceń Ctrl+K), `colors.js` (kolory projektu), `shared.js` (wspólne elementy kart), `phone-parts.js` (ustawienia makiety), `dialog.js` (`pbAsk`, `askDel`, `askText`: własne okno pytań – nie używaj `confirm` ani `prompt`), `welcome.js` (`PB_VERSION`) i inne.
- `js/tools/` – `interact`, `draw`, `boolean` (Suma / Różnica / Część wspólna), `canvas-nav`, `region`, `redact` (trwałe usuwanie treści pod zasłoną „Ukryj” i pytanie przed zapisem, gdy taka treść została), `screenshot`.
- `js/io/` – `export-import.js`, `files.js` (plik projektu: Ctrl+S do tego samego pliku, „Zapisz jako…”, ostatnie pliki; uchwyty w IndexedDB, baza `panelbuilder-files`), `backups.js` (automatyczne kopie zapasowe w bazie `panelbuilder-backups`: co 10 minut, przerzedzane do 14 dni), `svg-export.js` (wektorowy SVG: natywne rect/text/image/svg, pola formularzy, tabele i cienie; filtry i rozmycia w foreignObject), `svg-import.js` (SVG jako edytowalne kształty i teksty), `raster.js`, `pdf-export.js` (PDF bez okna drukowania: SVG panelu → polecenia PDF, rozmyte efekty jako obrazy w swoim miejscu), `pdf-form.js` (pola do wypełniania w PDF), `pdf-fonts.js` (kroje z komputera przez `queryLocalFonts`, w pliku tylko użyte litery), `poster.js` (plakat z kartek A4/A3 do sklejenia, kilka kart na arkuszu i broszura), `screens.js` (plansza ze wszystkimi ekranami i strzałkami przejść: PNG, SVG, PDF), `zip.js` (wszystkie karty jako obrazy w jednym pliku ZIP, własny zapis archiwum), `site.js` (wszystkie karty jako jedna strona HTML z menu), `present.js` (karty jako slajdy na pełnym ekranie, notatki do druku w PDF, wskaźnik, automatyczny pokaz (`panelbuilder_autosec`); w ramce działa strona z `site.js`), `pdf-vector.js` (rysowanie PDF.js zapisane jako SVG), `pdf-import.js` (podkład i PDF do edycji), `csv.js` (jeden lub kilka plików CSV do tabeli i wykresu, zapis tabeli do CSV), `xlsx.js` (arkusz Excela jako takie same wiersze), `serial.js` (dokumenty seryjne: pola `{Kolumna}` w tekstach, jeden dokument z każdego wiersza arkusza), `templates.js`.
- `js/i18n/` – `i18n.js` (rdzeń), `en.js`, `en-examples.js`.
- `examples/` – szablony (`manifest.js`, `more.js`, `more2.js`, `more3.js`, `more4.js`, `apps.js` (aplikacje z kilku ekranów, `cid` = nazwa ekranu dla `goTo`), `drawing.js`; `index.json` – opcjonalny, celowo pusty). Szablon z kilku kart: pierwsza w `panel` + `elements`, następne w `cards` = `[{ panel, elements }]`; własne szablony mają też `nextId` i `cid` (dawne id karty, dla przycisków „Przejdź do karty”).
- `tests/index.html` – testy automatyczne (218).

## Uruchamianie i testy
- Aplikacja: otwórz `index.html` w przeglądarce (`file://` działa).
- Testy **wymagają serwera HTTP** (ładują `../index.html` w iframe). **Python ani Node nie są zainstalowane** (`python` to tylko wrapper Windows Store) – użyj małego serwera w PowerShell (`System.Net.HttpListener`; gotowy skrypt jest w `.claude/HANDOFF.md`, sekcja 5), uruchom go w tle i otwórz `http://localhost:8765/tests/index.html`.
- Karta testów musi być na pierwszym planie (w tle test importu PDF „wisi”). Wynik w `#sum`; oczekiwane: wszystkie przechodzą.
- Po testach w przeglądarce: wyczyść klucze `localStorage` zaczynające się od `panelbuilder_`, usuń pliki tymczasowe, zatrzymaj tylko własny serwer.
- W testach: w `ev(...)` bez backticków i `${}`, w regexach `\\d`; pytań przeglądarki nie da się kliknąć – podstawiaj (`getDisplayMedia`, schowek).

## Zasady kodu
- Nowy element: `PB.register(typ, { name, pl, group, caps, defaults, render, inspector, … })` w `js/widgets/` + ikona w `ICON` (`js/core/assets.js`). Nowy plik JS dopisz w `index.html` w odpowiednim miejscu.
- Akcje UI: `data-act="klucz:parametr:wartość"`, obsługa w `js/ui/actions.js`. **Klucze akcji muszą być unikalne** (kolizja `img:` zepsuła przyciski w 1.7.3–1.7.4).
- Stan: zmień dane, potem `commit(); refresh();`.
- i18n: **polskie napisy w kodzie są kluczami**. Każdy nowy napis UI (tekst, `title`, `placeholder`, `aria-label`, `alt`) dopisz do `dict` w `js/i18n/en.js`; napisy z liczbami – przez `rules`. `#board` (treść użytkownika) nie jest tłumaczony i nie wstawiaj do niego elementów sterujących (paski idą do `#ftb`).
- Bez `fetch` lokalnych plików i workerów z pliku (zgodność z `file://`).
- Błędy: API przeglądarki w `try/catch`, komunikat przez `toast(...)`, bez `alert`.
- Styl: 2 spacje, apostrofy, średniki, funkcje strzałkowe; **komentarze po polsku** (dlaczego, nie co); nazwy po angielsku (camelCase, stałe WIELKIMI_LITERAMI). Zmiany małe i punktowe, bez refaktorów „przy okazji”.
- Dostępność: `role`, `aria-*`, klawiatura (Esc, strzałki, Enter).

## Nie zmieniaj bez zgody użytkownika
- Architektury: zwykłe `<script>`, brak bundlera/npm/frameworków, praca z `file://` i offline.
- Kolejności skryptów w `index.html`; publicznego API `PB.register` / `PB.i18n`.
- Formatu danych: projekt `{ panel, elements, nextId }` (kolory projektu: `panel.colors`, zapamiętywanie danych na stronie: `panel.remember`, karta poza menu strony: `panel.inMenu` = false, opis i obrazek strony do udostępniania: `panel.desc`, `panel.shareImg`, notatki prowadzącego: `panel.notes` (nie trafiają do HTML – `noNotes`), obraz z kolumny arkusza w dokumentach seryjnych: `srcCol` = nazwa kolumny, własny krój pisma: `fontFamily` = nazwa spoza `FONTS`, pliki w `images['font:Nazwa']` = JSON `[{ w, i, d }]`, sekcje zwijane (`accordion`): treść w `label` (pytanie, pod nim odpowiedź, pusty wiersz między sekcjami), `accOpen` = `first`, `none` lub `all`, `accOne`, wideo i dźwięk (`media`): `src` = adres lub `pbimg:klucz`, `mediaKind` = `video` lub `audio`, `poster` = `pbimg:klucz` okładki, tytuł w `label`, `fileName`, `fileSize`, `medLoop`, `medAuto`, galeria (`gallery`): `photos` = `[{ src: 'pbimg:klucz', nw, nh, cap }]`, `galCols`, `galGap`, `galCap`, stopka PDF wspólna dla kart: `panel.pdfFoot`, `panel.pdfNum`, przejście do karty (przycisk i elementy z `GO_TYPES`): `goTo` = `next`, `prev`, `back` lub id karty, animacja `goFx` = `push`, `up` lub `fade`, makieta telefonu: `panel.frame` = `ios`, `android` lub `tablet`, `panel.screenH` = wysokość przewijanego ekranu, `panel.frameImg` = false (obraz bez ramki), element stojący przy przewijaniu: `stick` = `t` lub `b`, wysyłka ze wszystkich kart: `allCards`, zapis odpowiedzi do pliku: `action` = `csv`, nazwa pliku w `actionSubject`, powiązania w `clr` elementu, wspólna lista kart: to samo `panel.colorSet`; wspólny element wielu kart: ten sam `shared` w kopii na każdej karcie, przypięcie do krawędzi: `pinX` = `r` lub `w`, `pinY` = `b`; scalone komórki tabeli: `merges` = `[[wiersz, kolumna, wierszy, kolumn]]`, format liczb w komórce: `nf` w `cells['wiersz,kolumna']` = `rodzaj,miejsca,odstęp,waluta` (`num`, `cur` lub `pct`; np. `cur,2,1,PLN`), jej sortowanie i szukanie: `sortable`, `searchBy` = `aiId` pola, `footRow`, kolory warunkowe: `rules` = `[{ c, op, v, bg, fg, row }]` (`c` = kolumna lub -1, `op` = `lt`, `gt`, `eq`, `ne`, `has`, `empty`, `past`, `today`, `soon` (`v` = liczba dni)); widoczność: `startOff`, `tabOf` = `idZakładek:numer`, przycisk `actTo` = id elementu, `g:idGrupy` lub `idZakładek:numer`, warunek: `ifId` = id pola lub `fx`, `ifOp`, `ifVal`), wszystkie karty `{ tabs, active, images }`, kluczy `localStorage` – psuje to zapisane projekty użytkowników.
- Polskich kluczy w słownikach i18n; domyślnego języka angielskiego (`defaultLang`).
- Numeru wersji: `PB_VERSION` (`js/ui/welcome.js`) i `VERSION` (`sw.js`) muszą być równe (pilnuje tego test) i podbija się je przy wydaniu (+ sekcja w `CHANGELOG.md`) **tylko po zgodzie użytkownika**. **Zawsze proponuj numer wersji** (nowe funkcje = minor, poprawki = patch) po skończonej partii zmian i przy każdym pushu.
- `lib/`, `tailwind.js`, `LICENSE` (MIT).
