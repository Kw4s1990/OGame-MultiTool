# Instrukcje dla Codexa

- Pracuj na właściwej gałęzi; jeden problem na PR. Nie commituj, nie pushuj ani nie publikuj bez zgody.
- Wybierz właściwy skill z `.agents/skills/`; zacznij od `docs/MODULE-MAP.md`. Czytaj README, ARCHITECTURE, SECURITY, ROADMAP i src/order.json w zakresie potrzebnym do zadania.
- Szukaj symboli i czytaj krótkie zakresy. Nie skanuj baseline/, dist/, node_modules/ ani extension/dist/ bez potrzeby. Edytuj src/, nie wygenerowany kod. Fragmenty współdzielą zakres; nie zmieniaj kolejności bez analizy.
- Zachowuj wygląd, zachowanie, klucze storage, DOM IDs, kontrakty API i obsługę telefonów, chyba że zadanie wymaga zmiany.
- Najpierw regresja, potem minimalna poprawka. Uruchom npm test i npm run test:browser; build:all dla obu dystrybucji. Baseline to kontrola importu, nie oczekuj identyczności po celowej zmianie.
- Wersjonowanie: @version, SCRIPT_VERSION, package.json, CHANGELOG.
- Bez automatyzacji gry, żądań zmieniających stan gry i testów na żywym koncie bez zgody. Nie loguj ani nie publikuj sekretów i danych konta.
- Raport po polsku: pliki, wykonane testy, ograniczenia i ryzyka. RTK opcjonalnie; pełne wyniki gdy kompresja ukrywa istotne informacje.
