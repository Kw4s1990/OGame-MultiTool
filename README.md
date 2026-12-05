# OGame-MultiTool

Nowe repozytorium publiczne – punkt startowy 55.321. Wersja źródłowa jest podzielona na 63 fragmentów według odpowiedzialności, ale nadal zachowuje jeden wspólny zakres JavaScript. Nie jest to jeszcze migracja do ESM.

## Start
Wymagany Node.js 20+ i Git.

```powershell
npm install
npm run build:all
npm test
npm run test:baseline
npx playwright install chromium
npm run test:browser
```

- Tampermonkey: `dist/OGame-MultiTool.user.js`. Build lokalny zachowuje stare adresy aktualizacji; do niezależnego wydania użyj `npm run release` (adresy nowego GitHuba). Nie instaluj obu wersji naraz.
- Chrome/Edge/Brave: `chrome://extensions` → tryb dewelopera → załaduj rozpakowane → `extension/dist/chromium`. To nowy port rdzenia, nie pełna kopia interfejsu poprzedniego rozszerzenia. Nie używaj jednocześnie userscriptu i wtyczki.
- `src/order.json` określa kolejność sklejania. Nie uruchamiaj fragmentów osobno.
- `baseline/` jest zamrożonym oryginałem, a `npm run test:baseline` ma przechodzić tylko przed pierwszą celową modyfikacją.
- `AGENTS.md` zawiera instrukcje dla Codexa.

## Publikacja
Utwórz puste publiczne repo `Kw4s1990/OGame-MultiTool` w GitHubie (bez README), potem w rozpakowanym katalogu:

```powershell
git init -b main
git add .
git commit -m "Initial import of MultiTool 55.321"
git remote add origin https://github.com/Kw4s1990/OGame-MultiTool.git
git push -u origin main
```

Nie dodawaj danych kont, sekretów, raportów diagnostycznych ani profilu przeglądarki. Wydania z tagów tworzą szkic GitHub Release, do ręcznej akceptacji.

## Greasy Fork
Pełny skrypt przekracza limit Greasy Fork (2 097 152 znaków), dlatego wydanie zawiera wariant bez komentarzy (`npm run build:greasyfork`, plik `OGame-MultiTool.greasyfork.user.js`). Synchronizacja przez webhook typu *release*: w repo Settings → Webhooks dodaj webhook z adresem i secretem ze strony Greasy Fork (JSON, zdarzenie **Releases**), a w Admin skryptu ustaw adres `https://github.com/Kw4s1990/OGame-MultiTool/releases/latest/download/OGame-MultiTool.greasyfork.user.js`. Workflow tworzy wydanie jako szkic; po „Publish release” Greasy Fork pobiera plik. W opisie skryptu podaj link do tego repo jako źródło czytelnego kodu.

## Dokumentacja
[Architektura](ARCHITECTURE.md) · [Bezpieczeństwo](SECURITY.md) · [Plan migracji](ROADMAP.md) · [Wydawanie](docs/RELEASING.md) · [Testy](docs/TESTING.md).

Licencja MIT zgodna z metadanymi oryginalnego skryptu; zachowano informacje o autorze i wkładzie innych osób.
