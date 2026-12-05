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
- Wydania są w pełni automatyczne: bump wersji scalony do `develop` → workflow Release (testy, `npm run release`) publikuje wydanie `vX.Y` z 4 plikami i aktualizuje gałąź `greasyfork` (`OGame-MultiTool.user.js`) → push uruchamia webhook → Greasy Fork pobiera plik. Bez bumpu wersji nic się nie wydaje; bump = wydanie od razu, bez szkicu. Nie twórz tagów, wydań ani gałęzi `greasyfork` ręcznie i nie commituj do niej.
- Adres synchronizacji w Admin skryptu na Greasy Fork: `https://raw.githubusercontent.com/Kw4s1990/OGame-MultiTool/greasyfork/OGame-MultiTool.user.js`; webhook repo ma zdarzenia Pushes (i Releases). Odtworzenie gałęzi bez nowego wydania: `gh api repos/Kw4s1990/OGame-MultiTool/actions/workflows/release.yml/dispatches -f ref=develop`.
- Przed wydaniem Greasy Fork pilnuj limitu 2 097 152 znaków (`tests/greasyfork.test.mjs`); nowy duży moduł wymaga sprawdzenia rozmiaru wariantu `--greasyfork`.
- Test A1 rozszerzenia w prawdziwym Chrome (MV3) nie jest zautomatyzowany; zip rozszerzenia z wydania testuje użytkownik ręcznie.
