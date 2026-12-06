// Po udanej wysyłce floty stan surowców w panelu planet (planeta i księżyc) spada o ładunek ORAZ o zużyte paliwo; sztuczny jQuery i fleetDispatcher, cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor, FLEET1 } from './fixture.mjs';
const FD = t => `<script>
${t === 'moon' ? "document.querySelector('meta[name=\"ogame-planet-type\"]').content='moon';" : ''}
(function(){ const h = {}; const jq = function(){ return { on(ev, fn){ (h[ev] = h[ev] || []).push(fn); } }; }; window.jQuery = window.$ = jq; window.__fire = (ev, ...a) => (h[ev] || []).forEach(f => f({}, ...a)); })();
window.fleetDispatcher = { currentPage:'fleet2', shipsOnPlanet:[{id:203,number:100}], shipsToSend:[{id:203,number:100}], fleetHelper:{shipsData:{203:{cargoCapacity:25000}}}, metalOnPlanet:1000, crystalOnPlanet:0, deuteriumOnPlanet:9000, cargoMetal:0, cargoCrystal:0, cargoDeuterium:500, getConsumption(){ return 800; }, refresh(){} };
</script>`;
for (const type of ['planet', 'moon']) {
  const key = type === 'moon' ? '[1:2:3]m' : '[1:2:3]';
  const { page, errors } = await open('fleetdispatch', FLEET1 + FD(type), { ogc_planet_resources: JSON.stringify({ [key]: { m: 1000, c: 0, d: 9000, ts: 1 } }) });
  try {
    await page.waitForTimeout(1500);
    const sent = await page.evaluate(() => { __fire('ajaxSend', { }, { url: 'index.php?action=sendFleet' }); const x = { responseText: '{"success":true}' }; __fire('ajaxSuccess', x, { url: 'index.php?action=sendFleet', data: 'galaxy=1&system=2&position=9&metal=0&crystal=0&deuterium=500' }); return JSON.parse(localStorage.getItem('ogc_planet_resources')); });
    const conso = await page.evaluate(() => JSON.parse(localStorage.getItem('ogc_expe_conso') || '{}'));
    assert.equal(Object.values(conso).reduce((a, b) => a + b, 0), 800, type + ': paliwo lotu zapisane do statystyk (800), jest ' + JSON.stringify(conso));
    assert.equal(sent[key].d, 9000 - 500 - 800, type + ': deuter = zapas − ładunek (500) − paliwo (800), jest ' + sent[key].d);
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
{   // planeta bez zapisu zasobów: paliwo i tak trafia do statystyk
  const { page, errors } = await open('fleetdispatch', FLEET1 + FD('planet'), {});
  try {
    await page.waitForTimeout(1500);
    const conso = await page.evaluate(() => { __fire('ajaxSend', { }, { url: 'index.php?action=sendFleet' }); __fire('ajaxSuccess', { responseText: '{"success":true}' }, { url: 'index.php?action=sendFleet', data: 'galaxy=1&system=2&position=9&metal=0&crystal=0&deuterium=500' }); return JSON.parse(localStorage.getItem('ogc_expe_conso') || '{}'); });
    assert.equal(Object.values(conso).reduce((a, b) => a + b, 0), 800, 'bez zapisu planety: paliwo 800, jest ' + JSON.stringify(conso));
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
}
console.log('Sent fuel regression passed; no real OGame traffic.'); await browser.close();
