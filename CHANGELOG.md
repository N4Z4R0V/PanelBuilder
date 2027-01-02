# Historia zmian

## 1.121.2 – 2027-01-02

### Naprawiono
- **Podgląd**: skróty klawiszowe nie zmieniają już panelu. Wcześniej Ctrl+A i Delete usuwały w Podglądzie wszystkie elementy.
- **Wycinanie i wklejanie**: Ctrl+X zawsze usuwa to, co było zaznaczone, także gdy zaraz potem klikniesz coś innego. Element wklejony na inną kartę nie łączy się z przypadkowym elementem, a „Wklej skopiowane w edytorze” wstawia ostatnio skopiowany wycinek.
- **Cofanie**: stopka PDF i automatyczna zmiana kart cofają się na wszystkich kartach naraz i nie znikają przy cofaniu czegoś innego. Skok o kilka kroków w „Historii” cofa też zmiany na pozostałych kartach. Cofanie w trakcie rysowania linii łamanej nie usuwa innego elementu.
- **PDF z odnośnikami**: adres ze znakiem „%” nie blokuje już zapisu i prowadzi pod właściwą stronę.
- **Formularz na stronie**: wymagane pole „Radio” wystarczy zaznaczyć raz w grupie. Wcześniej takiego formularza nie dało się wysłać.
- **Formuły w tabeli**: widzą tekst i puste komórki, np. `=if(B2="tak"; 100; 0)`, `=A2 & " – " & B2` oraz pola `{pole$}`. Formuła licząca z karty KPI od razu pokazuje aktualny wynik.
- **Wykres i KPI**: kwoty takie jak „1 234,50 zł”, np. z arkusza w dokumentach seryjnych, nie są już zerem. W panelu po angielsku wykres ma kropkę dziesiętną.
- **Sortowanie na stronie**: „—” lub „brak” w kolumnie nie psuje kolejności liczb.
- **Wklejanie z Excela w panelu po prawej**: komórki z podziałem wiersza i z cudzysłowem trafiają na swoje miejsca.
- **Wielkość liter**: nie psuje już formuł, tekstu formatowanego ani quizu ze zdjęciami.
- **Warunki**: pole zależne od pola, które samo jest ukryte, też się chowa.
- **Strona ze wszystkimi kartami**: karta o tytule „Back”, „Next” lub „Prev” otwiera się z menu i w prezentacji. Podpisywanie się w prezentacji nie przełącza slajdu.
- **Obrócone zdjęcia**: „Wytnij” i „Zamaluj” działają we właściwym miejscu, a przycięte zdjęcie się nie przesuwa.
- **Kopiowanie wyglądu**: przenosi cień, kursywę i podkreślenie, nie skraca strzałek i nie wyłącza efektów zwykłych elementów.
- **Przesuwanie strzałkami**: połączone linie idą za elementem, a element przyczepiony do innego daje się przesunąć i wyrównać.
- **Łączenie kształtów**: wynik zostaje na warstwie kształtów.
- **Wczytywanie SVG**: przezroczyste wypełnienie nie jest czarne, ukryte warstwy są pomijane, a krycie grup zostaje.
- **Zapis obrazu**: niewidoczny znak w tekście wklejonym z innego programu nie blokuje zapisu, a zmiana karty w trakcie zapisu nie psuje animowanego GIF-a.
- **Własne szablony**: w programie po angielsku zachowują swój język i format liczb.
- **Praca bez internetu**: działa już po pierwszym otwarciu strony i od razu po aktualizacji.
- **Drobne**: menu pod prawym przyciskiem pokazuje właściwe „Zablokuj / Odblokuj”, dodany język zachowuje format liczb, a pytania z opcjami z wczytanej strony HTML pozostają osobnymi grupami.

## 1.121.1 – 2027-01-02

### Naprawiono
- **Angielskie nazwy w programie**: tłumaczenia z szablonów nie zmieniają już napisów programu, np. sekcja „Dostępność” nazywa się „Accessibility” (było „Availability”), a „Kwota” w formacie liczb – „Currency”. Pisownia jest wszędzie amerykańska („color”).
- **Brakujące tłumaczenia na angielski**: pasek stanu, gdy jakiś element leży poza panelem, oraz opisy narzędzi „Wypełnij”, „Selektor kolorów”, „Zaznaczenie prostokątne” i „Lasso”, pasek nad zaznaczonym fragmentem zdjęcia i kilkanaście rzadziej widocznych napisów.

## 1.121.0 – 2027-01-01

### Dodano
- **Szablon „Ekran w recepcji”**: cztery karty na telewizor – powitanie z zegarem i kodem Wi-Fi, godziny otwarcia, cennik i odliczanie do wydarzenia. Karty same się zmieniają co 15 sekund i wypełniają cały ekran. Zapisz je jako HTML ze wszystkimi kartami.

### Naprawiono
- **Ikona zegara**: w bibliotece ikon i w elementach „Ikona” znów jest zegar ze wskazówkami (w 1.120.0 zastąpiła go ikona nowego elementu).

## 1.120.0 – 2027-01-01

### Dodano
- **Zegar i odliczanie**: nowy element w grupie „Dane i obliczenia”. Pokazuje bieżącą godzinę i datę albo czas, który został do wybranej chwili, np. na ekranie w recepcji. Wybierasz sekundy, zapis daty, napis nad zegarem i napis po zakończeniu odliczania. Zegar działa bez internetu, a nazwy dni i miesięcy są w języku panelu.

## 1.119.1 – 2027-01-01

### Naprawiono
- **Zaokrąglanie w formułach**: `round` przy końcówce dokładnie pół grosza czasem zaokrąglał w dół, np. `round(0,70*5%; 2)` dawało 0,03 zamiast 0,04. Teraz liczy tak jak Excel, także dla liczb ujemnych (`round(-2,5)` to -3).
- **„-0” w wynikach**: formuły i tabele pokazują zwykłe zero.
- **Karty na całym ekranie**: po obróceniu telefonu karta od razu mieści się pod rozwiniętym menu.
- **Godziny z Excela**: czas w formacie `[h]:mm` z sekundami nie jest już zawyżany o minutę, a `[h]:mm:ss` zachowuje sekundy.
- **Zapis do Excela**: wynik zaokrąglony w tabeli do liczby całkowitej wygląda tak samo w pliku, a dokładna wartość zostaje w komórce.

## 1.119.0 – 2027-01-01

### Dodano
- **Częściowe punkty w quizie**: zaznacz „Część punktów za część poprawnych odpowiedzi”, a w pytaniu z kilkoma poprawnymi odpowiedziami wybranie tylko części z nich da część punktów. Każda błędna odejmuje tyle, ile dodaje poprawna, najmniej do zera. Takie odpowiedzi są oznaczone „◐ Częściowo dobrze”, a ułamki punktów widać w wyniku i w pliku CSV.

## 1.118.0 – 2027-01-01

### Dodano
- **Karty na całym ekranie**: w „Strona z kilku kart” zaznacz „Dopasuj karty do całego ekranu”, a na zapisanej stronie każda karta wypełni okno, np. na telewizorze. Proporcje zostają, a wolne miejsce obok dostaje kolor tła karty. Na telefonie i na wydruku nic się nie zmienia.

### Naprawiono
- **Układ jednokolumnowy na telefonie**: karta z krótkimi tekstami zajmuje całą szerokość ekranu zapisanej strony, a nie wąski pasek na środku.
- **Wydruk strony z kilku kart**: obudowa makiety telefonu nie rozciąga się na całą szerokość kartki.

## 1.117.0 – 2027-01-01

### Dodano
- **Strona, która sama zmienia karty**: w „Strona z kilku kart” ustaw „Karty zmieniają się same” (co 5–120 sekund), a zapisana strona pokazuje karty w kółko, np. na ekranie w recepcji. Po kliknięciu lub pisaniu karta czeka co najmniej minutę, wideo i nagrania z pliku grają do końca, a przycisk w rogu zatrzymuje zmianę. Ekran nie gaśnie, jeśli przeglądarka na to pozwala.

## 1.116.1 – 2027-01-01

### Naprawiono
- **Odtwarzacz muzyki w Podglądzie**: z włączonym „Graj dalej po przejściu na inną kartę” muzyka nie milknie przy zmianie karty, a po powrocie odtwarzacz pokazuje ten sam utwór i miejsce. Na zapisanej stronie działało to już wcześniej.
- **Dokumenty seryjne**: pola z arkusza, np. `{Imię}`, są podmieniane także w tytułach utworów odtwarzacza muzyki.

## 1.116.0 – 2026-12-31

### Dodano
- **Wszystkie tabele w jednym pliku Excela**: „Zapisz” → „Tabele do Excela” zbiera tabele ze wszystkich kart, każdą na osobnym arkuszu nazwanym jak karta. Kolory, formaty i formuły działają tak samo jak przy zapisie jednej tabeli.

## 1.115.0 – 2026-12-31

### Dodano
- **Szablon „Karta czasu pracy A4”**: tydzień od–do z przerwami i zmianą nocną, godziny razem, nadgodziny powyżej 8 godzin i wypłata według stawki. Ma pola na nazwisko i podpisy, a tabelę można zapisać do Excela z działającymi formułami.

### Naprawiono
- Tabela z godzinami zapisana do Excela liczy dobrze także po wpisaniu w Excelu godzin w puste komórki.

## 1.114.2 – 2026-12-31

### Naprawiono
- **Zasłona „Ukryj” w SVG jest kryjącym polem.** Wcześniej rozmycie działało tylko w części programów, a w pozostałych tekst pod zasłoną był ostry.
- **Zapisana strona HTML, fragment i strona z kart: na wydruku zasłona jest kryjąca**, także w trybie jednolitego koloru, który przeglądarka pomijała razem z kolorami tła.

## 1.114.1 – 2026-12-31

### Naprawiono
- **Zasłona „Ukryj” nie przepuszcza już ostrego tekstu** w obrazach (PNG, JPEG, WebP, GIF, BMP, ICO) i w PDF, gdy panel ma przezroczyste tło. Na zwykłym tle tekst słabo prześwitywał przy krawędzi panelu.
- Zasłona „Matowe szkło” nie pokazuje już znaków `");">` i ma swoją ziarnistość.
- Na wydruku (okno drukowania, także plakat i kilka kart na arkuszu) rozmyta zasłona jest szara i kryjąca. Wcześniej tekst pod nią drukował się ostro, bo przeglądarka nie rozmywa tła na papierze.

## 1.114.0 – 2026-12-31

### Dodano
- **Godziny w formułach**: `=C2-B2` liczy czas pracy od–do, `=sum(D2:D6)` sumę godzin z tygodnia (także ponad dobę, np. 41:30), a `=D7*30` wypłatę według stawki. Działa w tabelach, w elemencie „Formuła”, w kartach KPI i z polami godziny. Nowe funkcje: `timediff(do; od)` (także przez północ), `hours(czas)` i `time(godziny; minuty)`. Godziny można sortować i porównywać w kolorach warunkowych, a w pliku Excela są prawdziwymi godzinami.
- **Przycisk przezroczystego tła** przy polu „Kolor tła” panelu. Drugie kliknięcie przywraca poprzedni kolor. W edytorze przezroczystość widać jako szachownicę.

### Naprawiono
- Panel z przezroczystym tłem miał w pliku SVG czarne tło.

## 1.113.0 – 2026-12-31

### Dodano
- **Punkty za pytania w quizie**: każde pytanie może być za 1–100 punktów (pole „Punkty za pytanie” albo wiersz `# 3` w pytaniach wpisanych jako tekst). Wynik, procent, próg zaliczenia, plik CSV i test do druku liczą się z punktów, a uczestnik widzi, ile jest warte pytanie. Pytania bez podanej liczby są za 1 punkt.

## 1.112.0 – 2026-12-31

### Dodano
- **Zdjęcia w pytaniach quizu**: „Dodaj zdjęcie” przy pytaniu w prawym panelu albo upuszczenie pliku na zaznaczony quiz. Zdjęcie ma opis dla niewidomych, wspólną wysokość ustawia się dla całego quizu. Jest zapisane w pliku HTML, widać je też w podsumowaniu wyniku i w teście do druku. W pytaniach wpisanych jako tekst można podać adres zdjęcia z internetu: `! https://… | opis`.

## 1.111.0 – 2026-12-31

### Dodano
- **Quiz** (lewy panel, grupa „Pola formularza”): pytania z jedną, kilkoma lub wpisywaną odpowiedzią, prawda / fałsz i wyjaśnienia. Pytania układa się w prawym panelu albo wkleja jako tekst. Do wyboru: pytania po jednym lub wszystkie naraz, losowa kolejność, losowanie części pytań, limit czasu, próg zaliczenia i pytanie o imię.
- Quiz działa w Podglądzie, w prezentacji i w zapisanym pliku HTML. Wynik można zapisać do pliku CSV albo wysłać przyciskiem formularza, a formuły i warunki widoczności mogą z niego korzystać, np. pokazać dyplom od 80%.
- „Utwórz test do druku” robi z quizu karty A4 z pytaniami i osobną kartę z kluczem odpowiedzi.
- Szablon „Quiz z oceną”.

### Naprawiono
- Kwoty ze znakiem waluty z przodu, np. „$1,234.50” lub „€3”, liczą się w formułach. Wcześniej dawały 0.
- Liczby niemieszczące się w kolumnie po zapisie tabeli do Excela są zmniejszane, zamiast pokazywać „####”.
- Pasek prezentacji mieści się na ekranie telefonu.

## 1.110.0 – 2026-12-31

### Dodano
- **Zapis tabeli do Excela (.xlsx)**: przycisk „Zapisz tabelę do Excela” w prawym panelu tabeli i w wyszukiwarce poleceń (Ctrl + K). Plik ma kolory (także te z reguł warunkowych), czcionki, linie, scalone komórki i szerokości kolumn. Liczby, kwoty, procenty i daty są prawdziwymi wartościami z formatem, a formuły działają dalej. Formuły, których Excel nie policzyłby tak samo, np. z polami formularza, są zapisywane jako wyniki, a program podaje ich liczbę.

## 1.109.0 – 2026-12-31

### Dodano
- **Odtwarzacz muzyki** (lewy panel, grupa „Tekst i media”): własna lista utworów z plików, całego folderu albo linków, także do radia internetowego. Utworom można zmieniać tytuły i kolejność. Na stronie, w Podglądzie i w prezentacji działa odtwarzanie, przewijanie utworu, głośność, losowa kolejność i powtarzanie listy, a po włączeniu opcji muzyka gra dalej po przejściu na inną kartę. Niedziałający link jest pomijany. Pliki są zapisywane w projekcie: do 20 MB każdy i 100 MB razem.

### Naprawiono
- Film i dźwięk włączone w Podglądzie milkną po powrocie do edycji. Wcześniej grały dalej.

## 1.108.0 – 2026-12-31

### Dodano
- **Automatyczny pokaz** w prezentacji: karty zmieniają się same co 5–120 sekund, a po ostatniej wraca pierwsza, np. na ekranie w recepcji. Włącza go klawisz A, przycisk na pasku prezentacji albo polecenie „Automatyczny pokaz” (Ctrl + K). Odliczanie zaczyna się od nowa, gdy ktoś klika lub pisze na karcie, wczytany z pliku film gra do końca, a ekran nie gaśnie.

## 1.107.1 – 2026-12-31

### Zmieniono
- Szablony „Faktura / wycena”, „Oferta handlowa”, „Cennik z wyszukiwarką” i „Rejestr faktur” pokazują w tabelach kwoty w pełnym zapisie, np. „1 200,00 zł”.
- W szablonie dashboardu sprzedaży wartości przy suwakach nie mają już dopisku „zł”, bo są podane w tysiącach.
- „Separator tysięcy” w formułach i kafelkach KPI działa po polsku od 1000 („4 820,00 zł”), tak samo jak w tabeli. Wcześniej odstęp pojawiał się dopiero od 10 000.

## 1.107.0 – 2026-12-31

### Dodano
- **Wypełnianie formuły w dół**: przycisk „↓ Wypełnij” na pasku nad tabelą kopiuje zaznaczoną komórkę do wierszy poniżej, a `=B2*C2` zmienia się w `=B3*C3`, `=B4*C4` i tak dalej. Jedna komórka wypełnia puste pola pod sobą, a zaznaczony zakres – wszystkie swoje wiersze. Razem z formułą kopiuje się format liczb, a wiersz z sumą zostaje bez zmian.
- **Znak `$` w formułach tabeli** blokuje komórkę przy wypełnianiu, np. `=B2*$D$1` liczy zawsze ze stawką z D1.

## 1.106.0 – 2026-12-31

### Dodano
- **Format liczb w tabeli**: kwota (zł, €, $, £, CHF, Kč, ₴), procent albo liczba, z odstępem co tysiąc i wybraną liczbą miejsc po przecinku. Zaznacz komórki lub całą kolumnę i wybierz format na pasku nad tabelą, np. „2469” zmieni się w „2 469,00 zł”. Formuły liczą dalej na zwykłych liczbach, a zapis dziesiętny zależy od języka panelu. Nowy wiersz przejmuje format od sąsiedniego. W pliku CSV kwoty są bez waluty, żeby Excel widział w nich liczby.

## 1.105.1 – 2026-12-31

### Poprawiono
- **Formuły w tabeli przesuwają się razem z komórkami** po wstawieniu lub usunięciu wiersza albo kolumny. Wcześniej `=sum(B2:B3)` po wstawieniu wiersza liczyło inne komórki i dawało zły wynik. Wiersz wstawiony tuż nad podsumowaniem wchodzi do sumy, a po usunięciu komórki, do której odwołuje się formuła, jest w niej `#REF!` i wynik „—”.
- **Przecinek dziesiętny w formułach**: `=B2*1,23` i `round(2,345; 2)` działają w językach, które go używają. Argumenty oddzielaj średnikiem, bo `max(3,5)` to teraz jedna liczba. Kropka działa jak dotąd.
- Liczba łączona z tekstem ma przecinek zgodnie z językiem panelu: `=B1 & " zł"` daje „1234,5 zł”.
- **Procenty**: `200*23%` daje 46, a komórka „12%” liczy się w formule jako 0,12 (wcześniej jako 12). Suma i średnia samych procentów też są procentem. Zapis `7 % 3` nadal daje resztę z dzielenia.
- Zakres w formule, np. `sum(B2:B5)`, uwzględnia liczby z minusem drukarskim (`−5`).

## 1.105.0 – 2026-12-31

### Dodano
- **Wskaźnik w prezentacji**: czerwona kropka zamiast kursora, włączana klawiszem L albo przyciskiem na pasku. Z okna prowadzącego (N) też można pokazywać: przesuwaj mysz po miniaturze „Teraz”, a kropka pojawi się w tym samym miejscu slajdu.

## 1.104.0 – 2026-12-31

### Dodano
- **Notatki do druku**: plik PDF w formacie A4 z miniaturą każdej karty i jej notatkami. Przycisk „Zapisz notatki do PDF” jest pod notatkami w prawym panelu, a w menu „Zapisz” → PDF pozycja „Notatki do prezentacji (A4)”. Do zwykłego PDF i na stronę notatki nadal nie trafiają.

## 1.103.0 – 2026-12-31

### Dodano
- **Zapis tabeli do pliku CSV**, który otworzysz w Excelu: przycisk „Zapisz tabelę do CSV” pod danymi tabeli i polecenie w wyszukiwarce (Ctrl + K). Zamiast formuł w pliku są ich wyniki. Plik można też wczytać z powrotem do tabeli lub wykresu.

### Poprawiono
- Formuły rozpoznają liczbę z minusem drukarskim (`−5`), np. wklejoną z Worda. Wcześniej liczyły ją jako 0.

## 1.102.0 – 2026-12-30

### Dodano
- **Daty w formułach**, w polu „Formuła”, w tabeli i w warunkach widoczności. `today()` to dzisiejsza data, `today() + 14` to termin za 14 dni, `days(B2)` to liczba dni do daty z komórki, `addmonths(B2; 1)` to ta sama data za miesiąc. Są też `date`, `year`, `month`, `day` i `weekday`. Formuły czytają pole daty na stronie, np. `days({date_1})`. „Dzisiaj” liczy się w dniu otwarcia strony.
- **Teksty w formułach tabeli**, np. `=if(B2<today(); "po terminie"; "w terminie")`. Wcześniej taka komórka pokazywała „—”.

### Poprawiono
- Dwie formuły, które odwołują się do siebie nawzajem przez tekst (np. `{formula_1$}`), nie zawieszają już programu.

## 1.101.1 – 2026-12-30

### Poprawiono
- **Daty z godziną w tabeli** (np. `05.03.2024, 09:00`, tak wczytują się z Excela) sortują się we właściwej kolejności i działają na nie kolory terminów.
- Tabela rozpoznaje też daty zapisane jako `05.01.2020 r.`, `05.01.20`, `2020/01/05` i słownie: `5 stycznia 2020`.

## 1.101.0 – 2026-12-30

### Dodano
- **Notatki i zegar w prezentacji.** Do każdej karty możesz wpisać notatki („Notatki do prezentacji” w prawym panelu). W czasie pokazu klawisz N otwiera osobne okno prowadzącego: z notatkami, podglądem następnej karty, godziną i czasem od początku pokazu. Z tego okna można też zmieniać karty. Notatki nie trafiają do HTML, PDF ani na obrazy.
- **Przycisk pełnego ekranu w prezentacji** (klawisz F).

## 1.100.0 – 2026-12-30

### Dodano
- **Daty w kolorach warunkowych tabeli.** Nowe warunki: „data przed dzisiaj”, „dzisiejsza data” i „data w ciągu … dni”. Zapisana strona liczy dni od nowa przy każdym otwarciu, więc miniony termin sam zmienia kolor. Szablon „Rejestr faktur” korzysta z tych reguł.

## 1.99.0 – 2026-12-30

### Dodano
- **Galeria zdjęć.** Nowy element układa kilka zdjęć w równą siatkę. Zdjęcia wczytujesz naraz albo upuszczasz na galerię, a potem ustawiasz ich kolejność, podpisy, liczbę kolumn i odstęp. Na zapisanej stronie, w Podglądzie i w prezentacji kliknięcie powiększa zdjęcie, a strzałki lub przesunięcie palcem pokazują następne. W PDF, SVG i na obrazach widać całą siatkę.

### Poprawiono
- Okładka filmu w SVG i PDF ma teraz zaokrąglone rogi, tak jak na płótnie.

## 1.98.0 – 2026-12-30

### Dodano
- **Cztery szablony** pokazujące nowsze funkcje: „Pytania i odpowiedzi” (sekcje zwijane), „Rejestr faktur” (kolory warunkowe, szukanie, sortowanie i suma), „Produkt z filmem” (film z własną okładką) i „Dyplom seryjny A4” (pola i zdjęcie z arkusza Excela). Razem jest ich 54.

### Poprawiono
- Napis „Obrazek” w pustym polu na zdjęcie jest teraz przetłumaczony także na zapisanej stronie i na obrazach.

## 1.97.1 – 2026-12-30

### Poprawiono
- **Zapisana strona w oknie węższym niż panel.** Wcześniej część panelu była ucięta i nie dało się do niej przewinąć. Teraz przy „Skalowaniu do szerokości ekranu” i „Układzie jednokolumnowym” panel zmniejsza się do szerokości okna, a przy „Stałym rozmiarze” stronę można przewinąć.
- **Powiększanie w Podglądzie** nie kasuje już wpisanego tekstu, nie zatrzymuje filmu i nie zwija otwartych sekcji.

## 1.97.0 – 2026-12-30

### Dodano
- **Wideo i dźwięk.** Nowy element odtwarza film z YouTube lub Vimeo, plik z internetu albo plik z dysku (do 20 MB), zapisany w projekcie i działający bez internetu. Plik można też upuścić na płótno. Do wyboru: okładka, odtwarzanie w kółko i start od razu bez dźwięku. Film z YouTube wczytuje się dopiero po kliknięciu, a po zmianie karty lub zamknięciu okna odtwarzanie się zatrzymuje. W PDF, SVG i na obrazach widać okładkę, w PDF z linkiem do filmu.

## 1.96.0 – 2026-12-30

### Dodano
- **Prezentacja kart na pełnym ekranie.** Przycisk „Prezentacja” na pasku kart (albo Alt+Enter) pokazuje karty jedna po drugiej, jak slajdy dopasowane do ekranu. Dalej: strzałka, spacja lub klik w puste miejsce, wstecz: strzałka w lewo, koniec: Esc. Pola, zakładki i przyciski na kartach działają jak na zapisanej stronie, a puste karty są pomijane.

## 1.95.0 – 2026-12-30

### Dodano
- **Kolory warunkowe w tabeli.** Komórka sama zmienia tło i kolor tekstu zależnie od wartości, np. liczby poniżej zera na czerwono, a „Zapłacone” na zielono. Reguła działa w wybranej kolumnie lub w całej tabeli i może pokolorować cały wiersz. Porównuje liczby (także z walutą lub %), daty i teksty. Działa w edytorze, na stronie, w PDF, SVG i na obrazach, także dla wyników formuł i po posortowaniu.

## 1.94.0 – 2026-12-30

### Dodano
- **Własne kroje pisma z pliku.** W sekcji „Czcionka i tekst” przycisk „Wczytaj krój z pliku” przyjmuje pliki TTF, OTF, WOFF i WOFF2 (także kilka odmian naraz); plik można też upuścić na okno programu. Krój trafia na listę i jest dołączany do projektu, HTML, SVG, obrazów i PDF, więc tekst wygląda tak samo na każdym komputerze. Limit to 8 MB na plik. Tekst krojem WOFF lub WOFF2 wchodzi do PDF jako obraz, a krojem TTF i OTF jako tekst.

## 1.93.0 – 2026-12-29

### Dodano
- **Sekcje zwijane (pytania i odpowiedzi).** Nowy element w grupie „Układ i okna”. Na zapisanej stronie i w Podglądzie kliknięcie pytania rozwija odpowiedź. Można wybrać, co jest rozwinięte na początku i czy otwarta może być tylko jedna sekcja. W PDF, SVG i na obrazach widać wszystkie odpowiedzi.

## 1.92.0 – 2026-12-29

### Dodano
- **Inne zdjęcie na każdym dokumencie seryjnym**, np. na identyfikatorach. W arkuszu jest kolumna z nazwami plików, w oknie „Dokumenty seryjne z Excela” wybierasz ją dla obrazu na panelu i wskazujesz zdjęcia. Gdy zdjęcia brakuje, miejsce zostaje puste, a program podaje nazwę pliku.

## 1.91.0 – 2026-12-29

### Dodano
- **Dokumenty seryjne z Excela.** „Zapisz → Seryjnie z Excela…” robi po jednym dokumencie z każdego wiersza arkusza (.xlsx lub CSV), np. dyplomy, identyfikatory, etykiety, wizytówki. Pola, np. `{Imię}`, wstawiasz kliknięciem albo wpisujesz w tekst, tabelę, wykres, kod QR lub kreskowy. Wynik to jeden PDF, osobne pliki PDF lub obrazy w ZIP albo kilka sztuk na arkuszu, także w prawdziwym rozmiarze i z ramką do cięcia.

### Naprawiono
- Duże zdjęcia WebP, GIF i SVG (powyżej 2400 px) zachowują przezroczyste tło. Wcześniej po wczytaniu robiło się czarne.

## 1.90.0 – 2026-12-29

### Dodano
- **Opis i obrazek strony do udostępniania.** Nowa sekcja „Udostępnianie strony” w ustawieniach panelu. Gdy zapisany HTML leży w internecie, komunikatory i portale mogą po wysłaniu linku pokazać nazwę panelu, opis i obrazek, a wyszukiwarki opis. Działa też na stronie z kilku kart.

## 1.89.0 – 2026-12-29

### Dodano
- **Scalone komórki z Excela.** Zostają scalone po wczytaniu pliku `.xlsx`, wklejeniu na płótno (Ctrl+V) i wklejeniu do zaznaczonej komórki tabeli. Komórki scalone w poziomie mają tekst na środku.

### Zmieniono
- Dane wklejone do tabeli w miejsce scalonej komórki rozdzielają ją. Wcześniej ich część znikała pod scaleniem.

## 1.88.0 – 2026-12-29

### Dodano
- **Znak niezapisanych zmian.** Nad płótnem, po prawej stronie kart, widać nazwę pliku projektu. Kropka przy niej oznacza, że plik nie ma ostatnich zmian. Znika po zapisaniu (Ctrl+S lub kliknięcie nazwy) i po cofnięciu zmian do zapisanego stanu.

## 1.87.0 – 2026-12-29

### Dodano
- **Tabela prosto z Excela.** Skopiowane komórki wklejone na płótno (Ctrl+V) tworzą tabelę z szerokościami kolumn dobranymi do tekstu, a liczby stoją po prawej. Gdy w tabeli zaznaczona jest komórka, dane trafiają do niej i następnych. Tak samo działa upuszczenie na płótno pliku `.xlsx`, `.csv` lub `.tsv`.

### Zmieniono
- **Menu strony na telefonie** zwija się do jednego paska z nazwą bieżącej karty, gdy nie mieści się w jednym rzędzie. Wcześniej przy wielu kartach zasłaniało sporą część ekranu.

### Naprawiono
- Karta z szablonu „Cennik – trzy plany” ma w angielskiej wersji angielską nazwę.

## 1.86.1 – 2026-12-29

### Zmieniono
- **Zapisana strona szanuje wyłączone animacje w systemie.** U osób, które wyłączyły je w ustawieniach komputera lub telefonu, animowane linie i ramki stoją w miejscu i wyglądają tak jak w PNG i PDF. U pozostałych nic się nie zmienia. Zakładka „Animacja” podpowiada, gdy ustawienie dotyczy Twojego komputera.

## 1.86.0 – 2026-12-29

### Dodano
- **Wczytywanie plików Excel (.xlsx)** do tabeli i wykresu, bez zamiany na CSV. Daty, procenty, kwoty i zaokrąglenia wyglądają tak jak w arkuszu, a formuły wczytują się jako wyniki. Gdy plik ma kilka arkuszy, program pyta, który wczytać. Kilka plików naraz łączy się tak samo jak pliki CSV, także razem z nimi.

## 1.85.0 – 2026-12-29

### Dodano
- **Wszystkie karty jako obrazy w jednym pliku ZIP** („Zapisz → Obraz → Karty w pliku ZIP” i wyszukiwarka poleceń). Do wyboru PNG, JPEG lub WebP w ustawionej rozdzielczości. Pliki mają numer i nazwę karty, więc zachowują kolejność; puste karty są pomijane.

## 1.84.0 – 2026-12-29

### Dodano
- **Kopie zapasowe projektu.** Program sam zachowuje wcześniejsze wersje: co 10 minut pracy, przy starcie oraz przed zamknięciem lub zastąpieniem kart. Z ostatniej godziny zostają wszystkie, z doby jedna na godzinę, a starsze jedna na dzień, do 14 dni. „Wczytaj → Kopie zapasowe…” pokazuje listę z podglądem kart i pozwala przywrócić wersję albo dodać jej karty do otwartych. Kopie leżą tylko w tej przeglądarce i można je usunąć.

## 1.83.0 – 2026-12-29

### Dodano
- **Ctrl+S zapisuje do tego samego pliku.** O miejsce program pyta tylko za pierwszym razem. Nazwę bieżącego pliku widać w menu „Zapisz”, a nowy plik wybierasz przez „Zapisz jako…” (Ctrl+Shift+S). Działa w Chrome i Edge; w innych przeglądarkach plik jest pobierany, jak dotąd.
- **Ostatnie pliki** w menu „Wczytaj” i w wyszukiwarce poleceń, z możliwością wyczyszczenia listy.
- Jeśli plik zmienił się poza programem, przed zastąpieniem pojawia się pytanie.

### Zmieniono
- Ctrl+S działa także podczas wpisywania wartości w panelu właściwości.

## 1.82.0 – 2026-12-29

### Naprawiono
- **Dwa otwarte okna programu** nie nadpisują już sobie kart. Zapisuje tylko jedno okno, a drugie informuje o wstrzymanym autozapisie i ma przycisk „Pracuj tutaj”, który przejmuje aktualne karty. Zmiany z obu okien są łączone, a karta zmieniona w obu trafia do projektu w dwóch wersjach.

## 1.81.0 – 2026-12-29

### Dodano
- **Menu karty** (prawy przycisk): „Zamknij pozostałe”, „Zamknij karty po prawej” i „Zamknij wszystkie”. Te same polecenia są w wyszukiwarce (Ctrl+K), a zamknięte karty przywraca „Cofnij”.

## 1.80.0 – 2026-12-29

### Dodano
- **Przywracanie zamkniętych kart**: po zamknięciu pojawia się przycisk „Cofnij”, a później działa pozycja „Przywróć zamkniętą kartę” w menu karty (prawy przycisk) i w wyszukiwarce poleceń (Ctrl+K). Karta wraca na swoje miejsce razem z historią cofania. Program pamięta 10 ostatnich zamknięć do odświeżenia strony; dotyczy to też kart zastąpionych wczytanym projektem.

## 1.79.0 – 2026-12-29

### Dodano
- **Własne okno pytań** zamiast okienek przeglądarki: przy zamykaniu kart, wczytywaniu projektu z wieloma kartami, usuwaniu szablonów, komponentów, motywów i języków, zmianie nazw, powielaniu w siatce, linku w tekście i resetowaniu programu. Działa w nim klawiatura (Esc, Tab, strzałki, Enter).
- Przy zamykaniu karty można zamknąć **tylko tę** albo **wszystkie** otwarte.

### Zmieniono
- Wczytanie projektu z wieloma kartami ma trzy odpowiedzi: „Dodaj do otwartych”, „Zastąp obecne” i „Anuluj”. Wcześniej nie dało się zrezygnować.
- Błędny wpis przy powielaniu w siatce można poprawić od razu w oknie, a przy zmianie linku widać jego obecny adres.

### Naprawiono
- Dodanie projektu do otwartych kart nie zostawia już dodatkowej pustej karty.

## 1.78.1 – 2026-12-28

### Naprawiono
- Gdy przy starcie nie wczyta się któryś plik programu (np. zerwane połączenie), szablony i panele nie są już po cichu w połowie puste. Pojawia się komunikat z przyciskiem „Odśwież”, a do odświeżenia **autozapis jest wstrzymany**, żeby niepełny widok nie nadpisał projektu.
- Przy chwilowym błędzie serwera zainstalowany lub wcześniej otwarty program bierze plik z pamięci podręcznej.
- Faktura w wersji angielskiej liczyła wartości pozycji sto razy za duże, a „CV minimalistyczne” miało dwa nieprzetłumaczone nagłówki.

### Zmieniono
- Szablony A4 lepiej wypełniają stronę: siedem układów CV, grafik urlopów, faktura, lista kontrolna, plan tygodnia i protokół odbioru mają więcej treści i większy tekst. Kalkulator rabatu liczy też liczbę sztuk.

## 1.78.0 – 2026-12-27

### Dodano
- **Ostrzeżenie przed zapisem**, gdy pod zasłoną „Ukryj” została treść. Zasłona tylko ją przykrywa, więc w HTML, SVG i PDF tekst lub zdjęcie da się odczytać. Okno pozwala usunąć dane i od razu zapisać, zapisać mimo to albo zrezygnować. Przy kilku kartach podaje, na których są dane.

## 1.77.0 – 2026-12-27

### Zmieniono
- „Makieta telefonu” jest teraz częścią sekcji „Wymiary i tło”. Rozmiary są w trzech grupach: ekran komputera, arkusze do druku, telefon i tablet.
- Telefon i tablet mają po jednym rozmiarze: „Mobile” (393 × 852) i „Tablet” (820 × 1180), a obok jest lista ramek. Inny rozmiar wpisuje się w pola szerokości i wysokości.
- Zamiast „Obróć” są przyciski **„Pionowo”** i **„Poziomo”**. Działają dla każdego rozmiaru, a kolejny rozmiar z tej samej grupy zostaje w wybranym położeniu.
- Nowy arkusz **A2**. Zapisuje się w PDF w prawdziwym formacie papieru. Zniknął rozmiar „Letter”.

## 1.76.1 – 2026-12-27

### Usunięto
- Grupa „Ekran telefonu” z palety (pasek stanu, dolne menu, klawiatura i inne kafelki mobilne). Ramka telefonu, przewijany ekran, przejścia między kartami i szablony aplikacji zostają.

## 1.76.0 – 2026-12-26

### Zmieniono
- Nowa zakładka **„Treść”** w prawym panelu. Są w niej razem: treść elementu, działanie po kliknięciu, zachowanie przy przewijaniu, widoczność na stronie i walidacja pola. Dotąd przycisk miał przejście do karty we „Właściwościach”, a ikona, tekst czy obraz w „Akcjach”. W „Akcjach” zostały style, wspólne elementy i polecenia, np. „Duplikuj” i „Grupuj”.

## 1.75.0 – 2026-12-26

### Dodano
- **Plansza ze wszystkimi ekranami** („Zapisz → Obraz”) – wszystkie karty projektu obok siebie na jednym obrazie PNG, w SVG albo na jednej stronie PDF. Ekrany mają numery i nazwy, a strzałki pokazują, dokąd prowadzi kliknięcie. Można dodać tytuł, wybrać tło i liczbę ekranów w rzędzie, ukryć ramki telefonów albo pokazać całą treść przewijanych ekranów.

## 1.74.0 – 2026-12-26

### Dodano
- **Szablony aplikacji z kilku ekranów** – nowa kategoria „Aplikacje mobilne” w galerii: logowanie i profil (5 ekranów), sklep (4), czat (3) i finanse (3). Ekrany są w ramce telefonu i są już połączone przejściami, a dłuższe się przewijają. Wystarczy zmienić teksty i kolory; obrazki zastępują ikony, więc szablony działają bez internetu.
- Galeria pokazuje makiety jako ekrany w ramkach telefonów, obok siebie.

## 1.73.0 – 2026-12-26

### Dodano
- Makiety aplikacji mobilnych: sekcja „Makieta telefonu” w ustawieniach panelu ustawia ekran iPhone'a, telefonu z Androidem lub iPada i rysuje wokół niego ramkę. Ramkę widać w edytorze, w Podglądzie, na stronie HTML oraz na zapisanym obrazie i SVG (można ją tam wyłączyć). Na prawdziwym telefonie ramka znika, a ekran wypełnia całą szerokość. Nowa karta otwarta obok makiety dostaje ten sam ekran.
- Przewijany ekran: panel wyższy od ekranu przewija się w Podglądzie i na stronie, a wybrane elementy (np. górny pasek i dolne menu) stoją w miejscu – „Akcje → Przy przewijaniu”.
- Do innej karty prowadzi już nie tylko przycisk, ale też ikona, obraz, tekst, kontener lub kształt („Akcje → Przejście po kliknięciu”). Doszło „Wstecz”, które wraca do poprzednio oglądanej karty, i animacje: wsunięcie z boku, od dołu i przenikanie.
- Grupa „Ekran telefonu” na liście elementów: pasek stanu, górny pasek, dolne menu, lista, kafelek, przycisk „+”, wysuwany panel, powiadomienie, rozmowa, klawiatura i niewidoczne pole klikalne. Części dopasowują się do szerokości ekranu i same stają na swoim miejscu.

### Naprawiono
- Formularz PDF i inne pliki nie zapisują się już po cichu w folderze pobierania, gdy przeglądarka nie otworzy okna zapisu. Program pokazuje wtedy przycisk „Wybierz miejsce zapisu…”, a jeśli wybranego pliku nie da się nadpisać (np. jest otwarty w innym programie), mówi, gdzie plik trafił. Przy pierwszym zapisie PDF pytanie o miejsce pojawia się od razu po zgodzie na kroje pisma, a nie dopiero po utworzeniu pliku.

## 1.72.0 – 2026-12-25

### Dodano
- „Zapisz → PDF → Formularz do wypełniania”: pola tekstowe, daty, listy, pola zaznaczane, przełączniki i grupy opcji działają w czytniku PDF. Odbiorca wpisuje dane, zapisuje plik i odsyła go albo drukuje. Pola wyglądają tak jak na panelu, polskie litery działają, a przycisk „Wyczyść pola formularza” przywraca wartości początkowe. Element wspólny dla kilku kart jest jednym polem: wpisana wartość pojawia się na każdej stronie. Suwak, ocena, podpis, wybór pliku i pola obrócone są tylko narysowane, a wyniki formuł nie przeliczają się w PDF – program o tym informuje po zapisie. „Pobierz PDF” działa jak dotąd, bez pól do edycji.

## 1.71.1 – 2026-12-25

### Naprawiono
- „Pobierz PDF” pyta o miejsce zapisu, tak jak inne pliki, zamiast zapisywać od razu w folderze pobierania. Jeśli plik powstaje tak długo, że przeglądarka nie otworzy już okna zapisu (np. długi animowany GIF), program pokazuje przycisk „Wybierz miejsce zapisu…”.

## 1.71.0 – 2026-12-25

### Dodano
- „Zapisz → PDF → Pobierz PDF”: gotowy plik wektorowy bez okna drukowania, z jednej karty albo ze wszystkich. Tekst da się zaznaczyć i wyszukać, odnośniki są klikalne, a strona ma dokładnie rozmiar panelu. Do pliku trafiają tylko użyte litery krojów z komputera, dlatego przeglądarka raz pyta o zgodę na ich użycie. Rozmyte cienie i podobne efekty wchodzą jako małe obrazy w swoim miejscu. Działa w Chrome i Edge na komputerze; w innych przeglądarkach otwiera się okno drukowania.

### Zmieniono
- W zapisie SVG wektorami są teraz także listy, teksty zapisane wielkimi literami, zaokrąglone zdjęcia i dzisiejszy dzień w kalendarzu. Mieszanie z tłem działa, a suwaki i kolorowe paski przy zaokrąglonych rogach wyglądają jak na panelu.

### Naprawiono
- Lista ze znakami „✔” psuła zapis panelu do obrazu.
- W zapisie SVG plakietki o pełnym zaokrągleniu wychodziły jako elipsy, elementy z pochyleniem 3D traciły pochylenie, a teksty pisane od prawej do lewej były przesunięte.

## 1.70.0 – 2026-12-25

### Zmieniono
- Strona wczytana z PDF (podkład i „PDF do edycji”) jest teraz wektorowa, a nie zamieniana w obraz. Linie, kształty i litery zostają ostre w każdym powiększeniu, także po ponownym zapisie do PDF, a zdjęcia mają pierwotną rozdzielczość. Miękkie cienie i maski wchodzą jako małe obrazy tylko w swoim miejscu. Strona, której nie da się wiernie oddać, wczytuje się jak dawniej, a program o tym informuje.

## 1.69.0 – 2026-12-25

### Dodano
- „Zapisz → PDF → Kilka kart na arkuszu…”: 2, 4, 6, 8 lub 9 kart na jednej stronie A4 albo A3, z odstępem i ramką do wyboru. Układ „Broszura do złożenia” ustawia karty tak, żeby po wydruku dwustronnym i złożeniu na pół szły po kolei. Stopka i numery stron z ustawień PDF są pod każdą kartą.

## 1.68.0 – 2026-12-25

### Dodano
- „Zapisz → PDF → Plakat z kilku kartek…”: duży panel drukuje się na kilku kartkach A4 lub A3 do sklejenia. Wybierasz liczbę kartek w poziomie, szerokość w centymetrach albo prawdziwy rozmiar 1:1. Kartki mają zakładkę na klej, znaki cięcia i numery, a podział widać na podglądzie.

## 1.67.0 – 2026-12-25

### Dodano
- Narzędzie „Ukryj” ma przycisk „Usuń treść na stałe”. Dane pod zasłoną znikają z projektu, więc nie da się ich odczytać z zapisanego HTML, PDF, SVG ani JSON. Teksty i tabele leżące pod zasłoną zamieniają się w obraz bez zakrytego fragmentu, a elementy zakryte w całości są usuwane. Polecenie dla wszystkich zasłon na karcie jest też w wyszukiwarce (`Ctrl + K`).

## 1.66.0 – 2026-12-25

### Dodano
- Przy wczytywaniu PDF z wieloma stronami wybierasz, które strony mają wejść, np. `1, 3, 5-8` (najwyżej 20 naraz). Działa dla podkładu i dla „PDF do edycji”.
- PDF zabezpieczony hasłem można wczytać: program pyta o hasło i nigdzie go nie zapisuje.

## 1.65.0 – 2026-12-25

### Dodano
- „Wczytaj → PDF do edycji”: teksty z PDF stają się zwykłymi polami tekstowymi z zachowanym położeniem, rozmiarem, kolorem i pogrubieniem, a obrazy, linie i tła zostają zablokowanym podkładem. Zawinięte wiersze łączą się w akapity. Skan bez warstwy tekstu wczytuje się jak dotąd, jako podkład.

## 1.64.0 – 2026-12-24

### Dodano
- Pięć szablonów CV w formacie A4: proste do portali rekrutacyjnych (sam tekst w jednej kolumnie), eleganckie bordowe, dla programisty, na pierwszą pracę i menedżerskie z wynikami w liczbach.

## 1.63.0 – 2026-12-22

### Dodano
- Wyszukiwarka poleceń (`Ctrl + K`) obejmuje teraz także: wypełnianie i selektor kolorów, wyrównywanie i rozkładanie elementów, operacje na kształtach, kopiowanie wyglądu i zapisane style, przycinanie zdjęcia i usuwanie tła, wczytywanie CSV, nazwę i zamykanie karty, powiększenie, warstwy, gotowe rozmiary panelu, własne motywy, kontrolę dostępności i reset programu.

## 1.62.0 – 2026-12-22

### Dodano
- Wspólny element można przypiąć do dolnej lub prawej krawędzi albo rozciągnąć na szerokość panelu („Akcje” → „Kilka kart”). Stopka trzyma się dołu na kartach różnej wielkości i po zmianie rozmiaru panelu.

## 1.61.0 – 2026-12-22

### Dodano
- „Wczytaj CSV” w tabeli i wykresie przyjmuje kilka plików naraz i łączy je w całość, np. odpowiedzi z formularza od wielu osób. Kolumny są dopasowywane po nazwach.
- Wykres z pliku CSV może policzyć, ile razy padła każda odpowiedź w wybranej kolumnie.

## 1.60.1 – 2026-12-22

### Zmieniono
- Przewodnik „Jak zacząć” opisuje też kilka kart, wspólne elementy, „Otwórz stronę”, zapis odpowiedzi do pliku CSV i wyszukiwarkę poleceń (Ctrl+K).

## 1.60.0 – 2026-12-22

### Dodano
- „Otwórz stronę” obok listy kart (Ctrl+Shift+Enter) otwiera gotową stronę ze wszystkich kart w nowej karcie przeglądarki, bez zapisywania pliku. Kolejne kliknięcie odświeża tę samą kartę.

## 1.59.0 – 2026-12-22

### Dodano
- Własny szablon może zapisać wszystkie karty naraz, razem ze wspólnymi elementami, wspólnymi kolorami i przejściami między kartami. Projekt ze wszystkimi kartami (.json) można też zaimportować jako szablon.
- Galeria pokazuje, ile kart ma szablon.

### Naprawiono
- Własne i importowane szablony gubiły połączenia: strzałki, warunki widoczności, zakładki i przyciski „pokaż / ukryj” wskazywały złe elementy. Starsze szablony odzyskują połączenia przy wczytaniu, o ile elementy mają identyfikatory nadane przez program.

## 1.58.0 – 2026-12-22

### Dodano
- Wspólne elementy: nagłówek, logo lub stopkę można umieścić na wszystkich kartach i zmieniać raz („Akcje” → „Wspólny na wszystkich kartach”, także w menu pod prawym przyciskiem). Nowa karta dostaje je od razu. Element można ukryć albo usunąć tylko na jednej karcie.

## 1.57.0 – 2026-12-22

### Dodano
- Nowa akcja przycisku: „Zapisz odpowiedzi do pliku (CSV)”. Wypełniony formularz zapisuje się jako plik do Excela na komputerze osoby, która go wypełniła, bez serwera i poczty. Obejmuje też pola ze wszystkich kart, sprawdza wymagane pola i może po zapisie wyczyścić formularz.

## 1.56.0 – 2026-12-22

### Dodano
- Trzy szablony z nowymi funkcjami: „Protokół odbioru A4” (scalone komórki, pole pod warunkiem, podpisy), „Zamówienie w trzech krokach” (trzy karty z przejściami) i „Cennik z wyszukiwarką” (sortowanie, szukanie, zakładki).
- Szablon może składać się z kilku kart. Karty mają wtedy wspólne kolory projektu.

## 1.55.0 – 2026-12-22

### Dodano
- Karty: zmiana kolejności przeciąganiem, a także z menu po kliknięciu prawym przyciskiem (na dotyku: po przytrzymaniu) i z klawiatury (`Shift + ← / →` na karcie). Kolejność kart to kolejność w menu strony i w PDF.
- Karty: „Duplikuj kartę” i „Zmień nazwę” w tym samym menu oraz w wyszukiwarce poleceń.

### Zmieniono
- Listy rozwijane na pasku narzędzi mają jednakową szerokość i nie mają linii podziału.

## 1.54.0 – 2026-12-22

### Dodano
- Wyszukiwarka poleceń (`Ctrl + K` albo menu Ustawienia): wpisz np. „PDF”, „motyw” lub „tabela”, aby od razu uruchomić funkcję, wybrać narzędzie, wstawić element, zmienić motyw, otworzyć szablon albo przejść do ustawień panelu lub innej karty. Szuka po polsku i angielsku, także bez polskich znaków.

## 1.53.0 – 2026-12-22

### Dodano
- PDF ze wszystkich kart: wspólny tekst stopki i numer strony („Strona 2 z 5”) na dole każdej strony (panel → „Stopka w PDF”). Domyślnie wyłączone, numer w języku panelu.

## 1.52.0 – 2026-12-22

### Dodano
- „Zapisz” → HTML → „Wszystkie karty – strona z menu”: wszystkie otwarte karty w jednym pliku HTML, z menu u góry, działającym przyciskiem „Wstecz” i osobnym adresem każdej karty. Plik można wczytać z powrotem do programu razem ze wszystkimi kartami.
- Przycisk: akcja „Przejdź do karty” (następna, poprzednia albo wybrana), także w Podglądzie.
- Formularz na kilka kroków: przycisk wysyłający lub czyszczący może objąć pola ze wszystkich kart; przy błędzie otwiera się karta z tym polem.
- Panel → „Strona z kilku kart”: kartę można ukryć w menu.

## 1.51.0 – 2026-12-22

### Dodano
- Element „Podpis” (Pola formularza): podpis myszą, palcem lub rysikiem w Podglądzie i na wyeksportowanej stronie, z przyciskiem czyszczenia, kolorem i grubością linii. Może być wymagany i sterować widocznością innych elementów.
- Podpis jest wysyłany z formularzem jako obrazek PNG (w JSON jako data URL) i nie jest zapamiętywany w przeglądarce.

## 1.50.0 – 2026-12-22

### Dodano
- Zapamiętywanie wpisanych danych (panel → „Dane formularza”): po odświeżeniu wyeksportowanej strony pola nie są puste. Dane zostają tylko w przeglądarce osoby, która je wpisała, i znikają po wysłaniu formularza. Hasła i pliki nie są zapisywane. Domyślnie wyłączone.
- Przycisk: akcja „Wyczyść pola formularza” przywraca wartości początkowe (Podgląd i eksport HTML).

## 1.49.0 – 2026-12-22

### Dodano
- Element widoczny pod warunkiem („Akcje” → „Widoczny pod warunkiem”), np. pole „NIP” dopiero po zaznaczeniu „Chcę fakturę”. Warunek wybiera się z listy pól (zaznaczone, wybrana opcja, wypełnione, większe niż…) albo wpisuje jako formułę. Kontener i okno zabierają ze sobą to, co na nich leży.
- Pole ukryte warunkiem nie blokuje wysyłki formularza i nie jest wysyłane.
- Lista warstw: przełącznik „Ukryte na starcie” chowa w edytorze okna i pola, których na początku nie widać, żeby nie zasłaniały panelu.
- Formuły: `{pole$}` działa też dla grupy opcji i listy pól (nazwy zaznaczonych).

## 1.48.0 – 2026-12-22

### Dodano
- Przycisk może pokazywać i ukrywać element, grupę lub okno („Po kliknięciu”). Razem z oknem lub kontenerem pokazuje się wszystko, co na nim leży.
- Zakładki przełączają treść: elementy przypisuje się w „Akcje” → „Widoczny w zakładce”, a na płótnie widać zawartość aktywnej zakładki. Do zakładki może też prowadzić przycisk.
- Element może być „Ukryty na starcie”. Okno, które się w ten sposób otwiera, zamyka jego czerwona kropka lub krzyżyk oraz klawisz Esc.
- Działa to w Podglądzie i w eksporcie do HTML (strona, fragment, iframe). Obrazy, SVG i PDF pokazują stan początkowy.

### Naprawiono
- Eksport HTML: między polami i przyciskami można przechodzić klawiszem Tab.
- PDF: cień wewnętrzny elementu nie jest za ciemny w czytnikach opartych na PDF.js.

## 1.47.2 – 2026-12-22

### Naprawiono
- Paleta elementów: wraca „Wykres” w grupie „Dane i obliczenia”. Od wersji 1.41.0 nie było go na liście, choć wykresy z szablonów i zapisanych paneli działały.

## 1.47.1 – 2026-12-22

### Naprawiono
- PDF: napisy z gradientem są czytelne w każdym czytniku. W czytniku wbudowanym w Windows zamiast liter był kolorowy pasek.
- PDF: rozmyty cień pod elementem nie robi się czarny w czytnikach opartych na PDF.js.
- PDF ze wszystkich kart i dopasowany do A4 lub A3: linie zachowują grubość (ramka rysunku była o połowę cieńsza), a tekst łamie się tak samo jak na panelu.
- Napisy z gradientem: ogonki liter (y, g, p) nie są ucinane od dołu w edytorze, na stronie HTML i w obrazach.
- SVG: cień wąskich elementów z dużym rozmyciem nie jest ucinany.

## 1.47.0 – 2026-12-22

### Dodano
- Tabela: **sortowanie po kliknięciu nagłówka** w Podglądzie i na wyeksportowanej stronie (rosnąco, malejąco, kolejność początkowa). Rozpoznaje liczby, kwoty i daty; działa też z klawiatury.
- Tabela: **szukanie** – pole, które na bieżąco filtruje wiersze (nie zwraca uwagi na wielkość liter ani polskie znaki). Dodasz je przyciskiem „Dodaj pole szukania” we właściwościach tabeli.
- Tabela: ostatni wiersz można oznaczyć jako podsumowanie – zostaje wtedy na dole.

### Naprawiono
- Fragment HTML: wykres znowu przelicza się po zmianie pól i pokazuje dymek (błąd z wersji 1.46.0).

## 1.46.0 – 2026-12-22

### Dodano
- Wykres: **tytuł**, **jednostka** (np. „zł” lub „%”) i **własny zakres osi** („Oś od” i „Oś do”; puste pole = zakres dobrany do danych).
- Wykres: **dymek z wartością** po najechaniu myszą lub dotknięciu, z wszystkimi seriami naraz. Działa w Podglądzie i w wyeksportowanym HTML.

## 1.45.0 – 2026-12-22

### Dodano
- Tabela: **scalanie komórek**. Zaznacz zakres (Shift+klik) i kliknij „Scal” na pasku nad tabelą; „Rozdziel” cofa scalenie. Zostaje pierwszy niepusty tekst. Działa też w eksporcie HTML, SVG, PDF i obrazach oraz przy imporcie HTML.
- Tabela i wykres: **„Wczytaj CSV”**. Program sam rozpoznaje separator (średnik, przecinek, tabulator, kreska) i kodowanie polskich znaków. W wykresie pierwsza kolumna to etykiety, a kolumny z liczbami to serie. Limity: tabela 200 wierszy i 30 kolumn, wykres 40 pozycji i 8 serii.

### Naprawiono
- Tabela: dwuklik na komórce znowu otwiera edycję tekstu.
- Pasek nad tabelą układa się w dwóch rzędach, więc przyciski nie wychodzą poza ekran, i ma angielskie tłumaczenie.

## 1.44.2 – 2026-12-22

### Naprawiono
- PDF: między ciemnymi komórkami tabeli nie widać już cienkich jasnych kresek. To samo dotyczy obrazów (PNG, JPEG i innych) z bardzo dużego panelu lub z obróconą tabelą.

## 1.44.1 – 2026-12-22

### Naprawiono
- Eksport SVG: między ciemnymi komórkami tabeli (np. w nagłówku) nie widać już cienkich jasnych kresek.

## 1.44.0 – 2026-12-22

### Zmieniono
- **Eksport SVG: gradient w komórce tabeli jest wektorowy** – w pojedynczej komórce, nagłówku i tle całej tabeli, także razem z gradientem na liniach. Tak samo zapisuje się gradient w tle przycisków i kontenerów.

### Naprawiono
- Eksport SVG: gradient w tle panelu był zapisywany jako nieprawidłowy kolor.

## 1.43.0 – 2026-12-22

### Zmieniono
- **Wspólna lista kolorów zmienia się razem z motywem**, gdy zaznaczone jest „Zmieniaj wszystkie otwarte karty”. Elementy zostają z nią powiązane, a „Bez motywu” i Ctrl+Z przywracają listę we wszystkich kartach. Motyw zmieniany w jednej karcie nadal nie rusza wspólnej listy, żeby nie przemalować pozostałych.
- Pasek narzędzi nie ma już linii podziału między „Zdjęcie” a „Wybierz”.

## 1.42.0 – 2026-12-22

### Dodano
- **Eksport i import własnych motywów** do pliku JSON: jako kopia albo na inny komputer. Panel z własnym motywem rozpoznaje go po wczytaniu pliku.
- **Podgląd na żywo własnego motywu:** podczas wybierania kolorów panel od razu je pokazuje. Projekt zmienia się dopiero po „Zapisz i zastosuj”.

## 1.41.0 – 2026-12-22

### Dodano
- **Kilka serii na wykresie:** wartości oddzielone średnikiem, np. „Sty: 120; 80” (do 8 serii). Serie mają nazwy, legendę i własne kolory. Działa w wykresach słupkowych i liniowym.
- **Nowe rodzaje wykresów:** słupkowy poziomy, skumulowany i skumulowany poziomy.

### Zmieniono
- **Wartości ujemne** na wykresach słupkowych i liniowym są rysowane pod osią zera (wcześniej jak 0).
- Oś wykresu robi miejsce na długie liczby i nie zostawia tyle pustego miejsca nad słupkami.
- Wykres w szablonie „Dashboard finansowy” porównuje przychód i koszty.

## 1.40.0 – 2026-12-22

### Dodano
- **Gradient na wewnętrznych liniach tabeli:** gdy obramowanie tabeli ma gradient, linie między komórkami też go mają i razem z ramką tworzą jedno ciągłe przejście. Działa w programie, w HTML, PNG, PDF i jako wektor w SVG. Wcześniej linie brały tylko pierwszy kolor gradientu.

## 1.39.0 – 2026-12-22

### Dodano
- **Podgląd motywu:** po najechaniu myszą na motyw (albo przejściu klawiszem Tab) panel od razu pokazuje się w jego kolorach. Projekt zmienia się dopiero po kliknięciu. Tak samo działa „Bez motywu”.

## 1.38.0 – 2026-12-22

### Dodano
- **Motyw dla wszystkich kart:** po zaznaczeniu „Zmieniaj wszystkie otwarte karty” motyw, „Bez motywu” i „Zmieniaj też rysunki” działają we wszystkich otwartych kartach. Jedno Ctrl+Z cofa zmianę we wszystkich kartach, w których nic się potem nie zmieniło.

## 1.37.0 – 2026-12-22

### Dodano
- **Wykresy w barwach motywu:** paleta „Odcienie motywu” dobiera kolory słupków i kawałków do koloru akcentu. Pierwszy motyw zastosowany do panelu włącza ją sam w wykresach z paletą wielokolorową.
- **Własne kolory pozycji wykresu:** każdy słupek lub kawałek (pierwsze 12) może mieć swój kolor, także powiązany z kolorem projektu.
- **„Bez motywu”:** przywraca kolory sprzed pierwszego motywu, także po kilku zmianach i po ponownym otwarciu projektu. Kolory zmienione potem ręcznie zostają. Aktywny motyw jest zaznaczony na liście.
- **Własne motywy:** ustawiasz nazwę i pięć kolorów, a motyw trafia na listę obok gotowych. Można go potem zmienić lub usunąć. Program ostrzega, gdy tekst byłby słabo widoczny.

### Poprawiono
- Skrót „tys.” w szablonach jest tłumaczony w angielskiej wersji programu.

## 1.36.0 – 2026-12-22

### Dodano
- **12 nowych motywów kolorystycznych** (razem 20). Jasne: Róż, Turkus, Indygo, Limonka, Miód, Kawa, Wino, Stal. Ciemne: Granat, Szmaragd, Żar, Neon.

### Zmieniono
- Motyw przemalowuje też gradienty i kolory pojedynczych komórek tabel. Gradient z dwóch odcieni nie robi się przy tym płaski.
- Motywy Ocean, Las i Zachód słońca mają nieco ciemniejszy akcent, żeby biały tekst na przyciskach był czytelny.

### Naprawiono
- Szare napisy (np. etykiety pól) po zastosowaniu motywu nie dostają już koloru obrysu, przez który były nieczytelne.
- Kody QR i kreskowe zachowują przy zmianie motywu ciemny kod na jasnym tle, więc nadal da się je zeskanować.

## 1.35.0 – 2026-12-22

### Dodano
- **Dopasowanie wysokości tabeli:** gdy dolne wiersze się nie mieszczą, panel właściwości tabeli pokazuje ostrzeżenie i przycisk „Dopasuj wysokość”. Za niskie tabele wykrywa i naprawia też „Sprawdź dostępność”.
- **Szablony z kolorami projektu:** każdy z 38 szablonów ma gotową listę nazwanych kolorów (np. Główny, Akcent, Etykiety, Ramki) powiązanych z elementami. Zmiana jednego koloru przemalowuje cały szablon.
- Okno koloru informuje, że w danym miejscu działa tylko jeden kolor, bez gradientu (np. cień, kolory projektu).

### Zmieniono
- **Odświeżone szablony:** gradienty w nagłówkach, przyciskach, ramkach i tytułach, kody QR w CV, fakturze, ofercie i liście kontrolnej, ikony przy danych kontaktowych, wyróżnione wiersze i kolumny w tabelach oraz czytelniejsze kolory tekstu.
- Zdjęcia własnych szablonów i komponentów leżą w osobnej, większej pamięci przeglądarki (IndexedDB), a nie w `localStorage`. Dotychczasowe szablony i komponenty przenoszą się same przy starcie; pliki .json nadal zawierają zdjęcia. Starsza wersja programu pokaże przeniesione szablony i komponenty bez zdjęć.
- Groty linii, strzałek i splajnów mają ten sam gradient co linia.

### Naprawiono
- Karty KPI w eksporcie, podglądzie szablonu i na wydruku stoją tam, gdzie w edytorze. Wcześniej kolejne karty zsuwały się w dół i chowały pod wykresami.
- „Sprawdź dostępność” liczy kontrast na tle, na którym naprawdę leży tekst (kolorowy pasek, gradient), a nie zawsze na tle panelu. Automatyczna naprawa nie przyciemnia już białych tytułów na kolorowych nagłówkach.
- Miniatury szablonów mają jasne pola formularzy także przy ciemnym motywie.
- Szablony „Oferta handlowa”, „Faktura / wycena” i „Grafik urlopów”: ostatnie wiersze tabel nie są już ucięte.

## 1.34.1 – 2026-12-22

### Zmieniono
- „Znajdź i zamień” jest teraz w rozwijanej liście przy narzędziu Tekst zamiast osobnej lupy na górnym pasku. Skrót `Ctrl + F` i menu pod prawym przyciskiem działają jak dotąd.
- „Zaznacz” i „Lasso” to teraz jeden przycisk z rozwijaną listą; ikona pokazuje ostatnio użyte narzędzie. Skróty `M` i `S` bez zmian.

### Naprawiono
- Eksport SVG: treść, która nie mieści się w elemencie (wiersze za niskiej tabeli, zakładki, długi tekst w polu), jest ucięta tak jak na ekranie i nie wystaje poza ramkę.

## 1.34.0 – 2026-12-22

### Dodano
- **Gradient na pasku narzędzi:** nowe linie, strzałki, kształty i bazgroły od razu mają gradient obrysu, a tekst, dymek i krok – gradient liter lub wypełnienia. Wiaderko wypełnia wybranym gradientem.
- **Gradient w animacji** (kolor impulsu / przepływu) dla odcinków, kresek, kropek, strzałek i całych obrysów. Tryb „Zmiana koloru” dalej używa dwóch zwykłych kolorów.
- **Gradient ramki** pól, przycisków, kontenerów, obrazków i tabel, także z zaokrąglonymi rogami oraz ramką przerywaną i kropkowaną.
- **Gradient poświaty zewnętrznej** dla elementów i rysunków.

### Naprawiono
- Eksport SVG: poświata i cienie rysunków mają takie samo rozmycie jak na ekranie (były o połowę węższe).
- Eksport SVG: obrazek z prostymi rogami nie gubi ramki.

## 1.33.0 – 2026-12-22

### Dodano
- **Gradient obrysu dla dymków, numerów kroków i wymiarów** (liniowych, kąta i promienia). W wymiarach gradient obejmuje linie, groty i napis.
- **Wypełnienie i kolor tekstu** mają te same tryby co obrys: linearny, radialny ze środkiem i promieniem, lustrzany i powtarzany, do 5 kolorów.
- **Obrys** ma teraz położenie każdego koloru w procentach, tak jak wypełnienie.

### Zmieniono
- Wypełnienie i obrys korzystają z jednego okna gradientu i jednego kodu. Kąt liczy się wszędzie tak samo (90° = w prawo), a gotowe gradienty są wspólne.
- Próbka koloru w panelu Właściwości pokazuje gradient także przy wypełnieniu i tekście.
- Eksport SVG zapisuje natywnie także tekst z gradientem radialnym, lustrzanym i powtarzanym.

## 1.32.0 – 2026-12-22

### Zmieniono
- **Gradient obrysu** ustawia się teraz tak samo jak gradient wypełnienia: w oknie koloru „Obrys” (lub „Kolor linii”), w zakładce **Gradient**. Osobny przełącznik „Gradient obrysu” zniknął. Zostały wszystkie rodzaje, do 5 kolorów, gotowe zestawy i kąt, a kolory można wiązać z kolorami projektu.
- Gradient obrysu jest też dostępny pod kolorem na pasku nad rysunkiem. Wybór jednego koloru wyłącza gradient, a próbka koloru pokazuje włączony gradient.

### Naprawiono
- Okno wyboru koloru w wersji angielskiej miało część napisów po polsku.

## 1.31.0 – 2026-12-22

### Dodano
- **Wspólna lista kolorów projektu dla wszystkich kart**: po włączeniu przełącznika pod listą zmiana, dodanie, nazwanie lub usunięcie koloru działa we wszystkich otwartych kartach, a cofnięcie zmiany cofa ją wszędzie. Nowe karty przejmują tę listę.
- Włączenie łączy listy kart bez zmiany wyglądu elementów. Wyłączenie zostawia każdej karcie jej własną kopię.
- Karta wczytana z pliku lub szablonu nie dołącza sama do wspólnej listy, a motyw kolorystyczny, który dotyczy jednej karty, wspólnej listy nie zmienia.

## 1.30.0 – 2026-12-22

### Dodano
- **Kolory projektu w gradientach**: w zakładce „Gradient” każdy punkt ma przycisk łańcucha, którym powiążesz go z kolorem z listy. Powiązanie zostaje przy punkcie także po dodaniu lub usunięciu sąsiednich.
- **Kolory projektu w komórkach tabel**: kolor tekstu i tła zaznaczonych komórek można powiązać w oknie wyboru koloru. Powiązanie przesuwa się razem z komórką, a powiązane pole na pasku ma obwódkę.
- „Z kolorów panelu” i „Powiąż takie same” obejmują też gradienty i komórki, a okno wyboru koloru ma przycisk odłączania.

### Zmieniono
- Kolory w ustawieniach tabeli są ułożone jeden pod drugim, więc ich nazwy nie są już ucięte.

## 1.29.0 – 2026-12-22

### Dodano
- **Kolory projektu (powiązane)**: zmiana koloru na liście zmienia go wszędzie, gdzie jest użyty – w tle, tekście, ramkach, liniach, cieniach i tle panelu. Listę znajdziesz w ustawieniach panelu, a kolor powiążesz w oknie wyboru koloru.
- W gotowym projekcie „Z kolorów panelu” tworzy listę z najczęściej użytych kolorów i od razu je wiąże, a „Powiąż takie same” dołącza pozostałe miejsca z identycznym kolorem.
- Ręczna zmiana koloru elementu odłącza go od listy. Element skopiowany do innej karty zabiera swój kolor projektu ze sobą.
- Powiązania są zapisywane w pliku projektu. Starsze projekty otwierają się bez zmian, a starsze wersje programu pokazują te same kolory.

### Naprawiono
- Okno wyboru koloru nie wystaje już poza ekran przy pierwszym otwarciu.

## 1.28.0 – 2026-12-22

### Dodano
- **Znajdź i zamień tekst** (`Ctrl + F`, przycisk lupy na górnym pasku, menu pod prawym przyciskiem na pustym płótnie): w bieżącej karcie albo we wszystkich otwartych, z opcjami „Wielkość liter” i „Całe słowa”. Lista pokazuje każde miejsce, a kliknięcie zaznacza element na płótnie.
- Obejmuje teksty, podpowiedzi pól, komórki tabel, nazwy na wykresach, treść kodów QR i kreskowych, adresy, komunikaty formularza i nazwę panelu. Formatowanie hipertekstu zostaje. Elementy zablokowane, formuły, identyfikatory i własny kod HTML nie są zmieniane.

## 1.27.0 – 2026-12-22

### Zmieniono
- **Zdjęcia w większej pamięci przeglądarki**: zdjęcia, zrzuty ekranu i strony PDF z otwartych kart są zapisywane w IndexedDB (zwykle setki MB) zamiast we wspólnym limicie ok. 5 MB. Dotychczasowe projekty przenoszą się same przy pierwszym uruchomieniu, a zdjęcie znika ze starego miejsca dopiero po potwierdzeniu zapisu w nowym. Gdy przeglądarka nie udostępnia IndexedDB, program działa jak dotąd.
- Menu ustawień pokazuje osobno miejsce zajęte przez zdjęcia, a „Zresetuj program” usuwa także je.
- Pliki projektów (.json, .html) bez zmian – nadal zawierają wszystkie zdjęcia.

## 1.26.0 – 2026-12-22

### Dodano
- **Kod QR** (Dane i obliczenia): adres www lub tekst, telefon, sieć Wi-Fi albo wizytówka, cztery poziomy odporności na uszkodzenia, własny kolor.
- **Kod kreskowy**: EAN-13 (cyfra kontrolna dolicza się sama, a błędna jest zgłaszana) i Code 128 (litery i cyfry), z treścią pod kodem lub bez niej.
- Oba kody powstają bez internetu, są wektorowe w eksporcie HTML, SVG i PDF, a program ostrzega, gdy skaner może ich nie odczytać (mały kontrast, zbyt gęsty kod, za wąskie kreski).

## 1.25.1 – 2026-12-22

### Dodano
- **Zajęte miejsce w przeglądarce**: menu ustawień (zębatka) pokazuje, ile pamięci zajmują karty ze zdjęciami, szablony, komponenty i ikony. Gdy miejsce się kończy, na dolnym pasku pojawia się żółte ostrzeżenie.

### Naprawiono
- **Ciche gubienie zmian przy braku miejsca**: komunikat pojawiał się tylko raz, a kolejne zmiany nie zapisywały się bez żadnego sygnału. Teraz na dolnym pasku widać stałe czerwone ostrzeżenie (kliknięcie zapisuje wszystkie karty do pliku), zamknięcie strony pyta o potwierdzenie, a po zwolnieniu miejsca zapis wraca sam.
- **Zmiana tuż przed zamknięciem karty** jest zapisywana od razu, a nie z opóźnieniem 0,4 s.

## 1.25.0 – 2026-12-22

### Dodano
- **Kategorie ikon i „Ostatnio używane”**: bibliotekę ikon można zawęzić do jednej z 11 kategorii, a sześć ostatnio wybranych ikon jest zawsze na górze. Wyszukiwarka przeszukuje wszystkie kategorie.
- **Moje ikony**: własne ikony z plików SVG (np. logo firmy) zapisane na stałe w przeglądarce. Ikona w jednym kolorze przyjmuje kolor tekstu, wielokolorowa zachowuje swoje kolory. Rysunek jest zapisywany w projekcie, więc działa też na innym komputerze.
- **Kolor wypełnienia ikony**: ikony z biblioteki mogą mieć osobny kolor wypełnienia (także w eksporcie HTML i SVG).

### Zmieniono
- Po wybraniu ikony lista zostaje w tym samym miejscu, zamiast wracać na początek.

## 1.24.0 – 2026-12-22

### Dodano
- **Większa biblioteka ikon**: 223 ikony zamiast 103 (narzędzia i budowa, dom, przyroda, transport, biuro i finanse, urządzenia, jedzenie, zdrowie, strzałki i inne). Wyszukiwarka rozumie nazwy polskie i angielskie, a lista ikon jest wyższa.

### Zmieniono
- **Pasek narzędzi bez przycisku „Ikona”**: element jest w lewym panelu (Tekst i media), a skrót E nadal działa.

## 1.23.1 – 2026-12-20

### Zmieniono
- **Zanikanie przy krawędzi paska**: górny pasek i pasek narzędzi, gdy są za wąskie, zanikają przy krawędzi, za którą są kolejne przyciski (po prawej, a po przewinięciu także po lewej).
- **Teksty po zmianie menu**: okno powitalne i README wskazują menu ustawień (zębatka) zamiast nieistniejącego przycisku „?”, przycisku PL / EN i przycisku „Zresetuj program” w oknie powitalnym; README opisuje też obsługę dotyku.

## 1.23.0 – 2026-12-20

### Zmieniono
- **Menu ustawień (zębatka)**: motyw, język, napisy pod ikonami narzędzi, przewodnik i „Zresetuj program” (przeniesiony z okna powitalnego) są w jednym menu pod ikoną zębatki zamiast czterech przycisków w górnym pasku (strzałki, Enter i Esc działają).

## 1.22.2 – 2026-12-20

### Zmieniono
- **Górny pasek bez suwaka**: podobnie jak pasek narzędzi, górny pasek (motyw, język, siatka, zoom…) nie pokazuje już poziomego suwaka przy zwężonym oknie; przewija się kółkiem myszy lub palcem.

## 1.22.1 – 2026-12-20

### Zmieniono
- **Pasek narzędzi bez suwaków**: przy zwężonym oknie i na telefonie pasek nie pokazuje już bocznego (pionowego) ani poziomego suwaka. Przewija się w poziomie kółkiem myszy lub przeciągnięciem palcem.

## 1.22.0 – 2026-12-20

### Dodano
- **Etykieta „Zaznaczanie wielu ✕”**: gdy tryb jest włączony, u dołu ekranu widać pływającą etykietę, która przypomina o trybie i wyłącza go jednym kliknięciem (przydatne też na komputerze).
- **Podgląd napraw w kontroli dostępności**: przy każdej uwadze z przyciskiem „Napraw” widać, co się zmieni (ciemny lub jasny tekst z nowym kontrastem, albo rozmiar 12 px), zanim cokolwiek klikniesz.

## 1.21.1 – 2026-12-20

### Dodano
- **Dotyk: zaznaczanie ramką jednym palcem** w trybie „Zaznaczanie wielu” (przeciągnięcie po pustym miejscu panelu zaznacza elementy; widok przewijasz wtedy dwoma palcami lub poza panelem).

## 1.21.0 – 2026-12-20

### Dodano
- **Dotyk: długie przytrzymanie otwiera menu kontekstowe** (także na iPhonie, który nie wysyła zdarzenia prawego przycisku). Ruch palca lub drugi palec przerywa odliczanie.
- **Zaznaczanie wielu elementów bez klawiatury**: pozycja „Zaznaczanie wielu” w menu kontekstowym włącza tryb, w którym dotknięcie kolejnego elementu dodaje go do zaznaczenia (obszar roboczy dostaje niebieską ramkę).

### Zmieniono
- **Dotyk: większe pole trafienia uchwytów** rozmiaru i obrotu na ekranach dotykowych (wygląd uchwytów bez zmian).

## 1.20.0 – 2026-12-20

### Dodano
- **Tryb kompaktowy paska narzędzi**: przycisk „Aa” w górnym pasku (po „?”) chowa napisy pod ikonami (pasek jest niższy, podpowiedzi zostają), a ponowne kliknięcie je przywraca. Wybór jest zapamiętywany.

## 1.19.1 – 2026-12-20

### Zmieniono
- **Telefon / tablet: zoom płótna dwoma palcami**: szczypnięcie na obszarze roboczym skaluje płótno (środek gestu zostaje w miejscu, można też przesuwać widok), zamiast powiększać cały ekran programu. Drugi palec przerywa trwające przeciąganie jednym palcem.

## 1.19.0 – 2026-12-20

### Dodano
- **Suwak zakresu z jednym torem i dwoma uchwytami**: element „Zakres” to teraz jeden tor z paskiem między uchwytami (wcześniej dwa osobne suwaki). Działa w eksporcie HTML i w wektorowym SVG.
- **Operacje na kształtach „na żywo” z pełnym śledzeniem**: przesunięcie, zmiana rozmiaru i obrót wyniku przechodzą na oba kształty źródłowe, więc zmiana operacji lub rozdzielenie zachowuje ruch.
- **Wektorowy SVG: korekcja kolorów**: jasność, kontrast, nasycenie, barwa, skala szarości, sepia i negatyw zapisują się natywnym `feColorMatrix`. Element „Rozmycie tła” rysuje się jako samo półprzezroczyste tło (rozmycie tła nie ma odpowiednika w SVG, aplikacja informuje o tym przy zapisie).
- **Podpowiedzi opisów w kontroli dostępności**: pole opisu jest wstępnie wypełnione z identyfikatora, notatki, adresu lub akcji elementu.

### Zmieniono
- **Test importu PDF** kończy się czytelnym komunikatem po 60 s zamiast wisieć, gdy okno przeglądarki nie maluje klatek.

## 1.18.0 – 2026-12-20

### Dodano
- **Opisy w kontroli dostępności**: przy obrazie bez opisu, polu bez nazwy i pustym przycisku pojawia się pole, w którym wpisujesz opis i zatwierdzasz Enterem (trafia do „Opisu dla czytników ekranu”).
- **Wektorowy SVG: rozmycie i cień filtrem**: elementy z rozmyciem (`blur`) lub cieniem rzucanym (`drop-shadow`) są zapisywane natywnym `<filter>`, więc Inkscape i Illustrator je widzą; wcześniej szły do foreignObject.

### Zmieniono
- **Przyciąganie punktów linii łamanej i splajnu działa także na obróconych elementach.**
- **Zapis plików**: usunięto resztki starego kodu natywnego okna zapisu; zapis idzie przez okno „Zapisz jako” przeglądarki lub zwykłe pobranie.

## 1.17.0 – 2026-12-20

### Dodano
- **Panele boczne zwijają się same na wąskich oknach**: lewy poniżej 1000 px, prawy poniżej 760 px szerokości okna; po poszerzeniu wracają. Ręczne zwinięcie lub rozwinięcie ma pierwszeństwo i zostaje zapamiętane, a automat niczego nie zapisuje.
- **Skróty do paneli**: Alt+1 – lewy panel, Alt+2 – prawy, Alt+0 – oba naraz (tryb skupienia). Są na liście skrótów.
- **Przycisk „Napraw” w kontroli dostępności**: poprawia kontrast (czarny lub biały tekst zależnie od tła) i zbyt mały tekst, pojedynczo albo przyciskiem „Napraw automatycznie”. Opisów obrazów i nazw pól nie da się wymyślić, więc te uwagi zostają do ręcznej poprawy.
- **Przyciąganie linii łamanej i splajnu**: nowe punkty oraz przeciągane punkty przyciągają się do narożników, środków i końców innych elementów (Alt = bez przyciągania, Shift = kąt co 45°).
- **Operacje na kształtach „na żywo”**: wynik Połącz / Odejmij / Wspólna pamięta oba kształty źródłowe. Można zmienić operację jednym kliknięciem albo rozdzielić wynik z powrotem na oryginały.

### Naprawiono
- **Eksport SVG w Inkscape i Illustratorze**: linie, kształty i inne adnotacje były zapisywane jako zagnieżdżone `<svg>`, więc ramka zaznaczenia leżała z dala od narysowanego obiektu. Teraz każda taka figura to zwykła grupa z przesunięciem i skalą, a ramka obejmuje dokładnie kształt. Kolor „bieżący” (ikony, symbole) jest zapisywany wprost.
- **Ikony w eksporcie HTML, PNG i SVG**: odstęp wewnątrz ikony był liczony w procentach szerokości całego panelu, przez co mała ikona rosła do ok. 77 px i jej obrazek znikał (rozmiar 0). Odstęp jest teraz w pikselach, proporcjonalny do szerokości ikony, jak na płótnie.

## 1.16.0 – 2026-12-20

### Dodano
- **Import SVG wczytuje teksty**: każdy `<text>` staje się elementem „Tekst” z zachowaną pozycją, rozmiarem, grubością, kolorem i wyrównaniem (także po transformacjach); wieloliniowy tekst z `<tspan>` trafia do jednego elementu. Obrazy i skrypty nadal są pomijane.

### Zmieniono
- **Wektorowy SVG**: gradient koloru tekstu jest teraz natywnym wypełnieniem gradientowym `<text>` (wcześniej zostawał w foreignObject), a pola daty i godziny mają ikony kalendarza i zegara; oko w polu hasła zachowuje przezroczystość.

### Naprawiono
- Błąd wczytania pliku projektu (przeciągnięcie pliku i przycisk Wczytaj) pokazuje komunikat zamiast okna alert; komunikaty te są tłumaczone.

## 1.15.0 – 2026-12-20

### Dodano
- **Gradient koloru tekstu**: w polu „Kolor tekstu” (nagłówek, tekst, przycisk, link, plakietka) jest teraz zakładka „Gradient” – liniowy lub radialny, z gotowymi zestawami, tak jak w tle kształtów. Litery są malowane gradientem; eksport wektorowy SVG zapisuje taki element w foreignObject, a PNG i HTML pokazują gradient bez zmian.

## 1.14.0 – 2026-12-20

### Dodano
- **Eksport stylów do pliku**: w zakładce Akcje, w sekcji Style, przyciski „Eksportuj style” i „Importuj style” zapisują i wczytują wszystkie własne style jako plik JSON, więc można je przenieść na inny komputer lub do innej przeglądarki. Style o tej samej nazwie są nadpisywane, a obce klucze i błędne pliki odrzucane.

### Zmieniono
- **Wektorowy SVG obejmuje teraz pola formularzy, tabele i cienie**: pola tekstowe, hasło, data i godzina, lista, pole wielolinijkowe, wybór koloru, pole wyboru, przełącznik, opcja, suwak, tabela oraz elementy z obramowaniem różnym na bokach (komunikat, zakładki, okno) i z cieniem zewnętrznym są zapisywane jako natywne `<rect>`, `<text>`, `<circle>`, `<line>` i `<path>`, a cień jako rozmyty prostokąt z filtrem. W foreignObject zostają już tylko elementy z filtrem, rozmyciem tła, cieniem wewnętrznym i cieniem pod przezroczystym tłem.

## 1.13.0 – 2026-12-20

### Zmieniono
- **Okno powitalne** jest nieco szersze (680 px), dzięki czemu wszystkie przyciski, także „Zresetuj program”, stoją w jednej linii; kroki zostają jeden pod drugim. Na wąskich ekranach przyciski się zawijają.

### Dodano
- **Tryby punktów splajnu**: po kliknięciu punktu na krzywej w zakładce Właściwości wybierasz jego tryb – **Gładki** (lustrzane styczne, jak dotąd), **Niezależny** (każdy z dwóch uchwytów stycznej porusza się osobno, więc krzywa może zmienić kierunek w punkcie) albo **Ostry** (narożnik bez wygięcia). Tryby przeżywają dodawanie i usuwanie punktów oraz zmianę rozmiaru; „Przywróć automatyczną krzywiznę” czyści też tryby.
- **Zmiana szerokości paneli bocznych**: przeciągnij krawędź prawego (280–720 px) lub lewego panelu (200–720 px); żaden nie zajmie więcej niż 60% okna. Z klawiatury: strzałki ±10 px (Shift ±40), Home / End = minimum / maksimum, Enter lub dwuklik = domyślna.
- **Zwijanie paneli bocznych**: mała pastylka na krawędzi każdego panelu zwija go i rozwija, dając płótnu całą szerokość okna. Szerokość i stan zwinięcia są zapamiętywane.

## 1.12.0 – 2026-12-20

### Dodano
- **Wektorowy eksport SVG**: kształty, linie, strzałki, teksty, ramki, przyciski, wykresy, KPI i obrazy trafiają do pliku jako natywne `<rect>`, `<text>`, `<image>` i `<svg>` (czytają je Inkscape, Illustrator i Figma). Układ i łamanie wierszy są mierzone w prawdziwym DOM-ie. Elementy bez wiernego odpowiednika (pola formularzy, tabele, cienie i filtry) zostają w `foreignObject`, więc nic się nie gubi; komunikat podaje, ile elementów jest wektorowych.

### Zmieniono
- **Gradient obrysu** przeniesiony z zakładki Efekty do Właściwości (sekcja Wygląd), obok koloru i grubości obrysu.

### Naprawiono
- Esc zamykający okno historii nie odznacza już przy okazji elementu na płótnie.
- Enter w polu nazwy nowego stylu zapisuje styl (dotąd trzeba było klikać „Zapisz styl”).
- Brakujące tłumaczenie podpowiedzi przycisku „Połącz strzałką”.

## 1.11.0 – 2026-12-20

### Dodano
- **Uchwyty kształtów**: żółte uchwyty zmieniają liczbę i głębokość ramion gwiazdy oraz zaokrąglenie narożników prostokąta, trójkąta, rombu i dymka (z uwzględnieniem obrotu); pola „Ramiona” i „Głębokość” także w panelu właściwości.
- **Styczne splajnu**: kliknięcie punktu splajnu pokazuje fioletowe uchwyty stycznych (wejściową i wyjściową); dwuklik na uchwycie przywraca gładką styczną, przycisk „Wyzeruj styczne” – wszystkie.
- **Operacje na kształtach**: dla dwóch zaznaczonych figur – Suma, Różnica i Część wspólna. Wynik to edytowalny „Własny kształt”.
- **Historia zmian**: przycisk obok „Ponów” otwiera listę kroków (Dodano / Usunięto / Zmieniono …) i pozwala wrócić do dowolnego z nich.
- **Style**: „Kopiuj styl” / „Wklej styl” (pędzel formatowania) oraz własne, nazwane style zapisywane w przeglądarce.
- **Przycinanie obrazu do kształtu** (elipsa, gwiazda, serce, romb itd.).
- **Warstwy**: wyszukiwarka elementów oraz nagłówki grup z ukrywaniem, blokowaniem i zaznaczaniem całej grupy.
- **Wyrównanie** względem zaznaczenia, pierwszego (kluczowego) elementu lub panelu oraz **rozmieszczenie po okręgu**.
- **Sprawdzanie dostępności** (panel „Dostępność”): kontrast tekstu, obrazy bez opisu, pola bez nazwy i puste przyciski; kliknięcie wyniku zaznacza element. Nowe pole „Opis dla czytników ekranu” trafia do eksportu jako `aria-label` (dla obrazu – jako `alt`).
- **Wczytaj → SVG jako kształty**: każda figura pliku SVG staje się osobnym, edytowalnym kształtem lub linią (skrypty, teksty i obrazy są pomijane).
- Podpowiedź skrótów aktywnego narzędzia w pasku stanu.
- **Zakładki panelu właściwości**: Właściwości, Efekty i Animacja (zakładka pojawia się tylko dla elementów, które ją obsługują; wybór zostaje przy zmianie zaznaczenia; obsługa strzałkami).
- Zmiana nazwy zapisanego stylu (ikona ołówka).

### Zmieniono
- Czwarta zakładka prawego panelu, **Akcje**, łączy sekcje „Style” i „Akcje”; usunięto pasek „Panel narzędzi”.
- Prawy panel jest szerszy, a nagłówek z zakładkami pozostaje na górze podczas przewijania.
- Mniej powtórzeń w panelu: przełącznik „Cień” tylko w zakładce Efekty („Cień prosty”), „Ta sama szerokość / wysokość” przy wyrównaniu, a „Resetuj obrót” jako mała ikona przy polu obrotu.



### Sprawdzono
- Eksport SVG/PNG/GIF z efektami (korekcja kolorów, poświata, zanikanie krawędzi, przechylenie 3D) i przycięciem obrazu – dodany test.
- Testy automatyczne: 58.

## 1.10.0 – 2026-12-19

### Dodano
- Edycja pojedynczych punktów **linii łamanej** i **splajnu**: zaznaczona linia pokazuje uchwyty punktów (przeciągnij, by przesunąć; Shift = kąt co 45° względem sąsiedniego punktu, siatka przyciąga punkt), małe kropki na środkach odcinków (przeciągnięcie dodaje nowy punkt – w splajnie leży na krzywej) i dwuklik na punkcie usuwa go (zostają co najmniej 2 punkty, w zamkniętym kształcie 3). Działa też na obróconych elementach – pozostałe punkty nie przeskakują.
- „Zamknij linię łamaną” – domykanie linii łamanej w wielokąt (jak „Zamknij krzywą” w splajnie).
- Linia łamana i splajn: **groty** na początku i końcu (trójkąt, strzałka otwarta, kropka, „Zamień końce”; tylko dla otwartych) oraz **wypełnienie** (kolor lub gradient, także dla zamkniętych kształtów).
- Bazgroły: przycisk „Uprość do splajnu (edycja punktów)” zamienia odręczny rysunek na splajn z kilkoma punktami do przesuwania.

### Zmieniono
- Usunięto narzędzie „Krzywa” (U): było zwykłą linią z początkowym łukiem – każdą linię można wygiąć pomarańczowym uchwytem, a gładkie krzywe rysuje „Splajn”.

### Naprawiono
- Wygięta linia: przerywana ramka po najechaniu obejmuje teraz całą krzywą, a nie tylko jej punkty końcowe.

### Testy
- Nowy test: uchwyty punktów, dodawanie i usuwanie punktu oraz nieruchome pozostałe punkty przy obróconym elemencie.

## 1.9.0 – 2026-12-19

### Dodano
- Nowe efekty w sekcji „Efekty”: **Poświata zewnętrzna** (kolor, rozmiar, siła), **Korekcja kolorów** (jasność, kontrast, nasycenie, odcień, skala szarości, sepia, negatyw), **Zanikanie krawędzi** (kierunek i długość zaniku) oraz **Przechylenie 3D** w osiach X i Y z regulowaną perspektywą. Działają w edytorze, w eksporcie HTML i w zapisie obrazu; przechylenie nie gubi obrotu elementu.
- Gradient obrysu: nowe rodzaje – **lustrzany** (odbicie od środka) i **powtarzany** (liczba powtórzeń) obok liniowego i radialnego; **do 5 kolorów** zamiast 2; **8 gotowych zestawów kolorów** (Zachód słońca, Ocean, Neon, Złoto, Las, Ogień, Lód, Tęcza); „Odwróć kolejność kolorów”; w gradiencie radialnym ustawiany środek (X / Y) i promień. Stare projekty wyglądają bez zmian.
- Nowe narzędzie **Splajn** w grupie „Linia” (skrót W): gładka krzywa przechodząca przez klikane punkty (kolejne kliknięcia dodają punkty, podwójne kliknięcie lub Enter kończy – jak przy linii łamanej). W inspektorze: „Wygładzenie (%)” i „Zamknij krzywą”. Działa z efektami, gradientem obrysu i animacjami linii, a także w eksporcie.

### Testy
- Nowe testy: splajn (ścieżka, zamknięcie, narzędzie na liście), gradient obrysu (rodzaje, kolory, odwrócenie) oraz styl nowych efektów oraz zachowanie obrotu przy przechyleniu 3D w eksporcie.

## 1.8.0 – 2026-12-17

### Dodano
- Zrzut ekranu: przycisk „Zdjęcie” jest przyciskiem dzielonym z listą – Z pliku, Zrzut ekranu, Zrzut za 3 s, Wklej ze schowka, Kopiuj panel jako obraz. Zrzut: przeglądarka pyta o ekran, okno lub kartę (okno wyboru otwiera się od razu na „Cały ekran”, bez karty edytora na liście), program bierze jedną klatkę i od razu kończy przechwytywanie, potem w nakładce zaznaczasz fragment myszką (Enter / „Wstaw zaznaczenie”, „Wstaw całość”, Esc – anuluj). Zrzut trafia na panel jako obrazek w rozmiarze, w jakim był na ekranie. Na telefonach (brak tej funkcji w przeglądarce) pozycje zrzutu są wyłączone z podpowiedzią Win+Shift+S i Ctrl+V.
- „Kopiuj panel jako obraz” – cały panel jako PNG do schowka, niezależnie od zaznaczenia.
- Przycinanie obrazu: pasek pod ramką z przyciskami Zatwierdź, Cały obraz i Anuluj oraz bieżącym wymiarem.

### Zmieniono
- „Wklej ze schowka” (lista „Zdjęcie” i przycisk „Wklej”): gdy przeglądarka nie ma jeszcze zgody na odczyt schowka, zamiast jej okna pojawia się okienko programu z podpowiedzią Ctrl+V (wklejanie skrótem nie wymaga zgody), przyciskiem „Wklejaj jednym kliknięciem” (świadome, jednorazowe pytanie przeglądarki) i „Wklej skopiowane w edytorze”. Ze zgodą wkleja od razu.
- Przycinanie obrazu: Esc anuluje zmiany (dotąd zatwierdzał jak Enter).

### Poprawiono
- Brak angielskich tłumaczeń: „Osadzony obraz (… px) – zapisany w projekcie.” i „Skopiowano cały panel jako obraz”.

### Testy
- Nowe testy: zrzut ekranu z podstawionego strumienia (lista, ustawienia okna wyboru, zaznaczenie i wstawienie fragmentu, anulowanie, Esc), wklejanie przyciskiem we wszystkich stanach zgody i przez Ctrl+V, pasek przycinania.

## 1.7.5 – 2026-12-17

### Dodano
- Zapis ikony ICO: menu „Zapisz” → „Obraz” → „ICO (ikona)” tworzy jeden plik z rozmiarami 16, 24, 32, 48, 64, 128 i 256 px (z przezroczystością). Panel inny niż kwadrat jest wyśrodkowany na przezroczystym tle; 256 px zapisany jako PNG, mniejsze jako 32-bitowy BMP – plik działa w Windows i jako favicon.

### Poprawiono
- Przyciski elementu Obrazek (Przytnij obraz, Resetuj przycięcie, Zmień obraz, Koło, Dopasuj panel, Proporcje, Oryginalny rozmiar, Usuń tło) nie działały od wersji 1.7.3 – zamiast tego otwierał się zapis obrazu PNG.

### Testy
- Nowe testy: przyciski elementu Obrazek nie uruchamiają zapisu obrazu; plik ICO (7 rozmiarów, przezroczyste wypełnienie, PNG dla 256 px).

## 1.7.4 – 2026-12-17

### Dodano
- Animowany GIF: gdy na panelu jest animacja, zapis GIF tworzy plik z klatkami (20 klatek/s, pętla bez końca). Długość pętli dobrana tak, by każda animacja kończyła pełny obieg (płynne przejście ostatniej klatki w pierwszą); klatki zapisują tylko zmieniony fragment. Klatka najwyżej ok. 1,5 mln pikseli.
- Animacja: wybór „Końcówki odcinka” – Zaokrąglone albo Proste.
- Animacja: wybór „Położenie efektu” – na środku obrysu, do wewnątrz albo na zewnątrz (w którą stronę rośnie efekt grubszy od obrysu; odcinek zawsze widoczny w całości).

### Poprawiono
- Zaokrąglenie 0 dawało zaokrąglone narożniki grubego obrysu (także w dymku).
- Gruby obrys przy zmniejszaniu kształtu psuł rysunek; trójkąt wychodził poza swoją ramkę zaznaczenia.
- Suwak obrotu działał w zakresie −360…−260; suwaki obejmowały tylko pierwsze 100 jednostek.
- Animacja kształtu biegła po starym obrysie zamiast po środku obrysu; na ostrych narożnikach zostawała niewypełniona przestrzeń.
- Animacja ramki kontenera była w edytorze przesunięta o grubość ramki.

### Zmieniono
- Suwaki od 0 do największej sensownej wartości dla elementu (np. obrys do wypełnienia całego kształtu), liczby nadal w px; zakres przelicza się po zmianie rozmiaru, obrysu albo kształtu.
- Obrys kształtu leży w całości wewnątrz kształtu; obrys grubszy niż kształt wypełnia cały kształt.
- Zaokrąglenie kształtu to zewnętrzny promień narożnika (jak w CSS / Figmie) – także dla trójkąta i rombu; elipsa nie ma zaokrąglenia, kształty z listy mają wybór Ostre / Zaokrąglone. Zaokrąglone prostokąty z obrysem mają narożniki mniejsze o połowę grubości obrysu niż dotąd.
- Efekty: wspólne granice cienia rzucanego i wewnętrznego (suwak X/Y ±100, pole ±400; rozmycie 0–100, pole 250; rozmiar −50…100, pole ±200), rozmycie warstwy i tła 0–50 (pole 100); granice pól zgodne z rysowaniem.
- Grubość efektu animacji: suwak do dwukrotności obrysu.

### Testy
- Nowe testy: ostre narożniki, obrys w ramce i wypełnienie kształtu grubym obrysem, zaokrąglenie trójkąta, animacja po środku obrysu, narożniki, końcówki i położenie animacji, zakresy suwaków i efektów, animowany GIF (zatrzymanie animacji w chwili t, długość pętli, klatki i pętla).

## 1.7.3 – 2026-12-17

### Dodano
- Zapis obrazu w wielu formatach: menu „Zapisz” → „Obraz” zawiera PNG, JPEG, WebP, GIF (256 kolorów) oraz BMP w czterech wariantach – 24-bitowa, 256-kolorowa, 16-kolorowa (standardowa paleta Windows) i monochromatyczna.
- Wybór rozdzielczości (1x / 2x / 3x) wspólny dla wszystkich formatów obrazu, ustawiany bez zamykania menu.
- Własne kodery BMP i GIF (`js/io/raster.js`): paleta adaptacyjna dla 256 kolorów (płaskie kolory interfejsu zostają dokładne), dithering Floyda–Steinberga dla 16 kolorów i 1 bitu, kompresja LZW w GIF; plik BMP zapisuje DPI zgodne z wybraną skalą.

### Zmieniono
- JPEG, GIF i BMP zapisują przezroczyste tło jako białe; gdy przeglądarka nie potrafi zapisać WebP, pojawia się komunikat zamiast pliku PNG pod złą nazwą.
- Opis skali 3x: 288 DPI (3 × 96) zamiast 300 DPI.

### Testy
- Nowy test zapisu obrazu: BMP 24/8/4/1 bit i GIF są dekodowane przez przeglądarkę i porównywane piksel po pikselu, duży GIF sprawdza kody LZW do 12 bitów, a także JPEG, WebP, menu i rozdzielczość.

## 1.7.2 – 2026-12-16

### Poprawiono
- Przyciski dzielone w pasku narzędzi: szersza strzałka (na ekranach dotykowych jeszcze szersza), podświetlenie aktywnej grupy działa też w przeglądarkach bez `:has()`.
- Listy narzędzi i kształtów jako menu dostępne z klawiatury: Enter na strzałce przenosi fokus na listę, strzałki / Home / End poruszają się po niej, Esc zamyka listę i wraca na strzałkę (bez przełączania narzędzia), Tab zamyka listę.
- Strzałki mają własne opisy dla czytników ekranu (`aria-label`, `aria-haspopup`, `aria-expanded`); bieżące narzędzie / kształt jest oznaczone na liście.
- Zmiana narzędzia (także skrótem klawiszowym) zamyka otwartą listę.
- Przy zmianie narzędzia w grupie podmienia się tylko ikona – przycisk nie traci fokusu ani podświetlenia; podpowiedź przycisku grupy pokazuje bieżące narzędzie ze skrótem.
- Nagłówek panelu narzędzia jest tłumaczony dla wszystkich narzędzi (wcześniej np. „Narzędzie: Kąt” zostawało po polsku).

### Testy
- Nowy test przycisków dzielonych: ikona, lista, klawiatura, Esc, kliknięcie poza listą, domyślny prostokąt.

## 1.7.1 – 2026-12-16

### Zmieniono
- Przyciski Linia, Kształty, Wymiary i Adnotacje to teraz przyciski dzielone: ikona włącza narzędzie (ostatnio użyte z grupy), wąska strzałka po prawej otwiera listę. Wyglądają jak jeden przycisk.
- Domyślnym kształtem jest prostokąt (wcześniej trójkąt).

## 1.7.0 – 2026-12-16

### Dodano
- Sekcja „Efekty” w inspektorze: tryby mieszania, dwa cienie rzucane (z rozmiarem dla elementów HTML), cień wewnętrzny / poświata wewnętrzna, rozmycie warstwy, rozmycie tła (szkło) oraz gradient obrysu (liniowy i radialny) dla linii, strzałek, linii łamanej i kształtów.
- Suwaki ze strzałkami przy wszystkich polach liczbowych z zakresem (położenie i rozmiar zostały zwykłymi polami); przeciąganie po etykiecie działa także na suwakach.

### Zmieniono
- Płynniejsza regulacja: odświeżanie planszy najwyżej raz na klatkę, a dla efektów tylko zaznaczone elementy.
- Identyfikatory filtrów i gradientów są unikalne w całej stronie (kilka kart w jednym eksporcie).

## 1.6.0 – 2026-12-15

### Refaktoryzacja (bez zmian w działaniu)
- Silnik animacji wydzielony z `annotations.js` do `js/widgets/flow.js`.
- Pola sekcji „Animacja” (`inspector-flow.js`) i regulacja liczb myszą (`numscrub.js`) wydzielone z `inspector.js`.
- Menu kontekstowe wydzielone z `actions.js` do `contextmenu.js`.
- Nieoczekiwane błędy w odświeżaniu po zmianie języka, hakach formuł i automatycznym kopiowaniu zaznaczenia trafiają do konsoli zamiast być połykane (`pbWarn`).

## 1.5.3 – 2026-12-15

- Grubość efektu animacji jako liczba w pikselach, niezależna od grubości linii (dawne ustawienia zachowują wygląd).

## 1.5.2 – 2026-12-15

- Prędkość animacji jako liczba 1–100 zamiast nazw; dawne nazwy są przeliczane na liczby.
- Tryby biegnące mają stałą prędkość w px/s, więc duży i mały element animują się tak samo szybko.

## 1.5.1 – 2026-12-15

- Linia łamana i Bazgroły mają teraz sekcję „Animacja” z tymi samymi trybami co linie.
- Nowe pole „Kolor obwódki kropki” dla trybów kropka, kilka kropek i kometa.

## 1.5.0 – 2026-12-15

### Dodano
- Osobna sekcja „Animacja” w panelu właściwości (linie, strzałki, kształty, kontenery).
- Nowe tryby linii: kometa, płynące strzałki, rysowanie linii, pulsowanie, migotanie, poświata, zmiana koloru, tęcza, oddychanie.
- Nowe tryby ramek: dwa odcinki naprzeciw, marsz mrówek, rysowanie obrysu, migotanie, poświata, zmiana koloru, tęcza, oddychanie.
- Opcje: bardzo wolna / bardzo szybka prędkość, liczba elementów (1–8), grubość efektu, ruch łagodny, drugi kolor, opóźnienie startu, „Tylko raz”.

## 1.4.2 – 2026-12-15

### Poprawiono
- Import PDF: podkład rastruje się w 4-krotnej rozdzielczości (384 DPI zamiast 192), więc po ponownym zapisie PDF linie rysunków (np. z SolidWorks) są wyraźnie ostrzejsze. Podkład zawsze jako PNG bez strat (JPEG tylko dla ogromnych stron).

## 1.4.1 – 2026-12-15

### Poprawiono
- Edycja tekstu w miejscu wygląda jak gotowy element (czcionka, kolor, wyrównanie, interlinia; przezroczyste tło, cienki niebieski obrys) zamiast żółtego pola z pomarańczową ramką.
- Listy punktowane i numerowane edytuje się jako prawdziwe listy (Enter = nowa pozycja).
- Długie słowa zawijają się w obrębie pola zamiast być ucinane.

## 1.4.0 – 2026-12-15

### Dodano
- Grupa „Linia” na pasku: linia, strzałka, łącznik łamany, łącznik zakrzywiony, krzywa, linia łamana (klikane punkty, Enter / podwójne kliknięcie kończy) i bazgroły (dawne Pióro).
- Menu kontekstowe (prawy przycisk myszy) z akcjami elementu i płótna.
- Pola liczbowe w panelu właściwości zmienia się przeciągnięciem myszy po nazwie pola (Shift ×10, Ctrl drobno).
- Skróty kształtów: K, potem litera (przy aktywnych Kształtach wystarczy litera); litery widać na liście.

### Zmieniono
- Ikona przycisku „Kształty” pokazuje wybrany kształt; kolejność: Linia, Kształty, Wymiary.
- Prostokąt zniknął z paska (jest w Kształtach), Strzałka i Linia przeniesione z Kształtów do grupy Linia, Pióro z Adnotacji.

## 1.3.3 – 2026-12-14

### Zmieniono
- „Kształty” to teraz pionowa lista z nazwami (Strzałka i Linia na górze, potem kształty), jak „Wymiary” i „Adnotacje”.
- Sekcja „Wymiar” w panelu właściwości jest domyślnie rozwinięta.

### Poprawiono
- Przyciski grup „Wymiary” i „Adnotacje” podświetlają się na niebiesko po kliknięciu (włączają ostatnio użyte narzędzie grupy).
- Listy narzędzi zamykają się po otwarciu innej listy, kliknięciu zwykłego przycisku, menu Zapisz/Wczytaj lub kliknięciu poza nimi.
- Tytuł karty przeglądarki jest tłumaczony po przełączeniu na angielski.

## 1.3.2 – 2026-12-14

### Dodano
- Przycisk „Zresetuj program” w oknie powitalnym: po potwierdzeniu usuwa dane i ustawienia z przeglądarki (karty, własne szablony i komponenty) oraz pamięć podręczną aplikacji (service worker, cache) i ładuje program od nowa.

### Poprawiono
- Pasek kart przy wielu kartach: ukryty pasek przewijania nie podnosi już kart, kółko myszy przewija pasek w poziomie, a aktywna karta zawsze jest widoczna.

## 1.3.1 – 2026-12-14

### Dodano
- Zapisz → „JSON → Wszystkie karty”: wszystkie otwarte karty w jednym pliku .json (Ctrl+S zapisuje wszystkie, gdy jest ich więcej niż jedna). Wczytaj → Projekt otwiera je wszystkie – zastępując obecne albo dodając do otwartych.

### Poprawiono
- Filtr adresów obrazków (`safeUrl`) odrzuca też białe i sterujące znaki w schemacie (`java⇥script:`) oraz `data:text/html`.

## 1.3.0 – 2026-12-14

### Dodano
- Tryby animacji przepływu: ramki i kształty (biegnący odcinek, kilka odcinków, pulsowanie), linie i strzałki (kropka, kilka kropek, płynące kreski); kierunek do przodu / wstecz / tam i z powrotem; długość odcinka.
- Pasek narzędzi: grupy „Wymiary” (Wymiar, Kąt, Promień) i „Adnotacje” (Zakreślacz, Dymek, Krok, Pióro, Ukryj) otwierane listą; znaczek ▾ przy „Kształtach”. Wypełnij i Selektor kolorów zdjęte z paska (skróty F i I działają).
- Menu: „Wczytaj” z listą (Projekt, PDF jako podkład), „Zapisz → PDF” z podlistą („Dopasuj do A3”, „Wszystkie karty”).
- Skok siatki 1 px; lista narzędzi z ich skrótami w oknie „Skróty klawiszowe”.
- Podpowiedzi przy narzędziach Wymiar, Kąt i Promień.
- Narzędzie „Wymiar” (D): linia wymiarowa z liniami pomocniczymi, grotami i liczbą liczoną z długości odcinka; końce przyciągają się do krawędzi i środków elementów oraz do poziomu / pionu. Własny tekst, przedrostek (⌀, R), jednostka, tolerancja, miejsca po przecinku, strona linii pomocniczych.
- Skala rysunku w ustawieniach panelu (1:1 … 1:100, 2:1 … 10:1): wymiary pokazują rzeczywiste milimetry (1:1 = papier w prawdziwym rozmiarze przy 96 DPI), po zmianie skali przeliczają się same.
- Wymiary pod kątem: linia wymiarowa jest odsunięta od mierzonego odcinka (prostopadle, jak w CAD), a uchwyty leżą na mierzonych punktach; osobna sekcja „Wymiar” w panelu właściwości.
- Narzędzie „Kąt” (G): wymiar kąta – wierzchołek, dwa ramiona, łuk z grotami i wartością w stopniach (kąt wpisujesz w panelu).
- Wymiar łatwiej zaznaczyć (klik w linię wymiarową, nie tylko w punkty pomiaru); bez uchwytu wyginania; sekcja „Wymiar” w dwóch kolumnach; strzałki ▲▼ w polach liczbowych po najechaniu myszą.
- Szablony „Rysunek techniczny” A3 i A4, poziomo i pionowo (`examples/drawing.js`, kategoria Arkusze PDF): ramka ze strefami, tabliczka rysunkowa, przykładowa płyta z otworami oraz wymiarami (liniowe, ⌀, R, kąt).
- Kąt z trzech punktów: wierzchołek, koniec ramienia i trzeci punkt (klik); wartość liczy się sama, opcja „Wpisz kąt ręcznie”.
- Punkty przyciągania działają też przy rysowaniu linii, strzałek i figur oraz przy przeciąganiu końców linii.
- Kotwice punktowe: wymiary, linie i strzałki przyciągnięte do punktu figury podążają za nią przy przesuwaniu i zmianie rozmiaru; figura narysowana od punktu innej figury przykleja się do niej.
- Eksport PDF: panel o rozmiarze arkusza A5–A2 (np. szablony rysunku) drukuje się w dokładnym formacie papieru, w prawdziwych wymiarach; wskazówka „skala 100%, margines: brak”.
- Zapisz → „PDF – dopasuj do A4 / A3”: cały panel (np. rysunek A2) skaluje się na jedną stronę wybranego formatu. Druk otwiera się w osobnym oknie.
- „Podkład PDF”: import PDF jako zablokowanego tła (każda strona = karta o rozmiarze papieru, 96 DPI, do 20 stron; także przeciągnięciem pliku). Rysujesz nad nim, a zapis PDF / PNG zachowuje podkład z dodatkami. PDF.js 3.11.174 (Apache 2.0) w `lib/pdfjs`, ładowany dopiero przy imporcie.
- Narzędzie „Promień” (J): wymiar promienia ze strzałką tylko po stronie okręgu i napisem na wyprowadzeniu; opcja „Średnica (×2, ⌀)”.
- Przy narzędziach Wymiar, Kąt i Promień widać punkty przyciągania (narożniki, środki krawędzi, środek prostokąta i koła, końce i środek linii); najbliższy jest podświetlony. Groty rosną razem z grubością linii.
- Kąt: ramiona są domyślnie niewidoczne (opcja „Pokaż ramiona kąta”).
- Tłumaczenie podpisu narzędzia „Wymiar (D)”.
- Testy wymiaru (wartość, skala, tekst własny, eksport, tłumaczenia).
- Szablony szersze niż 400 px mają domyślnie tryb mobilny „Skalowanie do szerokości ekranu”, więc po eksporcie nie wymagają przewijania w bok na telefonie (test to pilnuje).
- Test tłumaczeń przechodzi przez okna, menu, panele właściwości każdego elementu i wszystkie szablony w trybie EN i zgłasza polskie napisy bez tłumaczenia. Od razu wyłapał cztery braki (Umiejętności, Języki, opcje dostawy, podpowiedź wykresu) – dopisane.
- Testy automatyczne: pięć sprawdzeń usuwania (dodanie, Delete, usunięcie z danych, „Wyczyść”, cofnięcie) pilnuje, by plansza zawsze odpowiadała liście elementów.
- **Aktualizacje PWA bez ręcznego odświeżania:** service worker pobiera najpierw najnowsze pliki z sieci (pamięć podręczna tylko offline), cache jest wersjonowany (`VERSION` w `sw.js` – podbij przy wydaniu), a otwarta karta sprawdza aktualizacje po powrocie i co godzinę i pokazuje pasek „Dostępna nowa wersja” z przyciskiem Odśwież.
- **Przewodnik pierwszego uruchomienia** (5 kroków, pokazywany raz; później przycisk „?” u góry) oraz rozwijana pomoc „Jak to uruchomić – krok po kroku” przy przycisku wysyłającym formularz.
- Szybsze zaznaczanie: odświeża tylko zmienione elementy i podświetlenie na liście warstw zamiast całej planszy (przy 1000 elementów ok. 13 ms zamiast ok. 98 ms).
- **Walidacja pól przy wysyłce** (sekcja „Walidacja przy wysyłce” w inspektorze pola): pole wymagane (także zgoda, lista pól, grupa opcji, ocena, plik) oraz format: e-mail, adres www, telefon, liczba (z minimum i maksimum). Błąd pojawia się pod polem (czerwona ramka, własny lub domyślny komunikat w języku panelu), pierwsze błędne pole dostaje fokus, a formularz nie jest wysyłany, dopóki pola nie są poprawne. Działa też w układzie jednokolumnowym.
- **Po udanej wysyłce:** tylko komunikat, wyczyszczenie pól (powrót do stanu początkowego, razem z przeliczeniem formuł i wykresów) albo przejście na stronę „Dziękujemy”.
- Nowe panele i wczytywane szablony dostają język i format panelu zgodny z językiem interfejsu (angielski → en-US). Pakiet językowy może podać własny `locale`.
- **Ochrona przed spamem:** formularze wysyłane przyciskiem dostają ukryte pole-pułapkę (honeypot) – gdy bot je wypełni, wysyłka jest po cichu pomijana. Można wyłączyć w inspektorze przycisku.
- **Komponenty:** zaznaczone elementy zapisujesz jako komponent („Zapisz jako komponent…”) i wstawiasz jednym kliknięciem w dowolnym panelu (grupa „Komponenty” na dole palety).
- **Szablony:** import z pliku .json (pojedynczy projekt lub paczka) i „Pobierz wszystkie moje” – przenoszenie własnych szablonów między komputerami.
- **Motywy kolorystyczne** panelu (Jasny, Ciemny, Ocean, Las, Zachód słońca, Fiolet, Mono, Noc + złoto): przemalowują cały panel wg ról kolorów; Ctrl+Z cofa.
- Motyw jest zapamiętany w panelu: nowo dodawane elementy od razu dostają jego kolory (kolor wybrany wprost, np. przy rysowaniu, zostaje), a zmiana motywu na inny działa poprawnie.
- Rysunki (strzałki, kształty, pióro, dymki, kroki…) domyślnie zostają bez zmian przy motywach; pole „Zmieniaj też rysunki” w sekcji motywów włącza ich przemalowywanie (także nowych).
- Przycisk **Wyczyść** (przed „Nowy”): usuwa wszystkie elementy z panelu, Ctrl+Z cofa.
- **Marginesy** regulowane w px (pole obok przycisku), a „Dopasuj panel do zawartości” dopasowuje dokładnie, bez marginesu.
- Prawy panel: kolory w jednej linii (etykieta, próbka koloru (kwadrat z zaokrąglonymi narożnikami) i kod), zgrabniejsze próbki tła, akcje (Duplikuj, Usuń, Powiel w siatce, komponent, Potomek) w rozwijanej sekcji „Akcje”, wyraźniejsze nagłówki sekcji.
- Prawy panel w stylu Nicepage: pola liczbowe z etykietą wewnątrz („Szerokość … 146”), bez strzałek spinnera, jaśniejsze pola, próbki koloru jako zaokrąglone kwadraty (także na pasku narzędzi i w pływającym pasku), przycisk „Przezroczyste” przy kolorze tła zamiast rzędu próbek; akcje w siatce 2 kolumn o równych przyciskach.
- **11 kolejnych szablonów** (`examples/more2.js`): 4 dashboardy sterowane suwakami (marketing, finanse, projekt, zdrowie), 3 arkusze A4 (oferta handlowa, lista kontrolna, plan tygodnia), 2 ceniki (tabela porównawcza, przełącznik rocznego rozliczenia) i 2 sklepy (karta z wariantami, koszyk z dostawą).
- **13 nowych szablonów** (`examples/more.js`, tłumaczone na angielski): kategoria **Sklep** (siatka sześciu produktów oraz karta produktu z galerią – zdjęcia to szare makiety do podmiany), **Kalkulatory** codziennych obliczeń (rabat, porównanie cen jednostkowych, budżet domowy, czas dojazdu i koszt paliwa, skalowanie przepisu, powierzchnia i materiał, zarobki godzinowe) oraz **4 kolejne układy CV** (klasyczne, z banerem, kreatywne, minimalistyczne z osią czasu).
- Komponenty można przemianować (ikona ołówka na kafelku).
- Krój pisma: 10 nowych (Times New Roman, Calibri, Tahoma, Trebuchet MS, Helvetica, Garamond, Palatino Linotype, Comic Sans MS, Impact, Lucida Console) – korzystają z czcionek zainstalowanych w systemie.
- **Skróty klawiszowe:** Ctrl+S (zapis JSON), Ctrl+Enter (podgląd), Ctrl+0 (dopasuj do okna), `?` lub F1 – lista skrótów.
- **Testy automatyczne:** `tests/index.html` (przez lokalny serwer) sprawdza ładowanie szablonów, eksport, walidację, honeypot, komponenty, motywy, import i tłumaczenia.
- **PWA:** manifest i service worker – edytor można zainstalować i używać offline (po HTTP/HTTPS; na localhost tylko z `?pwa`).
### Poprawiono
- Animowana ramka kontenera pokrywa się z jego obrysem (była przesunięta o grubość obramowania).


## 1.1.0 – 2026-12-14

### Dodano
- **Wysyłka formularza:** przycisk ma akcję „Po kliknięciu”: wyślij pola panelu (POST jako formularz lub JSON) pod wskazany adres albo otwórz wiadomość e-mail (`mailto`). Wartości pól są pobierane po „Identyfikatorze” elementu (także lista pól, grupa opcji, zakres, ocena, kalendarz i plik); po wysłaniu pojawia się komunikat (własny lub domyślny w języku panelu). Działa w pliku HTML, fragmencie i iframe; w Podglądzie nic nie jest wysyłane.
- **Język i format panelu** (sekcja w inspektorze panelu): polski, angielski (US / UK), niemiecki, francuski, hiszpański, włoski, czeski, rosyjski, ukraiński. Ustala nazwy miesięcy i dni w kalendarzu (w USA tydzień od niedzieli), zapis liczb w formułach i wykresach (separator dziesiętny i tysięcy, także przy odczycie wartości z pól), atrybut `lang` strony, słowa tak / nie dla pól zaznaczanych oraz komunikaty wbudowane w pola.
- **Fragment HTML** (Zapisz → „Fragment HTML”, do schowka lub jako plik): samowystarczalny blok bez `<html>`/`<head>`/`<body>`, do wklejenia w istniejącą stronę. Style ograniczone do własnego kontenera, skrypty bez nazw globalnych i działające tylko na własnym panelu – można wkleić kilka paneli na jednej stronie.
- **Iframe** (Zapisz → „Iframe”): panel w ramce `<iframe srcdoc>`, w pełni odizolowany od stylów i skryptów strony; szerokość panelu (maks. 100% strony) i proporcje zachowane.
- **Wielojęzyczność:** przycisk języka na górnym pasku, pełny angielski interfejs (w tym szablony i komunikaty), zapamiętywanie wyboru; domyślnym językiem jest angielski. Kolejne języki można dodać bez zmian w kodzie (plik .json z menu języka) albo jako plik `js/i18n/xx.js`. Opis w README, sekcja „Języki interfejsu”.

### Zmieniono
- Menu „Zapisz”: HTML jest rozwijaną listą (cała strona, fragment, iframe), tak jak PNG.
- Kursor rysowania jest własny (biały środek, czarna obwódka), widoczny na jasnym i ciemnym tle.
- Nazwy zapisywanych plików zachowują polskie znaki i inne alfabety (np. cyrylicę).

## 1.0.0 – 2026-12-12

Pierwsze oznaczone wydanie.

### Dodano
- **Formuły: warunki i tekst** – `if(warunek; a; b)`, `and`, `or`, `not`, porównania (`<`, `>`, `<=`, `>=`, `=`, `<>`), teksty w cudzysłowie, łączenie `&` oraz funkcje `len`, `upper`, `lower`, `trim`, `concat`, `left`, `right`, `contains`, `text`, `value`. Tekst z pola pobierzesz zapisem `{id$}`. Wynik formuły może być tekstem.
- **Nowe elementy formularza:** Lista pól (zaznaczanie wielu opcji, suma wartości `Nazwa=cena`) i Grupa opcji (wybór jednej z wielu), także w układzie poziomym.
- **Zakres** (`{id}` = od, `{id_do}` = do) i **Kroki** dostępne w formułach, razem z Oceną i Postępem kołowym.
- **Narzędzia układu:** „Ta sama szerokość”, „Ta sama wysokość” i „Powiel w siatce…” (kolumny × wiersze).
- **Szablony:** formularz kontaktowy, ankieta satysfakcji, cennik (trzy plany), karta produktu, faktura / wycena A4.
- Elementy: Ocena, Plik, Hasło, Szukaj, Kolor, Zakres, Kroki, Postęp kołowy, Godzina, Link.
- Strzałki zmiany kolejności warstw i elementów; paleta pogrupowana według funkcji.
- Własna ikona aplikacji (jasna i ciemna) zmieniająca się wraz z motywem.
- Zapis automatyczny projektu w przeglądarce.

### Zmieniono
- Limity pól: rozmiar tekstu do 1920 px, wymiary panelu od 1 do 3840 px, szersze zakresy zaokrągleń, obramowań i grubości linii.
- Link używa koloru tekstu (a nie koloru akcentu).
- Celownik przy przeciąganiu elementu z palety jest zawsze widoczny.

### Wcześniejsze funkcje
Kreator paneli, adnotacje, kadrowanie, linijki i prowadnice, zakładki, import, zaznaczanie obszaru, tabele, wykresy i KPI, galeria szablonów, eksport HTML / PNG / SVG / PDF, tryby mobilne, jasny i ciemny motyw.
