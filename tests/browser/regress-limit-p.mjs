// Skrót „P” (flota z ostatniego wysłania) nie może przekroczyć limitu statków (zostaw N na planecie). Sztuczny fleetDispatcher, cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor, FLEET1 } from './fixture.mjs';
const FD = `<script>window.fleetDispatcher = { currentPage:'fleet1', shipsOnPlanet:[{id:203,number:12804}], shipsToSend:[], fleetHelper:{shipsData:{203:{cargoCapacity:25000}}}, metalOnPlanet:1, crystalOnPlanet:0, deuteriumOnPlanet:0, cargoMetal:0, cargoCrystal:0, cargoDeuterium:0, cargoFood:0,
  selectShip(id,n){ this.shipsToSend=n>0?[{id:+id,number:n}]:[]; }, resetShips(){ this.shipsToSend=[]; }, getConsumption(){ return 0; }, refresh(){}, focusSubmitFleet1(){} };</script>`;
const key = (page, k) => page.evaluate(k => document.dispatchEvent(new KeyboardEvent('keydown', { key: k.toLowerCase(), code: 'Key' + k, bubbles: true, cancelable: true })), k);
const prev = { ogc_fleet_prev2: JSON.stringify({ ships: [{ id: 203, number: 12804 }], sp: 0, t: null, m: 0, ts: Date.now() }) };
try {
  { const { page, errors } = await open('fleetdispatch', FLEET1 + FD, Object.assign({ ogc_limiters: JSON.stringify({ planet: { s: { 203: 2200 } }, moon: { s: {} } }) }, prev)); await page.waitForTimeout(1500);
    await key(page, 'P'); assert.ok(await waitFor(() => page.evaluate(() => fleetDispatcher.shipsToSend.length === 1), 3000), 'P zaznaczyło statki');
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ fd: fleetDispatcher.shipsToSend[0].number, input: document.querySelector('#ship203').value })); assert.equal(r.fd, 10604, 'limit 2200: P zaznacza najwyżej 10604, jest ' + JSON.stringify(r));
    assert.deepEqual(errors, []); await page.close(); }
  { const { page } = await open('fleetdispatch', FLEET1 + FD, prev); await page.waitForTimeout(1500);   // bez limitu: wszystkie
    await key(page, 'P'); await waitFor(() => page.evaluate(() => fleetDispatcher.shipsToSend.length === 1), 3000); assert.equal(await page.evaluate(() => fleetDispatcher.shipsToSend[0].number), 12804, 'bez limitu P bierze wszystko'); await page.close(); }
  console.log('Limit with P regression passed; no real OGame traffic.');
} finally { await browser.close(); }
