<p align="center"><img src="icon-dark.svg" width="72" alt="PanelBuilder"></p>

# PanelBuilder

![Zrzut ekranu PanelBuilder z przykładowym dashboardem](docs/screenshot.png)

Wizualny kreator paneli HTML działający w całości w przeglądarce. Układasz elementy metodą przeciągnij i upuść, ustawiasz ich wygląd w inspektorze, a gotowy panel eksportujesz do samodzielnego pliku HTML, obrazu lub PDF.

**Demo online:** https://n4z4r0v.github.io/PanelBuilder/

## Możliwości

- **Elementy** pogrupowane w palecie: stemple, układ i okna, tekst i media, pola formularza (pole, lista, przełączniki, lista pól, grupa opcji, suwak, data, godzina, ocena, plik, podpis, hasło, szukaj, kolor, zakres), przyciski i status (przycisk, postęp, alert, plakietka, kroki, postęp kołowy), dane i obliczenia (tabela, formuła, wykres, KPI, kod QR, kod kreskowy).
- **Formuły** – wartości pól można łączyć w obliczenia, które przeliczają się na żywo także w wyeksportowanym pliku. Obsługują warunki (`if`, `and`, `or`, `not`, porównania) i teksty (`&`, `len`, `upper`, `left`, `text`…), np. `if({ocena}>=4; "Dziękujemy!"; "Napisz, co poprawić")`, a także daty (`today()`, `days`, `addmonths`), np. termin płatności `today() + 14`, i godziny, np. czas pracy `{do} - {od}` lub wypłata `hours({czas}) * 30`.
- **Wysyłka formularza** – przycisk może wysłać wartości pól panelu pod wskazany adres (np. Formspree, Getform, Netlify lub własny serwer; POST jako formularz albo JSON) lub otworzyć gotową wiadomość e-mail. Może też **zapisać odpowiedzi do pliku CSV** na komputerze osoby wypełniającej, bez serwera i poczty (gotowy do Excela). Działa w wyeksportowanym HTML, fragmencie i iframe. Przed wysyłką sprawdza **wymagane pola i format** (e-mail, adres www, telefon, liczba z zakresem), a po udanej wysyłce może wyczyścić pola lub przejść na stronę „Dziękujemy”.
- **Ochrona przed spamem** (honeypot), **komponenty** wielokrotnego użytku, **20 motywów kolorystycznych** i własne motywy, import/eksport szablonów (.json), skróty klawiszowe (`?` / F1), instalacja jako aplikacja (PWA, praca offline) oraz testy automatyczne (`tests/index.html` przez lokalny serwer).
- **Wyszukiwarka poleceń** (`Ctrl + K`) – wpisz, co chcesz zrobić, a program uruchomi funkcję, wybierze narzędzie, wstawi element lub otworzy szablon.
- **Znajdź i zamień tekst** (`Ctrl + F` lub lista przy narzędziu Tekst) w bieżącej karcie lub we wszystkich otwartych: teksty, tabele, wykresy, kody QR, adresy i komunikaty.
- **Kolory projektu** – lista nazwanych kolorów powiązanych z elementami: zmieniasz kolor raz, a zmienia się wszędzie.
- **Język i format panelu** – nazwy miesięcy i dni w kalendarzu, zapis liczb w formułach, język strony i komunikaty wbudowane w pola (10 języków, w tym polski, angielski, niemiecki, francuski).
- **Zdjęcia i zrzuty ekranu** – przycisk „Zdjęcie” z listą: z pliku, **zrzut ekranu** (ekran, okno lub karta przeglądarki, potem zaznaczenie fragmentu myszką), zrzut z opóźnieniem 3 s, wklejenie ze schowka (Ctrl+V – np. zrzut `Win+Shift+S`) i kopia całego panelu jako obrazu. Przycinanie obrazu z przyciskami Zatwierdź / Cały obraz / Anuluj, usuwanie jednolitego tła, „Koło (awatar)”.
- **Narzędzia rysunkowe** – pasek narzędzi z grupami: **Linia** (linia, strzałka, łącznik łamany i zakrzywiony jak w Prezentacjach Google, linia łamana, **splajn** – gładka krzywa przez klikane punkty, bazgroły), **Kształty** (ponad 30 gotowych figur z listą i skrótami `K` + litera), **Wymiary**, **Adnotacje** (zakreślacz, dymek, kroki, rozmycie „Ukryj” z opcją „Usuń treść na stałe”, która usuwa zakryte dane z projektu i wszystkich zapisanych plików), zaznaczanie obszaru i lasso, stemple. Ikona grupy pokazuje ostatnio użyte narzędzie.
- **Ikony** – biblioteka 223 ikon z kategoriami, wyszukiwarką po polsku i angielsku oraz listą ostatnio używanych; grubość linii i kolor wypełnienia; **własne ikony z plików SVG** (np. logo).
- **Tabele** – zapis do pliku Excela (.xlsx) z kolorami i działającymi formułami (jedna tabela albo wszystkie ze wszystkich kart, każda na osobnym arkuszu), scalanie komórek, formatowanie pojedynczych komórek, format liczb (kwota, procent, miejsca po przecinku), formuły, wklejanie z Excela, wczytywanie danych z plików Excela (.xlsx) i CSV (także do wykresu; kilka plików naraz, np. z odpowiedziami z formularza, łączy się w całość, a wykres może policzyć odpowiedzi), zapis tabeli do CSV oraz sortowanie i szukanie na wyeksportowanej stronie.
- **Działania na stronie** – przycisk pokazuje i ukrywa elementy, otwiera okna i zakładki; zakładki przełączają przypisaną do nich treść, a pola mogą pojawiać się pod warunkiem, np. „NIP” po zaznaczeniu „Chcę fakturę” (Podgląd i eksport HTML). Wyeksportowana strona może pamiętać wpisane dane po odświeżeniu, a przycisk może je wyczyścić.
- **Własne kroje pisma** – wczytane z pliku TTF, OTF, WOFF lub WOFF2 i dołączane do projektu, HTML, SVG, obrazów i PDF.
- **Kolory warunkowe w tabeli** – komórka lub cały wiersz zmienia kolor zależnie od wartości albo daty (np. termin, który minął).
- **Prezentacja na pełnym ekranie** – karty jedna po drugiej, jak slajdy, bez zapisywania pliku (Alt+Enter); klawisz N otwiera okno prowadzącego z notatkami, następną kartą i zegarem, a notatki z miniaturami kart można zapisać do PDF i wydrukować. Klawisz A włącza automatyczny pokaz: karty zmieniają się same co 5–120 sekund, w kółko, np. na ekranie w recepcji. Klawisz L włącza wskaźnik: czerwoną kropkę do pokazywania miejsc na slajdzie.
- **Wideo i dźwięk** – film z YouTube lub Vimeo, plik z internetu albo z dysku; w PDF i na obrazach okładka.
- **Galeria zdjęć** – siatka zdjęć z podpisami; na zapisanej stronie kliknięcie powiększa zdjęcie, a strzałki lub przesunięcie palcem pokazują następne.
- **Sekcje zwijane** – pytania i odpowiedzi: kliknięcie pytania rozwija odpowiedź na zapisanej stronie (działa też z klawiatury), a w PDF i na obrazie widać wszystkie.
- **Quiz** – pytania z jedną, kilkoma lub wpisywaną odpowiedzią, zdjęcia, punkty (także częściowe), wyjaśnienia, losowanie, limit czasu i próg zaliczenia; działa w zapisanym pliku HTML, wynik zapisuje do CSV lub wysyła z formularzem, a jednym przyciskiem powstaje test do druku z kluczem.
- **Zegar i odliczanie** – bieżąca godzina i data albo czas do wybranej chwili, np. na ekranie w recepcji; działa w Podglądzie, prezentacji i na zapisanej stronie, a nazwy dni i miesięcy są w języku panelu.
- **Odtwarzacz muzyki** – własna lista utworów z linków (także radio internetowe), plików lub całego folderu; na stronie działa odtwarzanie, przewijanie, głośność, losowa kolejność i powtarzanie, a muzyka może grać dalej po przejściu na inną kartę.
- **Strona z kilku kart** – wszystkie otwarte karty w jednym pliku HTML z menu; przyciski „Przejdź do karty” pozwalają zbudować formularz na kilka kroków. „Otwórz stronę” obok listy kart (Ctrl+Shift+Enter) pokazuje gotową stronę od razu, bez zapisywania pliku. Karty mogą też zmieniać się same co 5–120 sekund i wypełniać cały ekran, np. na telewizorze w recepcji.
- **Makiety aplikacji mobilnych** – ramka iPhone'a, Androida lub tabletu, przewijany ekran z paskami stojącymi w miejscu, gotowe szablony aplikacji i klikalne przejścia między ekranami z animacją i „Wstecz”. **Plansza** pokazuje wszystkie ekrany na jednym obrazie (PNG, SVG lub PDF), z nazwami i strzałkami przejść.
- **Wykresy** – słupkowe, skumulowane, liniowe i kołowe, kilka serii, tytuł, jednostka, własny zakres osi oraz dymek z wartością po najechaniu myszą.
- **Kody QR i kreskowe** – QR z adresem www, tekstem, telefonem, siecią Wi-Fi lub wizytówką oraz EAN-13 (z doliczaną cyfrą kontrolną) i Code 128. Powstają bez internetu i są wektorowe w eksporcie HTML, SVG i PDF.
- **Rysunek techniczny** – narzędzia Wymiar, Kąt (z trzech punktów) i Promień/średnica w stylu CAD, skala rysunku (1:1 … 1:100, 2:1 … 10:1), punkty przyciągania i kotwice (wymiar i figury podążają za figurą), szablony arkuszy A3/A4 poziomo i pionowo z ramką, strefami i tabliczką.
- **PDF** – „Wczytaj → PDF jako podkład” wstawia strony PDF jako zablokowane tło kart (PDF.js lokalnie, bez internetu); rysujesz nad nim i zapisujesz nowy PDF. Linie, kształty i litery zostają wektorami, więc są ostre także po ponownym zapisie; strona, której nie da się tak oddać, wchodzi jako obraz 384 DPI. „Wczytaj → PDF do edycji” zamienia teksty na zwykłe pola tekstowe (treść, położenie, rozmiar, kolor, pogrubienie), a obrazy i linie zostawia jako tło; krój pisma jest dobierany z dostępnych w programie, a skan bez warstwy tekstu zostaje obrazem. Z pliku wielostronicowego wybierasz strony (np. `1, 3, 5-8`, najwyżej 20 naraz), a przy pliku z hasłem program o nie pyta. „Zapisz → PDF” drukuje arkusze A5–A2 w dokładnym formacie papieru, „Dopasuj do A3” skaluje panel na jedną stronę, „Wszystkie karty” drukuje każdą kartę osobno. „Kilka kart na arkuszu” mieści od 2 do 9 kart na stronie albo układa je w broszurę do złożenia na pół. „Plakat z kilku kartek” dzieli duży panel na kartki A4 lub A3 do sklejenia: z zakładką na klej, znakami cięcia i podglądem podziału. W PDF ze wszystkich kart może być wspólna stopka i numer strony.
- **Animacje** – osobna sekcja „Animacja” dla linii, strzałek, linii łamanej, kształtów i kontenerów (działają też w eksporcie HTML i w Podglądzie). Tryby linii: kropka, kilka kropek, kometa, płynące strzałki i kreski, rysowanie, pulsowanie, migotanie, poświata, zmiana koloru, tęcza, oddychanie; tryby ramek: biegnący odcinek, kilka odcinków, dwa naprzeciw, marsz mrówek i inne. Prędkość (1–100, stała w px/s – duży i mały element animują się tak samo szybko), grubość efektu w px, kierunek (też tam i z powrotem), łagodny ruch, drugi kolor, kolor obwódki kropki, opóźnienie i „Tylko raz”.
- **Wygoda pracy** – menu kontekstowe (prawy przycisk myszy: duplikuj, kopiuj/wklej, kolejność, grupuj, zablokuj, powiel w siatce, zapisz jako komponent), edycja tekstu w miejscu wyglądająca jak gotowy element, regulacja pól liczbowych myszą (przeciągnij po nazwie pola; Shift ×10, Ctrl ×0,1) oraz menu ustawień (zębatka na górnym pasku: motyw, język, napisy pod ikonami narzędzi, przewodnik i „Zresetuj program”).
- **Dotyk i telefon** – zoom płótna dwoma palcami (zamiast powiększania strony), długie przytrzymanie otwiera menu kontekstowe, tryb „Zaznaczanie wielu” (dotknięcia dodają do zaznaczenia, a przeciągnięcie rysuje ramkę), większe pole trafienia uchwytów; pasek narzędzi można zwęzić do samych ikon (menu ustawień → „Pokaż napisy pod ikonami narzędzi”).
- **Warstwy** – kolejność warstw i elementów zmieniasz strzałkami; wyszukiwarka i grupy (ukryj, zablokuj, zaznacz całą grupę).
- **Układ** – wyrównanie (do zaznaczenia, kluczowego elementu lub panelu), równe odstępy, rozkład po okręgu, grupowanie, ta sama szerokość / wysokość i powielanie w siatce.
- **Kształty i style** – operacje Suma / Różnica / Część wspólna, uchwyty gwiazd i zaokrągleń, styczne splajnu, przycinanie obrazu do kształtu, kopiowanie i własne style (z eksportem do pliku), historia kroków, import SVG jako edytowalnych kształtów oraz kontrola dostępności panelu.
- **Edycja linii** – linię łamaną i splajn poprawiasz punkt po punkcie (przeciąganie, dodawanie i usuwanie punktów, domykanie, groty na końcach, wypełnienie); bazgroły można uprościć do splajnu.
- **Panel właściwości** w pięciu zakładkach: Właściwości, Treść (także działanie po kliknięciu, przewijanie i widoczność), Efekty, Animacja i Akcje (style i polecenia), z nagłówkiem przypiętym podczas przewijania.
- **Linijki i prowadnice**, siatka, przyciąganie.
- **Zapis projektu** (`Ctrl + S`) – pierwszy raz program pyta o miejsce, a potem zapisuje wszystkie karty od razu do tego samego pliku. Nazwa pliku jest widoczna nad płótnem, a kropka przy niej oznacza niezapisane zmiany. Do tego „Zapisz jako…” (`Ctrl + Shift + S`) i lista ostatnich plików w menu „Wczytaj” (Chrome i Edge; inne przeglądarki pobierają plik).
- **Kopie zapasowe** – program sam zachowuje wcześniejsze wersje projektu (co 10 minut pracy, do 14 dni, w tej przeglądarce). „Wczytaj → Kopie zapasowe…” pokazuje je z podglądem i przywraca.
- **Wszystkie karty jako obrazy** – „Zapisz → Obraz → Karty w pliku ZIP” zapisuje każdą kartę jako osobny PNG, JPEG lub WebP, a wszystkie w jednym pliku .zip.
- **Mniej ruchu** – zapisana strona zatrzymuje animowane linie i ramki u osób, które wyłączyły animacje w systemie.
- **Tabela prosto z Excela** – skopiuj komórki i naciśnij `Ctrl + V` albo upuść plik `.xlsx` lub `.csv` na płótno, a powstanie gotowa tabela do edycji, razem ze scalonymi komórkami.
- **Dokumenty seryjne z Excela** – zaprojektuj jeden dyplom, identyfikator, etykietę lub ofertę, wstaw pola z arkusza (np. `{Imię}`), a „Zapisz → Seryjnie z Excela…” zrobi po jednym dokumencie z każdego wiersza, także z innym zdjęciem na każdym: w jednym pliku PDF, w osobnych plikach PDF lub obrazach (ZIP) albo po kilka sztuk na arkuszu do druku.
- **Projekt ze wszystkimi kartami** – „Zapisz → JSON → Wszystkie karty” zapisuje wszystkie zakładki w jednym pliku .json do dalszej edycji.
- **Zakładki** i wiele paneli w jednym projekcie (karty można duplikować, przestawiać przeciąganiem i przywracać po zamknięciu), **wspólne elementy** na wszystkich kartach (nagłówek, logo lub stopkę zmieniasz raz; można je przypiąć do dolnej lub prawej krawędzi albo rozciągnąć na szerokość, gdy karty mają różne rozmiary), galeria szablonów i presety.
- **Wymiary panelu** od 1 do 3840 px (4K).
- **Motyw** jasny i ciemny.
- **Eksport**: HTML (samodzielny plik), **Fragment HTML** (blok do wklejenia w istniejącą stronę, bez `<html>`/`<head>`/`<body>`, kilka paneli na jednej stronie nie koliduje), **Iframe** (pełna izolacja od stylów i skryptów strony), opis i obrazek strony pokazywane po wysłaniu linku, obraz (PNG, JPEG, WebP, GIF – także animowany, BMP 24-bitowa / 256 / 16 kolorów / monochromatyczna – w skali 1x–3x, ikona ICO 16–256 px), **wektorowy SVG** (natywne kształty, teksty i obrazy – otwiera się w Inkscape, Illustratorze i Figmie; elementy bez wiernego odpowiednika zostają w `foreignObject`), **wektorowy PDF** (gotowy plik od razu, z tekstem do zaznaczania i klikalnymi odnośnikami – Chrome i Edge na komputerze, po jednorazowej zgodzie na użycie krojów pisma; w innych przeglądarkach przez okno drukowania; także jako **formularz do wypełniania** w czytniku PDF); tryby dla urządzeń mobilnych. Import wcześniej zapisanych paneli.

## Języki interfejsu

Pozycja **Język interfejsu** w menu ustawień (zębatka na górnym pasku) zmienia język całego interfejsu, galerii szablonów, komunikatów i domyślnych tekstów nowych elementów. Wybór zapamiętuje przeglądarka; **domyślnym językiem jest angielski** (zmienisz to w `js/i18n/i18n.js`, pole `defaultLang`). Wbudowane są **polski** (język źródłowy) i **angielski**. Zawartość płótna (teksty, które wpisujesz w panelu) nigdy nie jest tłumaczona.

**Dodanie kolejnego języka** – dwa sposoby:

1. **Z poziomu aplikacji (bez zmian w kodzie):** menu ustawień → „Język interfejsu” → „Pobierz szablon do tłumaczenia (.json)”, przetłumacz wartości w pliku (klucze, czyli polskie teksty, zostają bez zmian), zmień pola `code` (np. `de`) i `name` (np. `Deutsch`), a potem w tym samym menu „Dodaj język z pliku (.json)…”. Język zapisuje się w przeglądarce i można go usunąć z menu.
2. **Na stałe w projekcie:** skopiuj `js/i18n/en.js` jako `js/i18n/de.js`, zmień kod i nazwę w `PB.i18n.register('de', 'Deutsch', …)`, przetłumacz wartości i dopisz `<script src="js/i18n/de.js"></script>` w `index.html` **przed** wywołaniem `PB.i18n.boot()`.

Format pakietu: `dict` – słownik „polski tekst → tłumaczenie”; `rules` – (opcjonalnie) reguły dla tekstów z liczbami lub nazwami, np. `["^Zaznaczono (\\d+) element\\S*$", "{1} elements selected"]` (`{1}` = fragment dosłownie, `{t1}` = fragment przetłumaczony słownikiem). W konsoli przeglądarki `PB.i18n.missing()` wypisuje teksty widziane w interfejsie, których brakuje w bieżącym języku.

## Uruchomienie

Nie wymaga instalacji ani budowania.

- Otwórz `index.html` w przeglądarce (działa także z dysku, przez `file://`), albo
- skorzystaj z wersji online pod adresem podanym wyżej.

Dane (szablony, ustawienia, motyw) zapisują się w `localStorage` przeglądarki, a zdjęcia w IndexedDB, osobno dla każdego adresu.

## Przykłady i szablony

Galeria szablonów (przycisk „Szablony” na górnym pasku) zawiera gotowe projekty: rezerwację wizyty, formularz kontaktowy, ankietę satysfakcji, cennik, kartę produktu, nowoczesne CV A4, kalkulator wyceny, dashboard sprzedażowy, grafik urlopów A4 oraz fakturę / wycenę A4. Trzy szablony pokazują działania na stronie: protokół odbioru z podpisami, zamówienie w trzech krokach (kilka kart naraz) i cennik z wyszukiwarką. Cztery kolejne pokazują sekcje zwijane (pytania i odpowiedzi), kolory warunkowe (rejestr faktur), film z okładką (produkt z filmem) oraz pola wypełniane z Excela (dyplom seryjny). Quiz z oceną i karta czasu pracy z sumą godzin i wypłatą uzupełniają listę. „Ekran w recepcji” to cztery karty na telewizor, które same się zmieniają. Razem jest ich 57, a wśród nich koszyk i karty sklepu, dziewięć innych układów CV (m.in. proste do portali rekrutacyjnych, na pierwszą pracę, dla programisty i menedżerskie), dashboardy, kalkulatory i arkusze rysunkowe. Każdy ma własną listę kolorów projektu, więc zmiana jednego koloru przemalowuje cały szablon. Pliki szablonów są w folderze `examples/`. Kategoria **Aplikacje mobilne** ma cztery makiety z kilku połączonych ekranów: logowanie i profil, sklep, czat oraz finanse.

Własne szablony możesz dodać na dwa sposoby:
- zapisać bieżącą kartę albo wszystkie karty do „Moich szablonów” w galerii (trafiają do `localStorage`),
- dopisać wpis do `examples/index.json` (opcjonalne, wczytywane przez HTTP) w formacie `{ "templates": [ { "id", "cat", "name", "desc", "panel", "elements" } ] }`.

## Struktura projektu

```
index.html          punkt wejścia, style i kolejność skryptów
tailwind.js         lokalna kopia Tailwind (działa offline)
js/core/            rejestr elementów, stan, renderowanie, narzędzia, ikony
js/widgets/         definicje elementów (basic, extra, formula, chart, table, annotations, ...) i silnik animacji (flow.js)
js/ui/              inspektor (+ sekcja Animacja, regulacja liczb), warstwy, pasek górny, pasek narzędzi, akcje, menu kontekstowe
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
