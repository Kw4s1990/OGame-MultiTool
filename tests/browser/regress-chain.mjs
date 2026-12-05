<<<<<<< HEAD
=======
// „Zbierz” rozpoczęte, potem wejście w inną zakładkę → kolejka i wypełnianie są anulowane.
>>>>>>> claude/fix-collect-cancel
import assert from 'node:assert/strict'; import { browser, open, waitFor, FLEET1 } from './fixture.mjs';
try {
  const chain = JSON.stringify({ ts: Date.now(), to: '[1:2:3]', mission: 3, ship: 203, q: [{ k: '[1:1:1]' }], i: 0, pend: false, only: null });
  const fill = JSON.stringify({ exp: false, escort: 'auto', ts: Date.now(), to: '[1:2:3]', m: 1e15, c: 1e15, d: 1e15, ship: 203, all: true, mission: 3 });
<<<<<<< HEAD

  // 1. „Zbierz” rozpoczęte, potem wejście w inną zakładkę → kolejka i wypełnianie są anulowane
  { const { page, errors } = await open('defense', '', { ogc_gp_chain: chain, ogc_fill_dispatch: fill });
    assert.ok(await waitFor(() => page.evaluate(() => localStorage.getItem('ogc_gp_chain') === null && localStorage.getItem('ogc_fill_dispatch') === null)), 'kolejka Zbierz powinna zniknąć po wejściu w inną zakładkę');
    assert.deepEqual(errors, []); await page.close(); }
  // 1b. kontrola: na stronie floty kolejka zostaje (planeta bieżąca = cel, więc nic się nie wypełnia)
  { const { page } = await open('fleetdispatch', FLEET1, { ogc_gp_chain: chain }); await page.waitForTimeout(2500);
    assert.notEqual(await page.evaluate(() => localStorage.getItem('ogc_gp_chain')), null, 'na stronie floty kolejka ma zostać'); await page.close(); }

=======
  { const { page, errors } = await open('defense', '', { ogc_gp_chain: chain, ogc_fill_dispatch: fill });
    assert.ok(await waitFor(() => page.evaluate(() => { const z = k => { const v = localStorage.getItem(k); return v === null || v === 'null'; }; return z('ogc_gp_chain') && z('ogc_fill_dispatch'); })), 'kolejka Zbierz powinna zniknąć po wejściu w inną zakładkę');
    assert.deepEqual(errors, []); await page.close(); }
  // kontrola: na stronie floty kolejka zostaje (planeta bieżąca = cel, więc nic się nie wypełnia)
  { const { page } = await open('fleetdispatch', FLEET1, { ogc_gp_chain: chain }); await page.waitForTimeout(2500);
    assert.ok(await page.evaluate(() => { const v = localStorage.getItem('ogc_gp_chain'); return v !== null && v !== 'null'; }), 'na stronie floty kolejka ma zostać'); await page.close(); }
>>>>>>> claude/fix-collect-cancel
  console.log('Chain regression passed; no real OGame traffic.');
} finally { await browser.close(); }
