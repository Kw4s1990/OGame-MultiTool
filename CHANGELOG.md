# Changelog

## 55.323 – Limit statków działa też po kliknięciu liczby statków
- Limiter statków (Limit statków ON) przycinał liczbę do `ilość − limit` tylko po „Zaznacz wszystkie statki”. Teraz robi to także po kliknięciu liczby / obrazka statku, po ręcznym wpisaniu i przy „Dalej”. Przykład: 12 804 DT i limit 2 200 → najwyżej 10 604.
- Test regresji `tests/browser/regress-limiter.mjs` (sztuczna strona floty, bez ruchu sieciowego).

## 55.321 – import bazowy
- Rdzeń z załączonego userscriptu, podzielony bez zmian bajtów.
- Deterministyczny build, testy, dokumentacja, szkic wydania GitHub.
- Nowy port Chromium z mostem GM i minimalnym popupem; niepełna zgodność z poprzednim rozszerzeniem.
- Historia funkcjonalna zachowana w `src/core/changelog.js`.
