# Changelog

## 55.326 – Zbierz / ekspedycje: wejście w inną zakładkę anuluje akcję
- Kolejka Zbierz / ekspedycji (`ogc_gp_chain`) i wypełnianie floty (`ogc_fill_dispatch`) są czyszczone, gdy wczytana strona nie jest stroną floty. Wcześniej akcja czekała do godziny i wznawiała się po powrocie do floty, także po wejściu w np. Obronę.
- Test regresji `tests/browser/regress-chain.mjs` (bez ruchu sieciowego); na stronie floty kolejka nadal działa.

## 55.321 – import bazowy
- Rdzeń z załączonego userscriptu, podzielony bez zmian bajtów.
- Deterministyczny build, testy, dokumentacja, szkic wydania GitHub.
- Nowy port Chromium z mostem GM i minimalnym popupem; niepełna zgodność z poprzednim rozszerzeniem.
- Historia funkcjonalna zachowana w `src/core/changelog.js`.
