import assert from 'node:assert/strict'; import { browser, open, waitFor, FLEET1 } from './fixture.mjs';
try {
  // 2. Limit statków: 12804 DT, limit 2200 → najwyżej 10604, także po kliknięciu liczby statków i po wpisaniu ręcznym
  const lim = { ogc_limiters: JSON.stringify({ planet: { s: { 203: 2200 } }, moon: { s: {} } }) };
  { const { page, errors } = await open('fleetdispatch', FLEET1, lim); await page.waitForTimeout(1500);
    await page.click('#fleet1 .amount'); assert.ok(await waitFor(() => page.inputValue('#ship203').then(v => v === '10604'), 2000), 'klik w liczbę statków: limit 2200 → 10604, jest ' + await page.inputValue('#ship203'));
    await page.fill('#ship203', '12804'); assert.ok(await waitFor(() => page.inputValue('#ship203').then(v => v === '10604'), 2000), 'ręczne wpisanie 12804 → 10604, jest ' + await page.inputValue('#ship203'));
    await page.fill('#ship203', '5000'); await page.waitForTimeout(300); assert.equal(await page.inputValue('#ship203'), '5000', 'wartość w limicie nie jest ruszana');
    await page.evaluate(() => { document.querySelector('#ship203').value = '12804'; }); await page.click('#continueToFleet2'); assert.equal(await page.inputValue('#ship203'), '10604', '„Dalej” nie przepuści ponad limit');
    assert.deepEqual(errors, []); await page.close(); }
  console.log('Limiter regression passed; no real OGame traffic.');
} finally { await browser.close(); }
