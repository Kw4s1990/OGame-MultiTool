# Changelog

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
