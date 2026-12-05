// Zbierz / skrót „q”: po przejściu do kroku 2 floty ładunek nie może zostać pusty.
// Sztuczny obiekt fleetDispatcher zeruje ładunek przy wejściu w krok 2 (najgorszy przypadek); cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor, FLEET1 } from './fixture.mjs';
const FD = `<script>
window.fleetDispatcher = { currentPage:'fleet1', shipsOnPlanet:[{id:203,number:12804}], shipsToSend:[], fleetHelper:{shipsData:{203:{cargoCapacity:25000}}},
  metalOnPlanet:300000000, crystalOnPlanet:100000000, deuteriumOnPlanet:50000000, foodOnPlanet:0, cargoMetal:0, cargoCrystal:0, cargoDeuterium:0, cargoFood:0,
  selectShip(id,n){ this.shipsToSend=[{id:+id,number:n}]; }, getFreeCargoSpace(){ const n=(this.shipsToSend[0]||{}).number||0; return Math.max(0, n*25000-this.cargoMetal-this.cargoCrystal-this.cargoDeuterium-this.cargoFood); },
  selectMaxAll(){ for (const [c,o] of [['cargoDeuterium','deuteriumOnPlanet'],['cargoCrystal','crystalOnPlanet'],['cargoMetal','metalOnPlanet']]) this[c]=Math.max(0,Math.min(this[o]-this[c], this.getFreeCargoSpace())); },
  getConsumption(){ return 0; }, refresh(){} };
</script>`;
try {
  const fill = JSON.stringify({ exp: false, escort: 'auto', ts: Date.now(), to: '[1:2:9]', m: 1e15, c: 1e15, d: 1e15, ship: 203, all: true, mission: 3 });
  const { page, errors } = await open('fleetdispatch', FLEET1 + FD, { ogc_fill_dispatch: fill });
  assert.ok(await waitFor(() => page.evaluate(() => fleetDispatcher.shipsToSend.length === 1 && fleetDispatcher.cargoMetal + fleetDispatcher.cargoCrystal + fleetDispatcher.cargoDeuterium > 0)), 'krok 1: statki i ładunek ustawione');
  const want = await page.evaluate(() => fleetDispatcher.shipsToSend[0].number);
  // gra przechodzi do kroku 2 i zeruje ładunek
  await page.evaluate(() => { fleetDispatcher.currentPage = 'fleet2'; fleetDispatcher.cargoMetal = fleetDispatcher.cargoCrystal = fleetDispatcher.cargoDeuterium = 0; });
  assert.ok(await waitFor(() => page.evaluate(() => fleetDispatcher.cargoMetal + fleetDispatcher.cargoCrystal + fleetDispatcher.cargoDeuterium > 0), 4000), 'krok 2: pusty ładunek powinien zostać uzupełniony (statki: ' + want + ')');
  const cargo = await page.evaluate(() => ({ s: fleetDispatcher.shipsToSend[0].number, t: fleetDispatcher.cargoMetal + fleetDispatcher.cargoCrystal + fleetDispatcher.cargoDeuterium }));
  assert.ok(cargo.t <= cargo.s * 25000, 'ładunek nie przekracza pojemności statków');
  // ręcznie wyzerowany ładunek po uzupełnieniu zostaje wyzerowany (uzupełniamy tylko raz na wejście w krok 2)
  await page.evaluate(() => { fleetDispatcher.cargoMetal = fleetDispatcher.cargoCrystal = fleetDispatcher.cargoDeuterium = 0; }); await page.waitForTimeout(1200);
  assert.equal(await page.evaluate(() => fleetDispatcher.cargoMetal + fleetDispatcher.cargoCrystal + fleetDispatcher.cargoDeuterium), 0, 'nie nadpisujemy ręcznych zmian');
  assert.deepEqual(errors, []); await page.close();
  console.log('Cargo regression passed; no real OGame traffic.');
} finally { await browser.close(); }
