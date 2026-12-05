// Tabelka kosztów musi mieścić się w oknie szczegółów (badania mają niskie okno), razem z wierszem MSU i stopką.
import assert from 'node:assert/strict'; import { browser, open, waitFor } from './fixture.mjs';
const li = (k, v) => '<li class="resource ' + k + '" data-value="' + v + '"><span class="cost">' + v + '</span></li>';
const details = h => '<span id="resources_metal" data-raw="900000000"></span><span id="resources_crystal" data-raw="500000000"></span><span id="resources_deuterium" data-raw="100000000"></span>'
  + '<div id="technologydetails_wrapper" style="position:relative;width:420px;height:' + h + 'px;overflow:hidden"><div id="technologydetails" data-technology-id="115"><div class="information"><span class="level" data-value="21">21</span>'
  + '<div class="costs"><ul>' + li('metal', 419000000) + li('crystal', 629000000) + li('deuterium', 0) + '</ul></div><ul class="narrow"><li class="build_duration"><time>19g 50min. 36sek.</time></li><li class="additional_energy_consumption"><span class="value">-6,5k</span></li></ul></div></div></div>';
try {
  for (const h of [125, 140, 170]) {
    const { page, errors } = await open('research', details(h));
    assert.ok(await waitFor(() => page.evaluate(() => !!document.getElementById('ogc-cp'))), 'panel kosztów się nie pojawił');
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => { const p = document.getElementById('ogc-cp').getBoundingClientRect(), w = document.getElementById('technologydetails_wrapper').getBoundingClientRect(), f = document.querySelector('#ogc-cp .f'), fr = f && f.getBoundingClientRect(); return { pb: p.bottom, wb: w.bottom, fb: fr ? fr.bottom : 0, rows: document.querySelectorAll('#ogc-cp .r').length, msu: !!document.querySelector('#ogc-cp .r.msu') }; });
    assert.ok(m.msu && m.fb > 0, 'wiersz MSU i stopka są w panelu');
    assert.ok(m.pb <= m.wb + 0.5, 'okno ' + h + ' px: panel kończy się na ' + m.pb.toFixed(1) + ', okno na ' + m.wb.toFixed(1));
    assert.deepEqual(errors, []); await page.close();
  }
  { const { page } = await open('research', details(400)); await page.waitForSelector('#ogc-cp'); await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => /\bcmp/.test(document.getElementById('ogc-cp').className)), false, 'przy dużym oknie wygląd bez zmian'); await page.close(); }
  console.log('Cost panel regression passed; no real OGame traffic.');
} finally { await browser.close(); }
