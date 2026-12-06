import assert from 'node:assert/strict';
import { browser, open, waitFor } from './fixture.mjs';

// Ekspedycje: podstawowy widok jak w OGLight (pasek dni, pierścień, statki 3x5, tabela sum) + opcje statystyk zapamiętywane i liczone w sumach.
try {
    const { page, errors } = await open('overview', '<div id="x"></div>', {});
    await page.waitForTimeout(800);
    const now = Math.floor(Date.now() / 1000);
    await page.evaluate(now => {
        OGC_App.Storage.set('ogc_expe_history', {
            a: { ts: now - 60, coords: '[1:1:16]', result: 'ressources', m: 1000, c: 500, d: 100, dm: 0, ships: {}, lost: {} },
            b: { ts: now - 120, coords: '[1:1:16]', result: 'shipwrecks', m: 0, c: 0, d: 0, dm: 0, ships: { 202: 10 }, lost: {} },
            c: { ts: now - 180, coords: '[1:1:16]', result: 'combatPirates', m: 0, c: 0, d: 0, dm: 0, ships: {}, lost: { 203: 2 } }
        });
        OGC_App.ExpeOgl.st = { mode: 'd', ym: '', day: '' };
        OGC_App.UI.openExpePopup();   // podstawowy widok = OGL
    }, now);
    assert.ok(await waitFor(() => page.evaluate(() => !!document.querySelector('#ogc-xo .xo-sum')), 3000), 'przycisk Ekspedycje otwiera widok OGL');
    assert.equal(await page.evaluate(() => document.querySelectorAll('#ogc-xo .xo-ships > div').length), 15, 'siatka statków 3x5');
    assert.equal(await page.evaluate(() => document.querySelectorAll('#ogc-xo .xo-sum .xo-r').length), 6, "nagłówek + 5 wierszy sum");
    const t = await page.evaluate(() => document.querySelector('#ogc-xo').innerText);
    assert.match(t, /Ekspedycje/); assert.match(t, /Surowce/); assert.match(t, /Razem/);
    const before = await page.evaluate(() => OGC_App.Features.Passive.expeStats(null, 0).lossMSU);
    assert.ok(before > 0, 'straty liczone domyślnie');
    await page.evaluate(() => OGC_App.Features.Passive.addConso(5000));
    await page.click('#ogc-xo [data-a="lost"]');
    assert.equal(await page.evaluate(() => OGC_App.Features.Passive.expeStats(null, 0).lossMSU), 0, 'ignoruj straty zeruje straty');
    assert.equal(await page.evaluate(() => OGC_App.Features.Passive.expeStats(null, 0).conso), 5000, 'zużycie paliwa w statystykach');
    const razem = () => page.evaluate(() => [...document.querySelectorAll('#ogc-xo .xo-sum .xo-r')].pop().children[4].innerText);
    await page.click('#ogc-xo [data-a="fuel"]');   // ignoruj zużycie
    const withFuelIgnored = await razem();
    await page.click('#ogc-xo [data-a="fuel"]');
    assert.notEqual(await razem(), withFuelIgnored, 'opcja „ignoruj zużycie” zmienia deuter w wierszu Razem');
    await page.click('#ogc-xo [data-a="pct"]');
    await page.fill('#ogc-xo .xo-pct input', '50'); await page.press('#ogc-xo .xo-pct input', 'Enter');
    assert.equal(await page.evaluate(() => OGC_App.Features.Passive.expeShipRate()), 0.5, 'wartość floty 50%');
    assert.equal(await page.evaluate(() => localStorage.getItem('ogc_expe_ship_pct')), '50', 'ustawienie zapamiętane (nie jest czyszczone przy starcie)');
    await page.setViewportSize({ width: 390, height: 800 });   // telefon: widok nie wychodzi poza ekran
    await page.evaluate(() => OGC_App.ExpeOgl.refresh());
    const ov = await page.evaluate(() => { const e = document.getElementById('ogc-xo'); return [e.scrollWidth, e.clientWidth]; });
    assert.ok(ov[0] <= ov[1] + 1, 'brak poziomego przewijania na telefonie: ' + ov.join(' > '));
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
