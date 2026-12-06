import assert from 'node:assert/strict';
import fs from 'node:fs';
import { browser, open } from './fixture.mjs';

// Panel planet ma tryb kompaktowy (klasa .cmp, ogc_pp_compact) włączany w ustawieniach → Interfejs.
try {
    const { page, errors } = await open('overview', '<div id="x"></div>', {});
    await page.waitForTimeout(800);
    const dist = fs.readFileSync('dist/OGame-MultiTool.user.js', 'utf8');
    assert.ok(dist.includes('#ogc-pp.cmp .r.o{height:32px'), 'CSS trybu kompaktowego jest w buildzie');
    assert.ok(dist.includes("(mode === 'o' && ") || dist.includes("mode==='o'&&"), 'klasa cmp tylko w układzie „o”');
    const r = await page.evaluate(() => {
        const rows = OGC_App.CfgOgl.extra()['Interfejs'].map(x => x.textContent);
        return { key: OGC_App.PlanetPanel.CMP_KEY, rows };
    });
    assert.equal(r.key, 'ogc_pp_compact');
    assert.ok(r.rows.some(t => t.includes('tryb kompaktowy')), 'opcja jest w menu ustawień (Interfejs)');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
