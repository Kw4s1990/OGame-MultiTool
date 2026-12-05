# Raport importu 55.321

- 63 fragmenty źródłowe, 2 190 354 bajty po złożeniu.
- SHA-256: `9fbc4409153aa73a7687d83ad2dc78906f410bd4ae72e8974b13d1daf9e01672`.
- `npm test`: 4/4 zaliczone (build i składnia, kompletność fragmentów, wersje, podstawowe uprawnienia rozszerzenia).
- `npm run test:baseline`: zaliczony, identyczność bajtowa.
- Próba smoke w Chromium: nawigacja została zablokowana przez politykę środowiska (`ERR_BLOCKED_BY_ADMINISTRATOR`), również dla lokalnego adresu testowego. Wynik nierozstrzygnięty, nie zaliczony.
- Nie testowano konta OGame, backendu synchronizacji ani działania rozszerzenia na żywo. Nie potwierdzono pełnej zgodności rozszerzenia z poprzednim wydaniem. Port nie zawiera panelu bocznego, pełnego popupu ani lokalnych fontów i automatycznego sprawdzania aktualizacji.
- Brak sieci uniemożliwił instalację zależności npm i klonowanie poprzedniego repo. Playwright test JS jest przygotowany, ale nie wykonany. Po pobraniu należy wygenerować i zatwierdzić package-lock.json.
- Brak możliwości utworzenia repo przez aktualne połączenie GitHub. Nie publikowano ani nie zmieniano istniejącego repo.
