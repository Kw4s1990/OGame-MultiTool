// Uruchamia smoke i wszystkie tests/browser/regress-*.mjs po kolei (nowy test wystarczy dodać jako plik regress-*.mjs,
// bez edycji package.json — mniej konfliktów przy scalaniu). Kończy się kodem != 0, gdy cokolwiek padnie.
import { readdirSync } from 'node:fs'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url));
const files = ['smoke.mjs', ...readdirSync(dir).filter(f => /^regress-.+\.mjs$/.test(f)).sort()];
let failed = [];
for (const f of files) { console.log('▶ ' + f); const r = spawnSync(process.execPath, [dir + f], { stdio: 'inherit' }); if (r.status !== 0) failed.push(f); }
if (failed.length) { console.error('Nieudane: ' + failed.join(', ')); process.exit(1); }
console.log('Wszystkie testy przeglądarkowe przeszły (' + files.length + ').');
