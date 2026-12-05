# Architektura

## Etap 1 – bezpieczny podział
`src/order.json` jest jedynym źródłem kolejności. Fragmenty mogą zawierać otwarte zakresy, komentarze i kod inicjalizacji; nie są modułami ESM. Build skleja bajty, bez minifikacji.

- `core`: bootstrap, konfiguracja, stan, silnik, logger, diagnostyka.
- `data`: cache, migawka imperium, parser wiadomości, sieć, storage.
- `calculators`: koszt, czas, budżet celów, punkty.
- `features`: logika funkcji (część nadal w dużych blokach).
- `ui`: panele, tabele, mapy, style i okna.
- `security`: istniejący App.Sync (bez zmian protokołu).

## Rozszerzenie
`loader.js` (ISOLATED) ↔ MessageChannel ↔ `main.js` (MAIN) → rdzeń. Loader deleguje sieć do service workera, storage jest zapisywany przez kolejkę workera. Uprawnienia do zewnętrznych hostów ograniczone do wskazanych domen. Prepaint jest wykonywany od document_start, a rdzeń po DOM i załadowaniu GM storage. Popup i odznaka są minimalne; panel boczny, fonty i pełne UI wcześniejszej wtyczki nie zostały przeniesione.

## Docelowo
Wydzielać czyste funkcje do ESM pojedynczymi PR-ami, wprowadzić jawne zależności i testy kontraktów przed zmianą inicjalizacji. Zachować format danych i kompatybilność.
