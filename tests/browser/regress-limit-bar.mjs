import assert from 'node:assert/strict';
import { browser, open, waitFor } from './fixture.mjs';

// Krok 1: jeden pasek ustawień (jak w OGLight): Limit zasobów, Limit statków, Ignoruj jedzenie — na dole #fleet1.
const body = '<div id="fleet1"><div id="battleships"><ul><li data-technology="203"><span class="amount" data-value="5">5</span><input type="text" id="ship203" value=""></li></ul></div>'
    + '<div id="civilships"><ul><li data-technology="210"><span class="amount" data-value="7">7</span><input type="text" id="ship210" value=""></li></ul></div>'
    + '<div id="footer"><a id="continueToFleet2" href="#">Dalej</a></div></div>';
try {
    const { page, errors } = await open('fleetdispatch', body, {});
    assert.ok(await waitFor(() => page.evaluate(() => !!document.getElementById('ogc-lim-box1')), 4000), 'pasek limitu statków powstał');
    const r = await page.evaluate(() => { const b = document.getElementById('ogc-lim-box1'); return { parent: b.parentElement.id, n: b.querySelectorAll('input').length, keys: [...b.querySelectorAll('input')].map(i => i.getAttribute('data-lr') ? 'r' : i.getAttribute('data-lh') ? 'h' : 'f').join('') }; });
    assert.equal(r.parent, 'fleet1', 'pasek na dole kroku 1');
    assert.equal(r.keys, 'rhf', 'trzy przełączniki: zasoby, statki, jedzenie');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
