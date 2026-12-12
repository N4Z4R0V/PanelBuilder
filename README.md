<p align="center"><img src="icon-dark.svg" width="72" alt="PanelBuilder"></p>

# PanelBuilder

![Zrzut ekranu PanelBuilder z przykładowym dashboardem](docs/screenshot.png)

Wizualny kreator paneli HTML działający w całości w przeglądarce. Układasz elementy metodą przeciągnij i upuść, ustawiasz ich wygląd w inspektorze, a gotowy panel eksportujesz do samodzielnego pliku HTML, obrazu lub PDF.

**Demo online:** https://n4z4r0v.github.io/PanelBuilder/

## Możliwości

- **Elementy** pogrupowane w palecie: stemple, układ i okna, tekst i media, pola formularza (pole, lista, przełączniki, lista pól, grupa opcji, suwak, data, godzina, ocena, plik, hasło, szukaj, kolor, zakres), przyciski i status (przycisk, postęp, alert, plakietka, kroki, postęp kołowy), dane i obliczenia (tabela, formuła, wykres, KPI).
- **Formuły** – wartości pól można łączyć w obliczenia, które przeliczają się na żywo także w wyeksportowanym pliku. Obsługują warunki (`if`, `and`, `or`, `not`, porównania) i teksty (`&`, `len`, `upper`, `left`, `text`…), np. `if({ocena}>=4; "Dziękujemy!"; "Napisz, co poprawić")`.
- **Narzędzia rysunkowe** – adnotacje, strzałki, pędzel, kadrowanie, zaznaczanie obszaru, rozmycie („Ukryj”), stemple.
- **Warstwy** – kolejność warstw i elementów zmieniasz strzałkami.
- **Układ** – wyrównanie, równe odstępy, grupowanie, ta sama szerokość / wysokość i powielanie w siatce.
- **Linijki i prowadnice**, siatka, przyciąganie.
- **Zakładki** i wiele paneli w jednym projekcie, galeria szablonów i presety.
- **Wymiary panelu** od 1 do 3840 px (4K).
- **Motyw** jasny i ciemny.
- **Eksport**: HTML (samodzielny plik), PNG, SVG, PDF; tryby dla urządzeń mobilnych. Import wcześniej zapisanych paneli.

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
js/tools/           interakcje, rysowanie, nawigacja po płótnie, zaznaczanie obszaru
js/io/              eksport, import, szablony
examples/           przykładowe panele
```

Projekt używa zwykłych skryptów `<script>` (bez modułów ES i bez bundlera). Elementy rejestrują się przez `PB.register(typ, definicja)`.

## Dodawanie własnego elementu

W pliku z katalogu `js/widgets/` wywołaj `PB.register` z polami: `name`, `pl` (nazwa w palecie), `group`, `caps`, `defaults`, `render` i `inspector`. Dodaj też ikonę w `js/core/assets.js` (`ICON.<typ>`).

## Licencja

[MIT](LICENSE)
