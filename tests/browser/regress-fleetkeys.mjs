// Skróty floty: „P” przenosi prędkość na krok 2, „Q” ładuje surowce (z limiterem) po przejściu do kroku 2. Sztuczny fleetDispatcher, cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor, FLEET1 } from './fixture.mjs';
const FD = `<div id="speedPercentage">${[3, 5, 10].map(s => `<span class="step" data-step="${s}" style="display:inline-block;width:20px;height:20px">${s * 10}%</span>`).join('')}</div>
<script>
document.querySelectorAll('#speedPercentage .step').forEach(e => e.addEventListener('click', () => { document.querySelectorAll('#speedPercentage .step').forEach(x => x.classList.remove('selected')); e.classList.add('selected'); }));
document.querySelector('#speedPercentage .step[data-step="10"]').classList.add('selected');
window.fleetDispatcher = { currentPage:'fleet1', shipsOnPlanet:[{id:203,number:12804}], shipsToSend:[], fleetHelper:{shipsData:{203:{cargoCapacity:25000}}},
  metalOnPlanet:300000000, crystalOnPlanet:10000000, deuteriumOnPlanet:5000000, foodOnPlanet:0, cargoMetal:0, cargoCrystal:0, cargoDeuterium:0, cargoFood:0, mission:0, targetPlanet:{galaxy:1,system:2,position:3,type:1},
  selectShip(id,n){ this.shipsToSend=[{id:+id,number:n}]; }, resetShips(){ this.shipsToSend=[]; }, getFreeCargoSpace(){ const n=(this.shipsToSend[0]||{}).number||0; return Math.max(0, n*25000-this.cargoMetal-this.cargoCrystal-this.cargoDeuterium-this.cargoFood); },
  selectMaxAll(){ for (const [c,o] of [['cargoDeuterium','deuteriumOnPlanet'],['cargoCrystal','crystalOnPlanet'],['cargoMetal','metalOnPlanet']]) this[c]=Math.max(0,Math.min(this[o]-this[c], this.getFreeCargoSpace())); },
  getConsumption(){ return 0; }, refresh(){}, focusSubmitFleet1(){} };
</script>`;
const key = (page, k) => page.evaluate(k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k.toLowerCase(), code: 'Key' + k, bubbles: true, cancelable: true })), k);
const toStep2 = page => page.evaluate(() => { fleetDispatcher.currentPage = 'fleet2'; fleetDispatcher.cargoMetal = fleetDispatcher.cargoCrystal = fleetDispatcher.cargoDeuterium = 0; });
try {
  // „P” wciśnięte na kroku 1: prędkość z ostatnio wysłanej floty (30%) ma się ustawić po przejściu do kroku 2
  { const prev = { ogc_fleet_prev2: JSON.stringify({ ships: [{ id: 203, number: 5 }], sp: 3, spPercent: 30, t: null, m: 0, x: 0, ts: Date.now() }) };
    const { page, errors } = await open('fleetdispatch', FLEET1 + FD, prev); await page.waitForTimeout(1500);
    await key(page, 'P'); assert.ok(await waitFor(() => page.evaluate(() => fleetDispatcher.shipsToSend.length === 1)), 'P: statki z ostatniej floty zaznaczone');
    await toStep2(page);
    assert.ok(await waitFor(() => page.evaluate(() => document.querySelector('#speedPercentage .step.selected').dataset.step === '3'), 4000), 'P: po „Dalej” prędkość 30% (krok 3), jest krok ' + await page.evaluate(() => document.querySelector('#speedPercentage .step.selected').dataset.step));
    assert.deepEqual(errors, []); await page.close(); }
  // „Q” na kroku 1: liczba DT z uwzględnieniem limitera (metal: zostaw 250 mln → 50 mln do zabrania), po przejściu do kroku 2 ładunek uzupełniony
  { const lim = { ogc_limiters: JSON.stringify({ planet: { m: 250000000, s: {} }, moon: { s: {} } }) };
    const { page, errors } = await open('fleetdispatch', FLEET1 + FD, lim); await page.waitForTimeout(1500);
    await key(page, 'Q'); assert.ok(await waitFor(() => page.evaluate(() => fleetDispatcher.shipsToSend.length === 1)), 'Q: DT zaznaczone');
    assert.equal(await page.evaluate(() => fleetDispatcher.shipsToSend[0].number), 2600, 'Q: DT na (50+10+5) mln = 2600, bez surowców zostawionych przez limiter');
    await toStep2(page);
    assert.ok(await waitFor(() => page.evaluate(() => fleetDispatcher.cargoMetal + fleetDispatcher.cargoCrystal + fleetDispatcher.cargoDeuterium > 0), 4000), 'Q: po „Dalej” ładunek nie może zostać pusty');
    const c = await page.evaluate(() => ({ m: fleetDispatcher.cargoMetal, c: fleetDispatcher.cargoCrystal, d: fleetDispatcher.cargoDeuterium }));
    assert.deepEqual(c, { m: 50000000, c: 10000000, d: 5000000 }, 'Q: ładunek = wszystkie surowce ponad limit: ' + JSON.stringify(c));
    // Q wciśnięte już na kroku 2: ładunek uzupełnia się od razu
    await page.evaluate(() => { fleetDispatcher.cargoMetal = fleetDispatcher.cargoCrystal = fleetDispatcher.cargoDeuterium = 0; }); await key(page, 'Q');
    assert.ok(await waitFor(() => page.evaluate(() => fleetDispatcher.cargoMetal === 50000000), 3000), 'Q na kroku 2 uzupełnia ładunek');
    assert.deepEqual(errors, []); await page.close(); }
  console.log('Fleet keys regression passed; no real OGame traffic.');
} finally { await browser.close(); }
