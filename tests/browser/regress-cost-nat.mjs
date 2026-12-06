import assert from 'node:assert/strict';
import { browser, open } from './fixture.mjs';

// Natywne koszty i czas budowy są chowane klasą .ogc-nat (nie tylko :has), by nie nakładały się na tabelkę MT.
try {
    const { page, errors } = await open('supplies', '<div id="technologydetails"><div class="content"><div class="information"><ul class="narrow"><li class="build_duration"><time>1g</time></li></ul><div class="costs"><ul><li class="resource metal" data-value="100">100</li></ul></div></div></div></div>', {});
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => {
        const C = OGC_App.CostPanel; C._nat(true);
        const q = s => document.querySelector(s), on = [q('.costs'), q('ul.narrow')].map(e => e.classList.contains('ogc-nat'));
        C._nat(false); return { on, off: !q('.ogc-nat') };
    });
    assert.deepEqual(r.on, [true, true], 'natywne bloki dostają .ogc-nat');
    assert.ok(r.off, 'wyłączenie zdejmuje klasę');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
