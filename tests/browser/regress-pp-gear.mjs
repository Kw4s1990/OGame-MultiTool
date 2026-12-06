import assert from 'node:assert/strict';
import fs from 'node:fs';
import { browser, open } from './fixture.mjs';

// Nad panelem planet jest zębatka ⚙ (pasek .otb) prowadząca do jednego okna ustawień MultiTool (jak w OGLight).
try {
    const { page, errors } = await open('overview', '<div id="x"></div>', {});
    await page.waitForTimeout(800);
    const inBar = fs.readFileSync('dist/OGame-MultiTool.user.js', 'utf8').includes('data-oa="cfg"');
    const clicked = await page.evaluate(() => {
        let n = 0; let b = document.getElementById('ogc-settings-btn'); if (!b) { b = document.createElement('button'); b.id = 'ogc-settings-btn'; document.body.appendChild(b); } b.addEventListener('click', () => { n++; });
        OGC_App.PlanetPanel._oact('cfg'); return n;
    });
    assert.ok(inBar, 'zębatka jest w pasku nad planetami');
    assert.equal(clicked, 1, 'zębatka klika przycisk ustawień MultiTool');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
