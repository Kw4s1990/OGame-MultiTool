import assert from 'node:assert/strict';
import { browser, open } from './fixture.mjs';

// Strzałka „wraca” stoi przy planecie macierzystej (origin wiersza powrotu), jest taką samą strzałką jak wychodząca, tylko odbitą.
try {
    const { page, errors } = await open('overview', '<div id="x"></div>', {});
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
        const PP = OGC_App.PlanetPanel;
        OGC_App.Storage.set('ogc_planet_ids', { '[7:186:8]': 1, '[7:26:8]': 1 });
        OGC_App.PlanetMap.flights = () => [{ f: { isReturn: true, missionType: '4' }, o: [7, 186, 8], d: [7, 26, 8], oM: false, dM: false, left: 100, hostile: false }];
        const by = PP.flightsBy(); const home = by['[7:186:8]'], tgt = by['[7:26:8]'];
        return { home: home ? home.b.length : 0, tgt: tgt ? tgt.b.length : 0, arrow: PP._arrow('b', [{ f: { missionType: '4' } }], '[7:186:8]', false) };
    });
    assert.equal(r.home, 1, 'powrót stoi na planecie macierzystej');
    assert.equal(r.tgt, 0, 'nie na planecie, z której wraca');
    assert.ok(r.arrow.includes('class="bk"') && r.arrow.includes('➤'), 'ta sama strzałka, odbita');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
