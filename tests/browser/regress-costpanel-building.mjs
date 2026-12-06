// Tabelka kosztów: budynek w budowie (jak OGLight: „16 → 17” + znacznik „w budowie”) i strzałka „<” z kosztami niższych poziomów.
import assert from 'node:assert/strict'; import { browser, open, waitFor } from './fixture.mjs'; import { page as html } from './fixture-costpanel-building.mjs';
const hdr = p => p.evaluate(() => [...document.querySelectorAll('#ogc-cp .h .hc')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));
const need = p => p.evaluate(() => [...document.querySelectorAll('#ogc-cp .r:not(.msu)')].map(r => [...r.querySelectorAll('.c')].map(c => c.textContent.trim())));
const bld = p => p.evaluate(() => !!document.querySelector('#ogc-cp .bld'));
try {
  { const { page, errors } = await open('facilities', html(true)); assert.ok(await waitFor(() => page.evaluate(() => !!document.getElementById('ogc-cp'))), 'panel kosztów się nie pojawił'); await page.waitForTimeout(300);
    const h = await hdr(page); assert.equal(h[0], '17'); assert.match(h[1], /^16\s+17$/, 'w budowie: bieżący 16, następny 17');
    assert.equal(await bld(page), true, 'znacznik „w budowie”');
    // strzałka „<” (2×): koszt poziomu 15 w lewym kafelku, kolumna „16 → 15” = zera (poniesione)
    for (let i = 0; i < 2; i++) { await page.click('.ogc-act i[data-a="prev"]'); await page.waitForTimeout(200); }
    const h2 = await hdr(page); assert.equal(h2[0], '15', 'po „<” kolumna pokazuje poziom 15'); assert.match(h2[1], /^16\s+15$/);
    const n = (await need(page))[0]; assert.match(n[0], /^6,55/, 'poziom 15 kosztował 6,55M metalu'); assert.equal(n[1], '0', 'kolumna poniesionych kosztów = 0'); assert.equal(await page.evaluate(() => !!document.querySelector('#ogc-cp .r .c.ok')), true, 'znaczek ✓ (nic nie brakuje)');
    assert.deepEqual(errors, []); await page.close(); }
  { const { page } = await open('facilities', html(false)); await page.waitForSelector('#ogc-cp'); await page.waitForTimeout(300);
    const h = await hdr(page); assert.equal(h[0], '16'); assert.match(h[1], /^15\s+16$/); assert.equal(await bld(page), false, 'bez budowy brak znacznika'); await page.close(); }
  console.log('Cost panel building regression passed; no real OGame traffic.');
} finally { await browser.close(); }
