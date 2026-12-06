import assert from 'node:assert/strict';
import { browser, open, waitFor } from './fixture.mjs';

// Ranking: przy punktach gracza pokazuje przyrost względem wcześniejszej migawki (publiczne highscore.xml).
const table = '<table id="ranks" class="userHighscore"><tbody>'
    + '<tr id="position10"><td class="position">1</td><td class="name">A</td><td class="score">1.500</td></tr>'
    + '<tr id="position11"><td class="position">2</td><td class="name">B</td><td class="score">900</td></tr>'
    + '<tr id="position12"><td class="position">3</td><td class="name">C</td><td class="score">700</td></tr></tbody></table>';
try {
    const { page, errors } = await open('highscore', table, {});
    await page.waitForTimeout(800);
    await page.evaluate(async () => {
        const H = OGC_App.HsDelta, now = Date.now();
        await H._put('0', [{ ts: now - 26 * 3600e3, s: { 10: 1000, 11: 950 } }]);   // wczorajsza migawka; gracz 12 jest nowy
        window.fetch = async u => ({ ok: true, text: async () => '<highscore timestamp="1"><player id="10" position="1" score="1500"/><player id="11" position="2" score="900"/><player id="12" position="3" score="700"/></highscore>' });
        await H.refresh();
    });
    assert.ok(await waitFor(() => page.evaluate(() => !!document.querySelector('#position10 .ogc-hs-d')), 4000), 'znacznik przyrostu powstał');
    const t = await page.evaluate(() => [10, 11, 12].map(i => (document.querySelector('#position' + i + ' .ogc-hs-d') || {}).textContent || ''));
    assert.match(t[0], /\+500/, 'gracz 10: +500, jest ' + t[0]);
    assert.match(t[1], /-50|−50/, 'gracz 11: −50, jest ' + t[1]);
    assert.equal(t[2], '', 'nowy gracz bez migawki nie dostaje znacznika');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
