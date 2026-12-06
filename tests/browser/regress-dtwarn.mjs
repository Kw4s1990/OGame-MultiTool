// Krok 1 floty: pole DT robi się czerwone, gdy zaznaczone statki nie uniosą wszystkich surowców z planety (po limiterze). Sztuczny fleetDispatcher, cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor, FLEET1 } from './fixture.mjs';
const FD = `<script>
window.fleetDispatcher = { currentPage:'fleet1', shipsOnPlanet:[{id:203,number:12804}], shipsToSend:[], fleetHelper:{shipsData:{203:{cargoCapacity:25000}}},
  metalOnPlanet:300000000, crystalOnPlanet:10000000, deuteriumOnPlanet:5000000, foodOnPlanet:0, cargoMetal:0, cargoCrystal:0, cargoDeuterium:0, cargoFood:0,
  selectShip(id,n){ this.shipsToSend=n>0?[{id:+id,number:n}]:[]; }, getConsumption(){ return 0; }, refresh(){} };
</script>`;
const red = page => page.evaluate(() => document.querySelector('#ship203').classList.contains('ogc-dt-short'));
try {
  const { page, errors } = await open('fleetdispatch', FLEET1 + FD); await page.waitForTimeout(1500);
  assert.equal(await red(page), false, 'nic nie zaznaczono → bez czerwieni');
  await page.evaluate(() => fleetDispatcher.selectShip(203, 100)); assert.ok(await waitFor(() => red(page), 3000), '100 DT nie uniesie 315 mln → pole DT czerwone');
  await page.evaluate(() => fleetDispatcher.selectShip(203, 12804)); assert.ok(await waitFor(async () => !(await red(page)), 3000), '12804 DT unosi wszystko → czerwień znika');
  await page.evaluate(() => fleetDispatcher.selectShip(203, 100)); await waitFor(() => red(page), 3000);   // znów za mało; limiter zostawia 250 mln metalu → do zabrania 65 mln → 2600 DT
  await page.evaluate(() => { localStorage.setItem('ogc_limiters', JSON.stringify({ planet: { m: 250000000, s: {} }, moon: { s: {} } })); fleetDispatcher.selectShip(203, 2600); });
  assert.ok(await waitFor(async () => !(await red(page)), 3000), 'po limiterze 2600 DT wystarcza → bez czerwieni');
  assert.deepEqual(errors, []); await page.close();
  console.log('DT warning regression passed; no real OGame traffic.');
} finally { await browser.close(); }
