import assert from 'node:assert/strict';
import { browser, open, waitFor } from './fixture.mjs';

// Pasek „Limit statków” ma leżeć w wolnym miejscu pod statkami cywilnymi (#civilships), nie na dole kroku 1.
const body = '<div id="fleet1"><div id="battleships"><ul><li data-technology="203"><span class="amount" data-value="5">5</span><input type="text" id="ship203" value=""></li></ul></div>'
    + '<div id="civilships"><ul><li data-technology="210"><span class="amount" data-value="7">7</span><input type="text" id="ship210" value=""></li></ul></div>'
    + '<div id="footer"><a id="continueToFleet2" href="#">Dalej</a></div></div>';
try {
    const { page, errors } = await open('fleetdispatch', body, {});
    assert.ok(await waitFor(() => page.evaluate(() => !!document.getElementById('ogc-lim-box1')), 4000), 'pasek limitu statków powstał');
    const inside = await page.evaluate(() => !!document.querySelector('#civilships > #ogc-lim-box1'));
    assert.ok(inside, 'pasek limitu statków jest w #civilships (prawa kolumna), nie na dole');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
