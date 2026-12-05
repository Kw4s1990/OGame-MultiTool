// Podbija wersję we wszystkich miejscach naraz: @version i SCRIPT_VERSION (bootstrap.js), package.json (X.0),
// package-lock.json oraz zalążek wpisu w CHANGELOG.md. Użycie: node tools/bump-version.mjs 55.328 ["Tytuł wpisu"] [--dry-run]
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2), dry = args.includes('--dry-run'), rest = args.filter(a => a !== '--dry-run');
const v = rest[0], title = rest[1] || 'TODO opis zmian';
if (!/^\d+\.\d+$/.test(v || '')) { console.error('Użycie: node tools/bump-version.mjs 55.328 ["Tytuł"] [--dry-run]'); process.exit(2); }
const root = fileURLToPath(new URL('../', import.meta.url));
const edit = (rel, fn) => { const p = root + rel, raw = fs.readFileSync(p, 'utf8'), out = fn(raw); if (out === raw) { console.log('bez zmian: ' + rel); return; } console.log((dry ? '[dry-run] ' : '') + 'zmieniono: ' + rel); if (!dry) fs.writeFileSync(p, out); };
const once = (raw, re, rep, what) => { if (!re.test(raw)) throw Error('Nie znaleziono: ' + what); return raw.replace(re, rep); };
edit('src/core/bootstrap.js', r => { r = once(r, /^(\/\/ @version\s+)[^\s]+/m, '$1' + v, '@version'); return once(r, /(GM_info\.script\.version : ')[^']+(')/, '$1' + v + '$2', 'SCRIPT_VERSION'); });
edit('package.json', r => once(r, /("version": ")[^"]+(")/, '$1' + v + '.0$2', 'package.json version'));
edit('package-lock.json', r => { let n = 0; return r.replace(/("version": ")\d+\.\d+\.0(")/g, (m, a, b) => (n++ < 2 ? a + v + '.0' + b : m)); });
edit('CHANGELOG.md', r => { if (new RegExp('^## ' + v.replace('.', '\\.') + '\\b', 'm').test(r)) return r; const nl = r.includes('\r\n') ? '\r\n' : '\n'; return r.replace(/^# Changelog\r?\n/, '# Changelog' + nl + nl + '## ' + v + ' – ' + title + nl + '- ' + nl); });
