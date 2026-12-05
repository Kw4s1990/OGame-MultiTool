# Changelog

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
