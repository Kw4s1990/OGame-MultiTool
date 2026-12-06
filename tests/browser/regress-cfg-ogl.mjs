import assert from 'node:assert/strict';
import { browser, open, waitFor } from './fixture.mjs';

// Ustawienia w jednym miejscu (jak ogl_config): panel z boku, sekcje w kolejności, opcje z modułów zapisują się do storage.
try {
    const { page, errors } = await open('overview', '<div id="x"></div>', {});
    assert.ok(await waitFor(() => page.evaluate(() => !!document.getElementById('ogc-settings-btn')), 8000), 'przycisk ustawień');
    await page.evaluate(() => document.getElementById('ogc-settings-btn').click());
    assert.ok(await waitFor(() => page.evaluate(() => getComputedStyle(document.getElementById('ogc-settings-popup')).display === 'flex'), 3000), 'panel otwarty');
    const info = await page.evaluate(() => { const p = document.getElementById('ogc-settings-popup'), r = p.getBoundingClientRect(); return { side: p.classList.contains('ogc-cfg-side'), right: Math.round(window.innerWidth - r.right), h: Math.round(r.height), vh: window.innerHeight, secs: [...p.querySelectorAll('.ogc-set-card > .ogc-set-card-hdr:not([style*="none"]) .t')].map(e => e.textContent) }; });
    assert.ok(info.side && info.right <= 1, 'panel przyklejony do prawej krawędzi: ' + info.right);
    assert.ok(info.h >= info.vh - 2, 'panel na całą wysokość');
    assert.deepEqual(info.secs, ['Okna', 'Flota', 'Ogólne', 'Interfejs', 'Ekspedycje', 'Statystyki', 'Wiadomości', 'Dane i narzędzia'], 'sekcje w kolejności: ' + info.secs.join(', '));
    // opcja z modułu (przyrost w rankingu) zapisuje się i wraca po ponownym otwarciu
    await page.evaluate(() => { const r = [...document.querySelectorAll('#ogc-settings-popup .ogc-set-row')].find(x => /Przyrost punktów/.test(x.textContent)); const c = r.querySelector('input'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); });
    assert.equal(await page.evaluate(() => localStorage.getItem('ogc_hs_delta')), 'false', 'przyrost w rankingu wyłączony w storage');
    await page.evaluate(() => { document.getElementById('ogc-settings-btn').click(); document.getElementById('ogc-settings-btn').click(); });
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('#ogc-settings-popup .ogc-set-row')].find(x => /Przyrost punktów/.test(x.textContent)).querySelector('input').checked), false, 'stan odtworzony z storage');
    // opcje starych kart nadal działają (ten sam ID i obsługa)
    await page.evaluate(() => { const c = document.getElementById('ogc-set-expe-lost'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
    assert.equal(await page.evaluate(() => localStorage.getItem('ogc_expe_ign_lost')), 'true');
    // belka MT: tylko Teraz i Rozwój; ⚙ nadal w belce, reszta okien w menu
    const tb = await page.evaluate(() => ({ tabs: window.OGC_App.TbGroups.vis().map(g => g[0]), gear: window.OGC_App.TbGroups.groupOf('ogc-settings-btn'), okna: [...document.querySelectorAll('#ogc-settings-popup .ogc-set-card[data-cfg="Okna"] .ogc-set-row label')].map(l => l.textContent) }));
    assert.deepEqual(tb.tabs, ['teraz', 'rozwoj'], 'belka: tylko Teraz i Rozwój: ' + tb.tabs.join());
    assert.equal(tb.gear, 'teraz', 'przycisk ustawień zostaje w belce');
    assert.ok(tb.okna.includes('Ekspedycje') && tb.okna.includes('Handel'), 'okna Flota/Narzędzia w menu: ' + tb.okna.join());
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
