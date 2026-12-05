# Changelog

## 55.324 – Tabelka kosztów mieści się w oknie szczegółów (wygląd jak w OGL)
- Gdy panel kosztów nie mieści się w pionie (np. zakładka Badania), przechodzi w tryb kompaktowy (komórki 18 px, w razie potrzeby 15 px, stopka w jednym wierszu), żeby wiersz MSU oraz czas / energia / „kiedy stać” były widoczne. Przy dużym oknie wygląd bez zmian.
- Test regresji `tests/browser/regress-costpanel.mjs` (sztuczne okno szczegółów, bez ruchu sieciowego).

## 55.321 – import bazowy
- Rdzeń z załączonego userscriptu, podzielony bez zmian bajtów.
- Deterministyczny build, testy, dokumentacja, szkic wydania GitHub.
- Nowy port Chromium z mostem GM i minimalnym popupem; niepełna zgodność z poprzednim rozszerzeniem.
- Historia funkcjonalna zachowana w `src/core/changelog.js`.
