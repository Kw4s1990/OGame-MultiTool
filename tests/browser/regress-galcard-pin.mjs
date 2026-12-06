// Karta gracza w galaktyce: przycisk 📌 przypina kartę (nie znika po zjechaniu myszą ani po najechaniu na innego gracza), da się ją przesuwać; odpięcie wraca do zachowania „po najechaniu”. Cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor } from './fixture.mjs';
const BODY = '<div id="galaxyContent"><div class="ctContentRow"><span class="cellPlayerName"><span class="playerName" rel="player7">Gracz Jeden</span></span></div><div class="ctContentRow"><span class="cellPlayerName"><span class="playerName" rel="player8">Gracz Dwa</span></span></div></div>';
try {
  const { page, errors } = await open('galaxy', BODY); assert.ok(await waitFor(() => page.evaluate(() => !!(window.OGC_App && OGC_App.GalCard))), 'GalCard niedostępny'); await page.waitForTimeout(600);
  const card = () => page.evaluate(() => { const c = document.getElementById('ogc-card'); return c ? { cur: OGC_App.GalCard._cur, pinned: c.classList.contains('pinned'), left: Math.round(c.getBoundingClientRect().left), top: Math.round(c.getBoundingClientRect().top) } : null; });
  await page.evaluate(() => { OGC_App.GalCard.data = () => Promise.resolve(null); OGC_App.GalCard.open(document.querySelector('[rel="player7"]')); });
  assert.ok(await waitFor(() => page.evaluate(() => !!document.querySelector('#ogc-card .pin')), 3000), 'przycisk 📌 na karcie');
  await page.click('#ogc-card .pin'); assert.equal((await card()).pinned, true, 'karta przypięta');
  await page.evaluate(() => { OGC_App.GalCard.close(0); }); await page.waitForTimeout(400); assert.ok(await card(), 'przypięta karta nie znika po zjechaniu myszą');
  await page.evaluate(() => { OGC_App.GalCard.open(document.querySelector('[rel="player8"]')); }); await page.waitForTimeout(300); assert.equal((await card()).cur, '7', 'najechanie na innego gracza nie podmienia przypiętej karty');
  const b = await card(); await page.mouse.move(b.left + 190, b.top + 12); await page.mouse.down(); await page.mouse.move(b.left + 290, b.top + 112, { steps: 5 }); await page.mouse.up();
  const a = await card(); assert.ok(Math.abs(a.left - b.left - 100) <= 2 && Math.abs(a.top - b.top - 100) <= 2, 'kartę da się przesunąć: ' + JSON.stringify({ b, a }));
  await page.click('#ogc-card .pin'); assert.ok(await waitFor(async () => !(await card()), 3000), 'po odpięciu karta znika jak zwykle');
  assert.deepEqual(errors, []); await page.close();
  console.log('Galaxy card pin regression passed; no real OGame traffic.');
} finally { await browser.close(); }
