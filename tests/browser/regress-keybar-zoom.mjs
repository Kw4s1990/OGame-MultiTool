// Telefon: dolny pasek skrótów ma stały rozmiar na ekranie także przy pomniejszonej stronie (iOS Safari: visualViewport.scale < 1). Cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor, FLEET1 } from './fixture.mjs';
try {
  const { page, errors } = await open('fleetdispatch', FLEET1); assert.ok(await waitFor(() => page.evaluate(() => !!document.querySelector('#ogc-keys-bar button'))), 'pasek skrótów się nie pojawił');
  const m = await page.evaluate(async () => {
    document.documentElement.classList.add('ogc-mobile');
    const h = () => Math.round(document.querySelector('#ogc-keys-bar button').getBoundingClientRect().height), before = h();
    Object.defineProperty(window.visualViewport, 'scale', { configurable: true, get: () => 0.4 }); window.visualViewport.dispatchEvent(new Event('resize')); await new Promise(r => setTimeout(r, 200));
    return { before, after: h(), kb: getComputedStyle(document.documentElement).getPropertyValue('--ogc-kb').trim(), w: Math.round(document.getElementById('ogc-keys-bar').getBoundingClientRect().width), vw: document.documentElement.clientWidth };
  });
  assert.ok(m.before >= 40, 'bez pomniejszenia przycisk ≥ 40 px: ' + JSON.stringify(m));
  assert.equal(m.kb, '2.5', 'współczynnik odwrotny do skali strony: ' + JSON.stringify(m));
  assert.ok(m.after >= m.before * 2.3, 'przy pomniejszeniu 0,4 przycisk rośnie ~2,5× (stały rozmiar na ekranie): ' + JSON.stringify(m));
  assert.ok(m.w <= m.vw + 1, 'pasek mieści się w szerokości ekranu: ' + JSON.stringify(m));
  assert.deepEqual(errors, []); await page.close();
  console.log('Key bar zoom regression passed; no real OGame traffic.');
} finally { await browser.close(); }
