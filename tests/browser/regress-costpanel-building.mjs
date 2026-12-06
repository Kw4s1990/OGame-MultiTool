// Tabelka kosztów: budynek w budowie (jak OGLight: „16 → 17” + znacznik „w budowie”) i strzałka „<” z kosztami niższych poziomów.
import assert from 'node:assert/strict'; import { browser, open, waitFor } from './fixture.mjs'; import { page as html } from './fixture-costpanel-building.mjs';
const hdr = p => p.evaluate(() => [...document.querySelectorAll('#ogc-cp .h .hc')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));
const need = p => p.evaluate(() => [...document.querySelectorAll('#ogc-cp .r:not(.msu)')].map(r => [...r.querySelectorAll('.c')].map(c => c.textContent.trim())));
const bld = p => p.evaluate(() => !!document.querySelector('#ogc-cp .bld'));
try {
  { const { page, errors } = await open('facilities', html(true)); assert.ok(await waitFor(() => page.evaluate(() => !!document.getElementById('ogc-cp'))), 'panel kosztów się nie pojawił'); await page.waitForTimeout(300);
    const h = await hdr(page); assert.equal(h[0], '16', 'pierwsza kolumna = aktualny poziom (w budowie 16)'); assert.match(h[1], /^16\s+17$/, 'w budowie: bieżący 16, następny 17');
    assert.equal(await bld(page), true, 'znacznik „w budowie”');
    // strzałka „<” (2×): koszt poziomu 15 w lewym kafelku, kolumna „16 → 15” = zera (poniesione)
    for (let i = 0; i < 2; i++) { await page.click('.ogc-act i[data-a="prev"]'); await page.waitForTimeout(200); }
    const h2 = await hdr(page); assert.equal(h2[0], '15', 'po „<” kolumna pokazuje poziom 15'); assert.match(h2[1], /^16\s+15$/);
    const n = (await need(page))[0]; assert.match(n[0], /^6,55/, 'poziom 15 kosztował 6,55M metalu'); assert.equal(n[1], '0', 'kolumna poniesionych kosztów = 0'); assert.equal(await page.evaluate(() => !!document.querySelector('#ogc-cp .r .c.ok')), true, 'znaczek ✓ (nic nie brakuje)');
    assert.deepEqual(errors, []); await page.close(); }
  { const { page } = await open('facilities', html(false)); await page.waitForSelector('#ogc-cp'); await page.waitForTimeout(300);
    const h = await hdr(page); assert.equal(h[0], '15', 'pierwsza kolumna = aktualny poziom 15'); assert.match(h[1], /^15\s+16$/); assert.equal(await bld(page), false, 'bez budowy brak znacznika'); await page.close(); }
  // stopka z ostrzeżeniem „magazyn za mały” (4 chipy) zawija się do drugiego rzędu w panelu i nie wystaje ani nie wchodzi pod blok opisu
  { const seed = { ogc_planet_resources: JSON.stringify({ '[1:2:3]': { prodM: 1000, prodC: 1000, prodD: 1000, cap: { m: 1e6, c: 1e6, d: 1e6 } } }) };
    const body = '<style>#technologydetails .sprite_large{position:absolute!important;left:0;top:0;float:none!important}#technologydetails .information{margin-left:215px}</style>' + html(true).replace('width:420px', 'width:640px').replace('<div class="information">', '<div class="information" style="height:120px">') .replace('</div></div></div>', '</div></div><div class="description" style="position:absolute;left:190px;right:0;top:175px;height:60px">Opis budynku</div></div>');
    const { page } = await open('facilities', body, seed); await page.waitForSelector('#ogc-cp .f .w', { timeout: 6000 }); await page.waitForTimeout(400);
    const m = await page.evaluate(() => { const p = document.getElementById('ogc-cp').getBoundingClientRect(), d = document.querySelector('#technologydetails .description').getBoundingClientRect(); return { pr: p.right, pb: p.bottom, dt: d.top, chips: [...document.querySelectorAll('#ogc-cp .f > *')].map(c => { const r = c.getBoundingClientRect(); return [r.right, r.bottom]; }) }; });
    assert.ok(m.chips.length >= 3 && m.chips.every(c => c[0] <= m.pr + 0.5), 'chipy stopki mieszczą się w szerokości panelu: ' + JSON.stringify(m));
    assert.ok(m.pb <= m.dt + 0.5, 'panel kończy się nad blokiem opisu: ' + JSON.stringify(m)); await page.close(); }
  console.log('Cost panel building regression passed; no real OGame traffic.');
} finally { await browser.close(); }
