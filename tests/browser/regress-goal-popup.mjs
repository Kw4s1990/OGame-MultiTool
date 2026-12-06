// Ikonka 🎯 przy planecie na liście planet: klik otwiera małe okienko „Wyślij braki / Wyślij całość” zamiast przewijać główne okno do celu. Cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor } from './fixture.mjs';
const goals = [{ m: 1000, c: 0, d: 0, preset: 'custom', lF: 1, lT: 2, multiplier: 1, name: 'Cel A', planet: '[1:2:9]' }];
const res = { '[1:2:3]': { m: 5000, c: 0, d: 0, ts: Date.now(), name: 'Dawca' }, '[1:2:9]': { m: 0, c: 0, d: 0, ts: Date.now(), name: 'Cel' } };
try {
  const { page, errors } = await open('overview', '<div id="x"></div>', { ogc_goals: JSON.stringify(goals), ogc_planet_resources: JSON.stringify(res) });
  assert.ok(await waitFor(() => page.evaluate(() => !!(window.OGC_App && OGC_App.GoalPlus))), 'GoalPlus niedostępny'); await page.waitForTimeout(800);
  await page.evaluate(() => { document.getElementById('planetList').innerHTML = '<div class="smallplanet" id="planet-9"><a class="planetlink"><span class="planet-name">Cel</span><span class="planet-koords">[1:2:9]</span></a></div>'; const GP = OGC_App.GoalPlus; window.__f = []; GP.startFill = o => window.__f.push(o); GP.decoratePlanetList(); });
  assert.ok(await waitFor(() => page.evaluate(() => !!document.querySelector('#planetList .ogc-gpb')), 3000), 'ikonka 🎯 przy planecie');
  await page.evaluate(() => { window.__sel = 0; const GP = OGC_App.GoalPlus, o = GP.selectP.bind(GP); GP.selectP = (...a) => { window.__sel++; return o(...a); }; });
  await page.click('#planetList .ogc-gpb');
  assert.ok(await waitFor(() => page.evaluate(() => !!document.querySelector('.ogc-gp-pop')), 3000), 'klik w 🎯 otwiera okienko');
  assert.equal(await page.evaluate(() => window.__sel), 0, 'klik nie przewija głównego okna do celu');
  const t = await page.evaluate(() => document.querySelector('.ogc-gp-pop').textContent); assert.match(t, /Wyślij całość/); assert.match(t, /Wyślij braki/);
  await page.click('.ogc-gp-pop .ogc-gp-fill[data-kind="all"]');
  assert.ok(await waitFor(() => page.evaluate(() => window.__f.length === 1), 3000), 'Wyślij całość uruchamia wysyłkę'); const f = await page.evaluate(() => window.__f[0]);
  assert.equal(f.to, '[1:2:9]'); assert.equal(f.from, '[1:2:3]'); assert.equal(f.m, 1000);
  assert.ok(await waitFor(() => page.evaluate(() => !document.querySelector('.ogc-gp-pop')), 2000), 'okienko znika po wyborze');
  await page.waitForTimeout(700); await page.click('#planetList .ogc-gpb'); await page.waitForSelector('.ogc-gp-pop'); await page.waitForTimeout(100); await page.mouse.click(5, 300);
  assert.ok(await waitFor(() => page.evaluate(() => !document.querySelector('.ogc-gp-pop')), 2000), 'klik poza okienkiem je zamyka');
  assert.deepEqual(errors, []); await page.close();
  console.log('Goal popup regression passed; no real OGame traffic.');
} finally { await browser.close(); }
