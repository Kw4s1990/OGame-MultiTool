import assert from 'node:assert/strict';
import { browser, open } from './fixture.mjs';

const arrival = Math.floor(Date.now() / 1000) + 3600;
const panel = `<div id="eventboxContent" style="display:none">
    <div id="eventHeader"></div>
    <table id="eventContent"><tbody>
        <tr class="eventFleet" id="eventRow-123" data-mission-type="3" data-arrival-time="${arrival}">
            <td class="originFleet">Test</td><td class="destFleet">Cel</td>
        </tr>
    </tbody></table>
</div>`;

try {
    const { page, errors } = await open('overview', '<button id="js_eventDetailsClosed">Zdarzenia</button>' + panel);
    await page.locator('#ogc-evt-tabs').waitFor({ state: 'attached', timeout: 5000 });
    await page.evaluate(async () => {
        const box = document.querySelector('#eventboxContent');
        document.querySelector('#js_eventDetailsClosed').onclick = () => { box.style.display = ''; };
        document.querySelector('#js_eventDetailsClosed').click();
        await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
    });
    await page.waitForFunction(() => document.querySelector('#ogc-evt-mtlist tr.ogc-mtrow > td.ogc-bell'), null, { timeout: 5000 });
    const r = await page.evaluate(() => {
        const tr = document.querySelector('#ogc-evt-mtlist tr.ogc-mtrow');
        const tracks = getComputedStyle(tr).gridTemplateColumns.split(' ').length;
        return { rc: !!tr.querySelector('.ogc-rc'), fs: !!tr.querySelector('.ogc-fs'), sp: !!tr.querySelector('.ogc-sp'), bell: !!tr.querySelector('.ogc-bell'), cells: tr.children.length, tracks };
    });
    assert.equal(r.rc, false, 'pusta kolumna zawróć nie powinna powstać');
    assert.equal(r.fs, false, 'pusta kolumna FS nie powinna powstać');
    assert.equal(r.sp, false, 'pusta kolumna szpieguj nie powinna powstać');
    assert.ok(r.bell, 'dzwonek w liście MT');
    assert.equal(r.tracks, r.cells, 'liczba ścieżek siatki = liczba komórek');
    await page.click('#ogc-evt-mtlist .ogc-bell');
    await page.waitForFunction(() => document.querySelector('#ogc-evt-mtlist .ogc-bell.on'), null, { timeout: 3000 });
    const stored = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('ogc_evt_bell') || '{}')).length);
    assert.equal(stored, 1, 'kliknięcie dzwonka zapisuje przypomnienie');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
