# Instrukcje dla Codexa

- Pracuj na właściwej gałęzi; jeden problem na PR. Nie commituj, nie pushuj ani nie publikuj bez zgody.
- Wybierz właściwy skill z `.agents/skills/`; zacznij od `docs/MODULE-MAP.md`. Czytaj README, ARCHITECTURE, SECURITY, ROADMAP i src/order.json w zakresie potrzebnym do zadania.
- Szukaj symboli i czytaj krótkie zakresy. Nie skanuj baseline/, dist/, node_modules/ ani extension/dist/ bez potrzeby. Edytuj src/, nie wygenerowany kod. Fragmenty współdzielą zakres; nie zmieniaj kolejności bez analizy.
- Zachowuj wygląd, zachowanie, klucze storage, DOM IDs, kontrakty API i obsługę telefonów, chyba że zadanie wymaga zmiany.
- Najpierw regresja, potem minimalna poprawka. Uruchom npm test i npm run test:browser; build:all dla obu dystrybucji. Baseline to kontrola importu, nie oczekuj identyczności po celowej zmianie.
- Wersjonowanie: `npm run bump -- 55.NNN "Tytuł"` (@version, SCRIPT_VERSION, package.json, package-lock, CHANGELOG) — raz, w PR wchodzącym do `develop`, nie w każdej gałęzi. Proces wydania: `docs/RELEASING.md`.
- Bez automatyzacji gry, żądań zmieniających stan gry i testów na żywym koncie bez zgody. Nie loguj ani nie publikuj sekretów i danych konta.
- Raport po polsku: pliki, wykonane testy, ograniczenia i ryzyka. RTK opcjonalnie; pełne wyniki gdy kompresja ukrywa istotne informacje.

## Git i wypychanie (płytki klon w sesji w chmurze)
- Klon bywa płytki i śledzi tylko `main`. Przed pracą: `git config remote.origin.fetch '+refs/heads/*:refs/remotes/origin/*'`. Wtedy po pushu powstają odnośniki `origin/<gałąź>` i narzędzia (hooki) widzą gałąź jako wypchniętą.
- Nie używaj `git fetch --depth=1 ...` na gałęziach, nad którymi pracujesz: ucina lokalną historię (kolejne merge kończą się „unrelated histories”). Do pogłębienia: `git fetch --depth=50 origin <gałąź>`; ucięte shallow naprawia się usunięciem wpisu z `.git/shallow`.
- Poprawny push: `git -c push.negotiate=true push -u origin <gałąź>`. O tym, czy push doszedł, decyduje `git ls-remote --heads origin <gałąź>` (ten sam SHA co `git rev-parse HEAD`), a nie komunikat hooka „niewypchnięte commity”. Jeśli `git status -sb` nie pokazuje „ahead”, nic nie pushuj ponownie.
- Brakujący odnośnik bez fetcha: `git update-ref refs/remotes/origin/<gałąź> $(git ls-remote origin <gałąź> | cut -f1)`.
- PR otwieraj przez REST (`gh api repos/<owner>/<repo>/pulls -f title=... -f head=... -f base=... -F body=@plik.md`); `gh pr create` używa GraphQL, który w sesji jest zablokowany.
- Łańcuchy poleceń w testach i pushu rób z `&&`, żeby nieudany test nie kończył się pushem.
- Wygenerowanych plików (`dist/`, `extension/dist/`, zbudowany userscript) nie commituj; do przekazania użytkownikowi buduj je poza repo albo usuń po wysłaniu.
- Konflikty przy scalaniu gałęzi: wersja (`@version`, `SCRIPT_VERSION`, `package.json`, `package-lock.json`) bierz z najnowszej, `CHANGELOG.md` zachowaj oba wpisy (najnowszy na górze), `test:browser` uruchamia `tests/browser/run-all.mjs` (smoke i wszystkie `regress-*.mjs`), więc `package.json` nie wymaga edycji przy nowym teście. Po scaleniu szukaj znaczników konfliktu: `grep -rn '^<<<<<<<' --exclude-dir=node_modules --exclude-dir=.git .`.
- Pliki z CRLF (np. `src/security/sync.js`, `src/features/*.js`) edytuj z zachowaniem końców linii; sprawdzaj `git diff --stat`, czy nie zmieniły się wszystkie linie.
- Tagów wydań ani webhooków Greasy Fork z sesji w chmurze nie da się ustawić: wydanie robi workflow Release po scaleniu do `develop` (szkic do akceptacji).
