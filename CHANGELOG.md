# Changelog

## 55.325 – Zbierz / skrót Q: ładunek w kroku 2 floty nie zostaje pusty
- Po wypełnieniu floty w kroku 1 (Zbierz, skrót Q) skrypt przez 3 s od wejścia w krok 2 pilnuje ładunku: jeśli jest pusty, a statki są wybrane, uzupełnia go jak skrót A (kolejność z ustawień Zbierz, limity zasobów i paliwa). Jednorazowo na wejście w krok 2, ręcznych zmian potem nie nadpisuje.
- Test regresji `tests/browser/regress-cargo.mjs` (sztuczny obiekt floty zerujący ładunek w kroku 2, bez ruchu sieciowego). Przyczyna po stronie prawdziwej gry nie została jeszcze potwierdzona na żywym koncie.

## 55.321 – import bazowy
- Rdzeń z załączonego userscriptu, podzielony bez zmian bajtów.
- Deterministyczny build, testy, dokumentacja, szkic wydania GitHub.
- Nowy port Chromium z mostem GM i minimalnym popupem; niepełna zgodność z poprzednim rozszerzeniem.
- Historia funkcjonalna zachowana w `src/core/changelog.js`.
