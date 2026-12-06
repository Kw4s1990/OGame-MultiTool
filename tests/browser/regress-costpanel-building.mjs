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
    const d0 = (await need(page))[0]; assert.notEqual(d0[0], d0[1], 'pierwsza kolumna = koszt OBECNEGO poziomu, różny od kosztu następnego: ' + JSON.stringify(d0));   // [55.333]
    await page.click('.ogc-act i[data-a="prev"]'); await page.waitForTimeout(200); assert.equal((await need(page))[0][0], d0[0], 'jeden krok „<” pokazuje ten sam koszt obecnego poziomu');
    await page.click('.ogc-act i[data-a="prev"]'); await page.waitForTimeout(200);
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
  // wąski panel (przycisk „Wystartuj z AM” / „Ulepsz” ogranicza szerokość do ok. 221 px): chipy stopki zawijają się i nie wystają, także bez ostrzeżenia
  { const body = '<style>#technologydetails .sprite_large{position:absolute!important;left:0;top:0;float:none!important}#technologydetails .information{margin-left:215px}</style>' + html(true).replace('width:420px', 'width:640px').replace('<div class="information">', '<div class="information" style="height:120px">').replace('</div></div></div>', '</div></div><div class="description" style="position:absolute;left:190px;right:0;top:175px;height:60px">Opis budynku</div></div>');
    const { page } = await open('facilities', body); await page.waitForSelector('#ogc-cp'); await page.waitForTimeout(300);
    await page.evaluate(() => { const p = document.getElementById('ogc-cp').getBoundingClientRect(), w = document.createElement('div'); w.className = 'build-it_wrap'; w.style.cssText = 'position:absolute;top:' + (p.top - 8) + 'px;left:' + (p.left + 221 + 6) + 'px;width:90px;height:60px'; document.getElementById('technologydetails').appendChild(w); });
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => { const p = document.getElementById('ogc-cp').getBoundingClientRect(); return { w: Math.round(p.width), pr: p.right, chips: [...document.querySelectorAll('#ogc-cp .f > *')].map(c => c.getBoundingClientRect().right) }; });
    assert.ok(m.w < 240 && m.chips.length >= 3 && m.chips.every(r => r <= m.pr + 0.5), 'wąski panel: chipy stopki mieszczą się: ' + JSON.stringify(m)); await page.close(); }
  // bardzo niskie okno szczegółów (Forma życia → Badania: nad panelem są linie gry, opis zaczyna się tuż pod): najciaśniejszy tryb cmp3 zmieści panel nad opisem
  { const body = '<style>#technologydetails .sprite_large{position:absolute!important;left:0;top:0;float:none!important}#technologydetails .information{margin-left:215px}</style>' + html(true).replace('width:420px', 'width:640px').replace('<div class="information">', '<div class="information" style="height:120px">').replace('</div></div></div>', '</div></div><div class="description" style="position:absolute;left:190px;right:0;top:2000px;height:60px">Opis budynku</div></div>');
    const { page } = await open('facilities', body); await page.waitForSelector('#ogc-cp'); await page.waitForTimeout(300);
    await page.evaluate(() => { const p = document.getElementById('ogc-cp').getBoundingClientRect(), w = document.getElementById('technologydetails_wrapper').getBoundingClientRect(); document.querySelector('#technologydetails .description').style.top = Math.round(p.top - w.top + 105) + 'px'; document.getElementById('technologydetails').appendChild(document.createElement('i')); });
    await page.waitForTimeout(600);
    const m = await page.evaluate(() => ({ cls: document.getElementById('ogc-cp').className, pb: document.getElementById('ogc-cp').getBoundingClientRect().bottom, dt: document.querySelector('#technologydetails .description').getBoundingClientRect().top }));
    assert.ok(m.pb <= m.dt + 0.5 && /cmp3/.test(m.cls), 'niskie okno: panel (cmp3) kończy się nad opisem: ' + JSON.stringify(m)); await page.close(); }
  // Forma życia → Badania: linie gry „Czas badania / Populacja / Przeprowadzenie możliwe za” (ul bez klasy narrow) są ukryte, bo czas i „kiedy stać” są w stopce tabelki
  { const body = html(true).replace('<ul class="narrow">', '<ul class="">').replace('</ul><div class="costs">', '<li class="required_population"><strong>Populacja:</strong> <span class="value">448m</span></li><li class="possible_build_start"><strong>Przeprowadzenie możliwe za:</strong> <time class="value">1t 5d 22g</time></li></ul><div class="costs">');
    const { page } = await open('lfresearch', body); await page.waitForSelector('#ogc-cp'); await page.waitForTimeout(400);
    const vis = await page.evaluate(() => [...document.querySelectorAll('#technologydetails .information li.build_duration, #technologydetails .information li.required_population, #technologydetails .information li.possible_build_start')].map(l => l.getBoundingClientRect().height > 0));
    assert.deepEqual(vis, [false, false, false], 'linie gry nad tabelką są schowane: ' + JSON.stringify(vis));
    assert.match(await page.evaluate(() => document.querySelector('#ogc-cp .f').textContent), /2min\. 29sek\./, 'czas budowy zostaje w stopce tabelki'); await page.close(); }
  console.log('Cost panel building regression passed; no real OGame traffic.');
} finally { await browser.close(); }
