# Historia zmian

## Niewydane

### Dodano
- **Fragment HTML** (Zapisz → „Fragment HTML”, do schowka lub jako plik): samowystarczalny blok bez `<html>`/`<head>`/`<body>`, do wklejenia w istniejącą stronę. Style ograniczone do własnego kontenera, skrypty bez nazw globalnych i działające tylko na własnym panelu – można wkleić kilka paneli na jednej stronie.
- **Iframe** (Zapisz → „Iframe”): panel w ramce `<iframe srcdoc>`, w pełni odizolowany od stylów i skryptów strony; szerokość panelu (maks. 100% strony) i proporcje zachowane.
- **Wielojęzyczność:** przycisk języka na górnym pasku, pełny angielski interfejs (w tym szablony i komunikaty), zapamiętywanie wyboru; domyślnym językiem jest angielski. Kolejne języki można dodać bez zmian w kodzie (plik .json z menu języka) albo jako plik `js/i18n/xx.js`. Opis w README, sekcja „Języki interfejsu”.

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
