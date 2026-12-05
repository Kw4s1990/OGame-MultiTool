# Testy

`npm run build:greasyfork` – wariant dla Greasy Fork (bez komentarzy, limit 2 097 152 znaków); sprawdza go `tests/greasyfork.test.mjs`.
`npm test` – składnia buildów, kompletność manifestu, wersje i podstawowe uprawnienia.
`npm run test:baseline` – porównanie SHA256 i bajtów zamrożonej wersji; celowe późniejsze zmiany mają powodować różnicę.
`npm run test:browser` – syntetyczny smoke na sztucznej stronie, cały ruch sieciowy blokowany, bez konta gry. Nie zastępuje testów pełnych fixture ani rozszerzenia.

Dalsze testy: autoryzacja, konflikty synchronizacji, odtwarzanie starych danych, snapshoty UI, pomiary profilera.
