import assert from 'node:assert/strict';
import { browser, open } from './fixture.mjs';

// #22: kolumna księżyca w panelu planet ma stałą szerokość niezależnie od liczby surowców na księżycu.
try {
    const { page, errors } = await open('overview', '<div id="ogc-pp-host"></div>', {});
    await page.waitForTimeout(800);
    const w = await page.evaluate(() => {
        const st = document.createElement('style'); st.textContent = OGC_App.PlanetPanel.css; document.head.appendChild(st);
        const row = t => '<div class="r a"><a class="zl"><span class="nm"><b>Planeta</b></span></a><a class="zr"><span class="mo"></span><span class="res">' + t + '</span></a></div>';
        const h = document.getElementById('ogc-pp-host'); h.id = 'ogc-pp'; h.style.width = '304px';
        h.innerHTML = row('0') + row('103,9k 2,3M 12,4M');
        return [...h.querySelectorAll('.zr')].map(e => Math.round(e.getBoundingClientRect().width));
    });
    assert.equal(w[0], w[1], 'szerokość kolumny księżyca: ' + w.join(' vs '));
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
