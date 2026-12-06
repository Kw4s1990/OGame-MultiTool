# Changelog

## 55.336 – Panel planet: podświetlenie aktywnej planety i księżyca
- Panel planet: aktywna planeta i aktywny księżyc mają subtelne, niezależne podświetlenie (niebieskie dla planety, zielone dla księżyca) z delikatną pulsacją; układ bez zmian, uwzględnia tryb kompaktowy, „ograniczenie ruchu” i focus klawiatury.
- Nowy test regresji: pp-active-glow.

## 55.335 – Panel planet: strzałki powrotu
- Panel planet: strzałka „wraca” stoi przy planecie macierzystej (do której flota wraca), a nie przy ciele, z którego wraca — jak w OGLight. Wiersz powrotu w grze ma origin = planeta macierzysta, dest = ciało, z którego flota wraca.
- Strzałka powrotu to ta sama strzałka co wychodząca, tylko odbita poziomo (kolor wg misji); dymek: „wraca na [planeta]”.
- Nowy test regresji: pp-return.

## 55.334 – Ustawienia w stylu OGLight, statystyki ekspedycji, belka MT
- Ustawienia w jednym miejscu, w stylu OGLight: panel z boku ekranu z sekcjami Okna / Flota / Ogólne / Interfejs / Ekspedycje / Statystyki / Wiadomości / Dane i narzędzia; opcje rozsiane po modułach (układ panelu planet, limitery, skróty, ekspedycje, przyrost w rankingu) są teraz tutaj.
- Zębatka ⚙ nad panelem planet (w miejsce „17/17”) otwiera panel ustawień.
- Belka MT: tylko zakładki „Teraz” i „Rozwój” (informacje i skróty); okna Flota / Narzędzia i reszta w menu „Okna” panelu bocznego.
- Statystyki ekspedycji jako podstawowy widok w stylu OGLight (ramki 1:1, kolory MT): dzień / tydzień / miesiąc / całość, podział na typy wyników, wartość surowców i statków, udział statków wg typu; poprzedni widok zostaje jako „klasyczny”.
- Zużycie paliwa przez ekspedycje liczone jak w OGLight (odliczane od deuteru, opcja „ignoruj zużycie paliwa”), plus opcje „ignoruj utracone statki” i przelicznik statków.
- Nowe ustawienia ekspedycji z OGLight: wartość ekspedycji (ładowność), losowy system (±N układów), dozwolone największe statki (eskorta), domyślny statek i domyślna misja na stronie floty.
- Panel planet: tryb kompaktowy (ustawienia → Interfejs): wiersze 32 px zamiast 50 px, surowce w jednej linii — 17 planet mieści się bez przewijania.
- Tabelka kosztów w oknie budowy: natywne koszty i czas są chowane klasą, a nie tylko selektorem :has — w przeglądarkach bez :has natywny tekst nakładał się na tabelkę.
- Nowe testy regresji: expe-ogl, pp-gear, cfg-ogl, exp-opts, pp-compact, cost-nat.

## 55.333 – Poprawki ze zgłoszeń: limit statków, lista MT, koszty, ranking
- Skrót „P” respektuje limit statków: przy limicie 2200 z 12804 DT zaznacza 10604 (wcześniej brał wszystkie), z komunikatem o skróceniu.
- Krok 1 floty: pasek „Limit statków” leży w wolnym miejscu pod statkami cywilnymi, a nie na dole strony (fallback: dół kroku 1).
- Lista MT w Zdarzeniach: puste kolumny (zawróć, FS, szpieguj) nie są rysowane, gdy żaden lot ich nie ma; w wierszach jest dzwonek 🔔 (przypomnienie o przylocie) w tym samym miejscu co w widoku gry.
- Tabelka kosztów w oknie budowy: pierwsza kolumna pokazuje koszt OBECNEGO poziomu (wcześniej powtarzała koszt następnego).
- Kolejka zbierania: „Pomiń” na innej planecie niż wskazuje kolejka idzie dalej, zamiast wracać do planety sprzed pominięcia.
- Panel planet: kolumna księżyca ma stałą szerokość, więc duże ilości surowców na księżycu nie rozjeżdżają układu.
- Ranking (Statystyki): przy punktach gracza przyrost względem wcześniejszej migawki (np. „+125,4 M”), z publicznego highscore.xml; migawki w IndexedDB, pobranie tylko po wejściu na ranking; wyłączenie: ogc_hs_delta=false.
- Nowe testy regresji: limit-p, limit-bar, event-list-cols, chain-skip, pp-moonwidth, hs-delta.

## 55.332 – Poprawki ze zgłoszeń z Discorda: skróty floty, cele, panel planet, karta gracza
- Skrót „P” (flota z ostatniego wysłania) zapamiętuje i ustawia także prędkość floty: wciśnięty na kroku 1 ustawia ją po „Dalej” na kroku 2.
- Skrót „Q” (tyle DT, by zabrać wszystkie surowce) liczy z uwzględnieniem limitera, a po „Dalej” ładuje do ładunku wszystkie surowce ponad limit (wcześniej wysyłał puste DT). Wciśnięty na kroku 2 ładuje od razu.
- Panel planet: po wysyłce floty od deuteru odejmowane jest też zużyte paliwo (wcześniej tylko ładunek, więc planeta i księżyc pokazywały nieistniejący deuter).
- Zwrot inwestycji: dodanie celu („🎯 cel”) nie przewija już listy na górę; ponowne kliknięcie „✔ cel” usuwa cel.
- Karta planety w Celach: przy kilku celach lista z polami wyboru — odznaczony cel nie liczy się do braków, „Wyślij braki” i „Wyślij całość” (wybór zapamiętany w „ogc_gp_skip”).
- Ikonka 🎯 na liście planet otwiera małe okienko „Wyślij braki / Wyślij całość” zamiast przewijać główne okno do celu (link „pokaż w Celach” zachowuje stare działanie).
- Flota, krok 1: pole DT robi się czerwone, gdy zaznaczone statki nie uniosą wszystkich surowców z planety (po limiterze), jak w OGLight.
- Telefon: dolny pasek skrótów skaluje się odwrotnie do pomniejszenia strony (iOS Safari), więc przyciski zostają palcowalne.
- Galaktyka: karta gracza ma przycisk 📌 — przypięta nie znika po zjechaniu myszą i da się ją przesuwać.
- Nowe testy regresji: fleetkeys, sentfuel, goal-scroll, goal-toggle, goal-pick, goal-popup, dtwarn, keybar-zoom, galcard-pin.

## 55.331 – Szybsze otwieranie listy lotów
- Lista MT wyświetla loty od razu po otwarciu panelu Zdarzenia, także po odświeżeniu i zmianie zakładki.

## 55.330 – Tabelka kosztów: wszystkie zakładki z budową
- Stopka tabelki w trybie kompaktowym zawsze się zawija (chipy czasu / energii / „kiedy stać” nie wystają poza wąski panel, np. obok „Wystartuj z AM” w Formie życia).
- Nowy, najciaśniejszy stopień `cmp3` dla bardzo niskiego okna szczegółów.
- Linie gry nad tabelką (Czas badania / Populacja / Przeprowadzenie możliwe za, `ul` bez klasy `narrow`) są ukrywane, bo czas i „kiedy stać” są w stopce; w Badaniach form życia panel mieści się dzięki temu w zwykłym trybie.
- Sprawdzone na żywo: Surowce, Forma życia (budynki i badania), Stacja, Badania, Stocznia, Obrona. Testy regresji rozszerzone (`regress-costpanel-building.mjs`).

## 55.329 – Tabelka kosztów: nagłówki i stopka
- Nagłówki tabelki: pierwsza kolumna = poziom aktualny (przy budowie: poziom w budowie), druga = „aktualny → następny” (np. „15 | 15 → 16”, w budowie „16 | 16 → 17”). Przy strzałce „<” pierwsza kolumna pokazuje wybrany niższy poziom.
- Stopka z ostrzeżeniem „magazyn za mały” w trybie kompaktowym zawija się do drugiego rzędu w panelu zamiast wystawać pod przycisk „Ulepsz”.
- Test regresji rozszerzony (`regress-costpanel-building.mjs`): nagłówki oraz geometria stopki z ostrzeżeniem.

## 55.328 – Tabelka kosztów: budynek w budowie
- Tabelka kosztów rozpoznaje budynek w budowie (kafelek `data-status="active"` i `.targetlevel` równy poziomowi bieżącemu): pokazuje bieżący poziom i następny po nim (np. „16 → 17”, koszty dla 17) oraz znacznik „w budowie”. Gra sama podaje poziom po budowie w szczegółach, więc liczenie poziomów bez zmian.
- Strzałka „<” w panelu pokazuje koszty niższych poziomów wstecz (ile kosztowały): lewy kafelek = koszt tego poziomu, kolumna „→” = 0 z ✓, w stopce „poniesione koszty”. Wcześniej strzałka kończyła się na następnym poziomie.
- Stopka tabelki (czas, „kiedy stać”) nie jest zasłaniana przez blok opisu pod szczegółami: panel przechodzi w tryb kompaktowy, gdy opis zaczyna się wyżej niż dół panelu.
- Test regresji `tests/browser/regress-costpanel-building.mjs` na zanonimizowanym fragmencie prawdziwej strony Instalacje (`fixture-costpanel-building.mjs`).

## 55.327 – Usunięty moduł Anomalie; wariant dla Greasy Fork
- Usunięto moduł Anomalie (`src/features/anom.js`) wraz ze wszystkimi punktami zaczepienia: przycisk w pasku, kafelek pulpitu, okno przypinane, nazwy anomalii na mapie planet, ustawienia publikowane dla rozszerzenia. Klucze `ogc_anom_*` w localStorage zostają nieużywane (nic ich nie czyta).
- Nowy tryb `npm run build:greasyfork` (`tools/greasyfork.mjs`): ten sam kod bez komentarzy i zbędnych białych znaków, bez zmiany nazw i logiki, zapisany do `dist/OGame-MultiTool.greasyfork.user.js`. Pełne źródło przekraczało limit Greasy Fork (2 097 152 znaków), wariant ma ok. 1,58 mln. Build kończy się błędem, jeśli limit zostanie przekroczony. Nagłówek `==UserScript==` (w tym adresy aktualizacji Greasy Fork) bez zmian.
- `npm run release` dodaje wariant do wydania (workflow instaluje teraz zależności: `terser`).
- Test `tests/greasyfork.test.mjs`: limit znaków, nagłówek, zachowane klucze storage / ID DOM / moduły, brak odwołań do modułu Anomalie.

## 55.326 – Zbierz / ekspedycje: wejście w inną zakładkę anuluje akcję
- Kolejka Zbierz / ekspedycji (`ogc_gp_chain`) i wypełnianie floty (`ogc_fill_dispatch`) są czyszczone, gdy wczytana strona nie jest stroną floty. Wcześniej akcja czekała do godziny i wznawiała się po powrocie do floty, także po wejściu w np. Obronę.
- Test regresji `tests/browser/regress-chain.mjs` (bez ruchu sieciowego); na stronie floty kolejka nadal działa.

## 55.325 – Zbierz / skrót Q: ładunek w kroku 2 floty nie zostaje pusty
- Po wypełnieniu floty w kroku 1 (Zbierz, skrót Q) skrypt przez 3 s od wejścia w krok 2 pilnuje ładunku: jeśli jest pusty, a statki są wybrane, uzupełnia go jak skrót A (kolejność z ustawień Zbierz, limity zasobów i paliwa). Jednorazowo na wejście w krok 2, ręcznych zmian potem nie nadpisuje.
- Test regresji `tests/browser/regress-cargo.mjs` (sztuczny obiekt floty zerujący ładunek w kroku 2, bez ruchu sieciowego). Przyczyna po stronie prawdziwej gry nie została jeszcze potwierdzona na żywym koncie.

## 55.324 – Tabelka kosztów mieści się w oknie szczegółów (wygląd jak w OGL)
- Gdy panel kosztów nie mieści się w pionie (np. zakładka Badania), przechodzi w tryb kompaktowy (komórki 18 px, w razie potrzeby 15 px, stopka w jednym wierszu), żeby wiersz MSU oraz czas / energia / „kiedy stać” były widoczne. Przy dużym oknie wygląd bez zmian.
- Test regresji `tests/browser/regress-costpanel.mjs` (sztuczne okno szczegółów, bez ruchu sieciowego).

## 55.323 – Limit statków działa też po kliknięciu liczby statków
- Limiter statków (Limit statków ON) przycinał liczbę do `ilość − limit` tylko po „Zaznacz wszystkie statki”. Teraz robi to także po kliknięciu liczby / obrazka statku, po ręcznym wpisaniu i przy „Dalej”. Przykład: 12 804 DT i limit 2 200 → najwyżej 10 604.
- Test regresji `tests/browser/regress-limiter.mjs` (sztuczna strona floty, bez ruchu sieciowego).

## 55.322 – A2: sekrety synchronizacji w sejfie rozszerzenia
- Rozszerzenie: klucz szyfrujący, token zapisu i identyfikator konta synchronizacji są trzymane wyłącznie w service workerze (`extension/src/vault.js`, `chrome.storage.local` pod kluczem `mt_sync_acct`). Panel (MAIN) zleca logowanie, zakładanie konta, pobranie, zapis, usunięcie i wylogowanie, a dostaje tylko wynik: odszyfrowane dane użytkownika, nazwę konta i odcisk konta.
- Loader przekazuje do background wyłącznie listę dozwolonych operacji; `import` jest tylko dla loadera. Background odrzuca zapis `ogc_sync_acct` do `gm`.
- Konto zapisane w `gm` przez starszą wersję jest przenoszone do sejfu i usuwane z `gm`, zanim loader wyśle cokolwiek do MAIN.
- Komunikaty błędów z serwera są czyszczone z aid, tokenu i klucza.
- Userscript (Tampermonkey) działa bez zmian: bez `MT_SYNC` synchronizacja idzie lokalnie jak dotąd.
- Test `tests/sync-bridge.test.mjs`: zgodność kryptografii sejfu z `sync.js`, synchronizacja syntetycznego konta między dwoma urządzeniami przez cały most, brak sekretów i hasła w komunikatach do MAIN.
- Ograniczenia: hasło nadal jest wpisywane w polu na stronie gry (MAIN), zanim trafi do sejfu; test w zainstalowanym MV3 (A1) pozostaje otwarty.

## 55.321 – import bazowy
- Rdzeń z załączonego userscriptu, podzielony bez zmian bajtów.
- Deterministyczny build, testy, dokumentacja, szkic wydania GitHub.
- Nowy port Chromium z mostem GM i minimalnym popupem; niepełna zgodność z poprzednim rozszerzeniem.
- Historia funkcjonalna zachowana w `src/core/changelog.js`.
