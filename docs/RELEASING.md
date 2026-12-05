# Scalanie poprawek i wydawanie

## Praca na gałęziach
- Jedna poprawka = jedna gałąź i jeden PR do `develop`. Nowy test regresji UI dodaj jako `tests/browser/regress-<nazwa>.mjs`; `npm run test:browser` uruchamia je wszystkie sam (nie edytuj `package.json`).
- Wersji nie podbijaj w każdej gałęzi. Podbij ją raz, w PR, który ma wejść do `develop` jako wydanie: `npm run bump -- 55.NNN "Tytuł wpisu"` (ustawia `@version`, `SCRIPT_VERSION`, `package.json`, `package-lock.json` i dodaje zalążek w `CHANGELOG.md`). Wpisy do `CHANGELOG.md` dopisuj wolno w każdej gałęzi: `.gitattributes` scala ten plik metodą `union`, więc równoległe wpisy nie kolidują.
- Wiele gałęzi naraz scalaj do jednej gałęzi integracyjnej (`git merge --no-ff` po kolei), a przed PR uruchom `npm test`, `npm run build:all` i `npm run test:browser`.

## Wydanie
1. PR do `develop` ze zmianą wersji przechodzi CI i zostaje scalony.
2. Workflow **Release** (po pushu do `develop`) sprawdza, czy wydanie `vX.Y` już istnieje. Jeśli nie, uruchamia testy i `npm run release`, **publikuje** wydanie (tag tworzy `gh release create`) z plikami: `OGame-MultiTool.user.js` (pełny, adresy GitHub), `OGame-MultiTool.greasyfork.user.js` (bez komentarzy, mieści się w limicie Greasy Fork), `OGame-MultiTool.meta.js`, `OGame-MultiTool-extension.zip`.
3. Ten sam workflow wrzuca plik na gałąź `greasyfork` (`OGame-MultiTool.user.js`); push uruchamia webhook Greasy Fork, który pobiera `https://raw.githubusercontent.com/Kw4s1990/OGame-MultiTool/greasyfork/OGame-MultiTool.user.js`. Gałąź można odtworzyć ręcznie: Actions → Release → Run workflow.
Uwaga: nie scalaj do `develop` zmiany bez bumpu wersji, jeśli nie chcesz wydania; z kolei bump = wydanie od razu.

## Gdzie co trafia
| Odbiorca | Plik | Skąd |
|---|---|---|
| Tampermonkey (GitHub) | `OGame-MultiTool.user.js` | zasób wydania, `…/releases/latest/download/` |
| Greasy Fork | `OGame-MultiTool.greasyfork.user.js` | zasób wydania, webhook *release* |
| Chrome / Edge / Brave | `OGame-MultiTool-extension.zip` | zasób wydania |

## Uwagi
- Tag przy ręcznym wydaniu: `git tag -a vX.Y <sha> -m "…" && git push origin vX.Y` (workflow rozpozna istniejące wydanie i nic nie zrobi).
- Sesje Claude Code w chmurze nie mogą pushować tagów ani zmieniać ustawień Greasy Fork/webhooków, dlatego wydanie jest automatyczne po scaleniu do `develop`.
- Limit Greasy Fork: 2 097 152 znaków; wariant GF kończy build błędem po jego przekroczeniu.
