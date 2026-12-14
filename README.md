<p align="center"><img src="icon-dark.svg" width="72" alt="PanelBuilder"></p>

# PanelBuilder

![Zrzut ekranu PanelBuilder z przykładowym dashboardem](docs/screenshot.png)

Wizualny kreator paneli HTML działający w całości w przeglądarce. Układasz elementy metodą przeciągnij i upuść, ustawiasz ich wygląd w inspektorze, a gotowy panel eksportujesz do samodzielnego pliku HTML, obrazu lub PDF.

**Demo online:** https://n4z4r0v.github.io/PanelBuilder/

## Możliwości

- **Elementy** pogrupowane w palecie: stemple, układ i okna, tekst i media, pola formularza (pole, lista, przełączniki, lista pól, grupa opcji, suwak, data, godzina, ocena, plik, hasło, szukaj, kolor, zakres), przyciski i status (przycisk, postęp, alert, plakietka, kroki, postęp kołowy), dane i obliczenia (tabela, formuła, wykres, KPI).
- **Formuły** – wartości pól można łączyć w obliczenia, które przeliczają się na żywo także w wyeksportowanym pliku. Obsługują warunki (`if`, `and`, `or`, `not`, porównania) i teksty (`&`, `len`, `upper`, `left`, `text`…), np. `if({ocena}>=4; "Dziękujemy!"; "Napisz, co poprawić")`.
- **Wysyłka formularza** – przycisk może wysłać wartości pól panelu pod wskazany adres (np. Formspree, Getform, Netlify lub własny serwer; POST jako formularz albo JSON) lub otworzyć gotową wiadomość e-mail. Działa w wyeksportowanym HTML, fragmencie i iframe. Przed wysyłką sprawdza **wymagane pola i format** (e-mail, adres www, telefon, liczba z zakresem), a po udanej wysyłce może wyczyścić pola lub przejść na stronę „Dziękujemy”.
- **Ochrona przed spamem** (honeypot), **komponenty** wielokrotnego użytku, **motywy kolorystyczne**, import/eksport szablonów (.json), skróty klawiszowe (`?` / F1), instalacja jako aplikacja (PWA, praca offline) oraz testy automatyczne (`tests/index.html` przez lokalny serwer).
- **Język i format panelu** – nazwy miesięcy i dni w kalendarzu, zapis liczb w formułach, język strony i komunikaty wbudowane w pola (10 języków, w tym polski, angielski, niemiecki, francuski).
- **Narzędzia rysunkowe** – adnotacje, strzałki, pióro, zakreślacz, dymki, kroki, zaznaczanie obszaru, lasso, rozmycie („Ukryj”), stemple; narzędzia pogrupowane w listy (Wymiary, Adnotacje).
- **Rysunek techniczny** – narzędzia Wymiar, Kąt (z trzech punktów) i Promień/średnica w stylu CAD, skala rysunku (1:1 … 1:100, 2:1 … 10:1), punkty przyciągania i kotwice (wymiar i figury podążają za figurą), szablony arkuszy A3/A4 poziomo i pionowo z ramką, strefami i tabliczką.
- **PDF** – „Wczytaj → PDF jako podkład” wstawia strony PDF jako zablokowane tło kart (PDF.js lokalnie, bez internetu); rysujesz nad nim i zapisujesz nowy PDF. „Zapisz → PDF” drukuje arkusze A5–A2 w dokładnym formacie papieru, „Dopasuj do A3” skaluje panel na jedną stronę, „Wszystkie karty” drukuje każdą kartę osobno.
- **Animacje przepływu** – impuls biegnący po ramce, linii lub strzałce: kilka trybów, kierunków i długości odcinka (działają też w eksporcie HTML).
- **Warstwy** – kolejność warstw i elementów zmieniasz strzałkami.
- **Układ** – wyrównanie, równe odstępy, grupowanie, ta sama szerokość / wysokość i powielanie w siatce.
- **Linijki i prowadnice**, siatka, przyciąganie.
- **Projekt ze wszystkimi kartami** – „Zapisz → JSON → Wszystkie karty” zapisuje wszystkie zakładki w jednym pliku .json do dalszej edycji.
- **Zakładki** i wiele paneli w jednym projekcie, galeria szablonów i presety.
- **Wymiary panelu** od 1 do 3840 px (4K).
- **Motyw** jasny i ciemny.
- **Eksport**: HTML (samodzielny plik), **Fragment HTML** (blok do wklejenia w istniejącą stronę, bez `<html>`/`<head>`/`<body>`, kilka paneli na jednej stronie nie koliduje), **Iframe** (pełna izolacja od stylów i skryptów strony), PNG, SVG, PDF; tryby dla urządzeń mobilnych. Import wcześniej zapisanych paneli.

## Języki interfejsu

Przycisk **PL / EN** na górnym pasku (obok przełącznika motywu) zmienia język całego interfejsu, galerii szablonów, komunikatów i domyślnych tekstów nowych elementów. Wybór zapamiętuje przeglądarka; **domyślnym językiem jest angielski** (zmienisz to w `js/i18n/i18n.js`, pole `defaultLang`). Wbudowane są **polski** (język źródłowy) i **angielski**. Zawartość płótna (teksty, które wpisujesz w panelu) nigdy nie jest tłumaczona.

**Dodanie kolejnego języka** – dwa sposoby:

1. **Z poziomu aplikacji (bez zmian w kodzie):** menu języka → „Pobierz szablon do tłumaczenia (.json)”, przetłumacz wartości w pliku (klucze, czyli polskie teksty, zostają bez zmian), zmień pola `code` (np. `de`) i `name` (np. `Deutsch`), a potem menu języka → „Dodaj język z pliku (.json)…”. Język zapisuje się w przeglądarce i można go usunąć z menu.
2. **Na stałe w projekcie:** skopiuj `js/i18n/en.js` jako `js/i18n/de.js`, zmień kod i nazwę w `PB.i18n.register('de', 'Deutsch', …)`, przetłumacz wartości i dopisz `<script src="js/i18n/de.js"></script>` w `index.html` **przed** wywołaniem `PB.i18n.boot()`.

Format pakietu: `dict` – słownik „polski tekst → tłumaczenie”; `rules` – (opcjonalnie) reguły dla tekstów z liczbami lub nazwami, np. `["^Zaznaczono (\\d+) element\\S*$", "{1} elements selected"]` (`{1}` = fragment dosłownie, `{t1}` = fragment przetłumaczony słownikiem). W konsoli przeglądarki `PB.i18n.missing()` wypisuje teksty widziane w interfejsie, których brakuje w bieżącym języku.

## Uruchomienie

Nie wymaga instalacji ani budowania.

- Otwórz `index.html` w przeglądarce (działa także z dysku, przez `file://`), albo
- skorzystaj z wersji online pod adresem podanym wyżej.

Dane (szablony, ustawienia, motyw) zapisują się w `localStorage` przeglądarki, osobno dla każdego adresu.

## Przykłady i szablony

Galeria szablonów (przycisk „Szablony” na górnym pasku) zawiera gotowe projekty: rezerwację wizyty, formularz kontaktowy, ankietę satysfakcji, cennik, kartę produktu, nowoczesne CV A4, kalkulator wyceny, dashboard sprzedażowy, grafik urlopów A4 oraz fakturę / wycenę A4. Są zdefiniowane w `examples/manifest.js`.

Własne szablony możesz dodać na dwa sposoby:
- zapisać bieżący projekt do „Moich szablonów” w galerii (trafia do `localStorage`),
- dopisać wpis do `examples/index.json` (opcjonalne, wczytywane przez HTTP) w formacie `{ "templates": [ { "id", "cat", "name", "desc", "panel", "elements" } ] }`.

## Struktura projektu

```
index.html          punkt wejścia, style i kolejność skryptów
tailwind.js         lokalna kopia Tailwind (działa offline)
js/core/            rejestr elementów, stan, renderowanie, narzędzia, ikony
js/widgets/         definicje elementów (basic, extra, formula, chart, table, ...)
js/ui/              inspektor, warstwy, pasek górny, pasek narzędzi, akcje
js/i18n/            wielojęzyczność: rdzeń (i18n.js) i pakiety językowe (en.js, en-examples.js)
js/tools/           interakcje, rysowanie, nawigacja po płótnie, zaznaczanie obszaru
js/io/              eksport, import, szablony
examples/           przykładowe panele
```

Projekt używa zwykłych skryptów `<script>` (bez modułów ES i bez bundlera). Elementy rejestrują się przez `PB.register(typ, definicja)`.

## Dodawanie własnego elementu

W pliku z katalogu `js/widgets/` wywołaj `PB.register` z polami: `name`, `pl` (nazwa w palecie), `group`, `caps`, `defaults`, `render` i `inspector`. Dodaj też ikonę w `js/core/assets.js` (`ICON.<typ>`).

## Licencja

[MIT](LICENSE)
