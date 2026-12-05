# Instrukcje dla Codexa

- Czytaj README, ARCHITECTURE, SECURITY, ROADMAP i `src/order.json` przed zmianą.
- `baseline/` jest tylko do odczytu. Edytuj `src/`, nigdy wygenerowany `dist/`. Fragmenty dzielą zakres leksykalny; nie sortuj automatycznie kolejności.
- Jeden problem na PR. Nie zmieniaj wyglądu ani zachowania bez wyraźnego zadania. Zachowuj klucze storage, identyfikatory DOM, kontrakty API, obsługę telefonów.
- Najpierw test odtwarzający problem; potem minimalna poprawka i regresja. Uruchom `npm test` i testy przeglądarkowe. Nie deklaruj zaliczenia testów, których nie wykonano.
- Wersjonowanie: @version, SCRIPT_VERSION, package.json (np. 55.322.0), CHANGELOG.
- Nie automatyzuj akcji w grze, nie dodawaj żądań zmieniających stan gry. Testy na fixture/mock, nie na żywym koncie bez zgody.
- Nie loguj haseł, tokenów, kluczy, cookies ani danych konta. Nie dodawaj sekretów do publicznego repo.
- Raport końcowy: zmienione pliki, testy wykonane, ograniczenia i ryzyka.
