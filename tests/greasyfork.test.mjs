import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
import { toGreasyFork, GF_LIMIT } from '../tools/greasyfork.mjs';
const root = new URL('../', import.meta.url);
const order = JSON.parse(fs.readFileSync(new URL('src/order.json', root)));
const src = Buffer.concat(order.map(p => fs.readFileSync(new URL(p, root)))).toString('utf8');
const META = /\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==\r?\n/;
test('wariant Greasy Fork mieści się w limicie znaków i ma nietknięty nagłówek', async () => {
  const gf = await toGreasyFork(src);
  assert.ok(gf.length <= GF_LIMIT, `${gf.length} znaków > limit ${GF_LIMIT}`);
  assert.equal(META.exec(gf)[0], META.exec(src)[0].replace(/\r\n/g, '\n'), 'blok ==UserScript== bez zmian (adresy aktualizacji Greasy Fork zostają)');
  assert.ok(gf.length < src.length, 'wariant jest mniejszy od pełnego źródła');
  new vm.Script(gf);   // poprawna składnia
  assert.ok(!/\n\s*\/\/ \[55\./.test(gf.slice(META.exec(gf)[0].length)), 'komentarze zniknęły');
});
test('minifikacja nie zmienia nazw: te same klucze storage, ID DOM i identyfikatory modułów', async () => {
  const gf = await toGreasyFork(src), body = src.slice(META.exec(src).index + META.exec(src)[0].length);
  const lits = (t, re) => new Set([...t.matchAll(re)].map(m => m[1]));
  for (const re of [/['"](ogc_[a-z0-9_]+)['"]/g, /['"](ogc-[a-z0-9_-]+)['"]/g, /\b(App\.[A-Z][A-Za-z]+)\b/g]) {
    const a = lits(body, re), b = lits(gf, re); assert.ok(a.size > 20, 'wzorzec znajduje elementy');
    for (const x of a) assert.ok(b.has(x), 'zachowane: ' + x);
  }
});
test('moduł Anomalie został usunięty ze źródeł', () => {
  assert.ok(!order.includes('src/features/anom.js')); assert.ok(!fs.existsSync(new URL('src/features/anom.js', root)));
  assert.ok(!/App\.Features\.Anom\b/.test(src), 'brak odwołań do App.Features.Anom');
});
