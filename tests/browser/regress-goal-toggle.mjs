// Zwrot inwestycji: ponowne kliknięcie „✔ cel” usuwa cel (przełącznik); pozycja przewinięcia zostaje. Cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor } from './fixture.mjs';
try {
  const { page, errors } = await open('overview', '<div id="x"></div>'); assert.ok(await waitFor(() => page.evaluate(() => !!(window.OGC_App && OGC_App.Features && OGC_App.Features.Amort))), 'Amort niedostępny'); await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const A = OGC_App.Features.Amort, el = document.createElement('div'); el.style.display = 'flex'; document.body.appendChild(el); A.el = el; el.addEventListener('click', e => A.onClick(e));
    const it = { type: 'mine', id: 1, from: 15, cost: { m: 1, c: 1, d: 1 }, p: '[1:2:3]' };
    A.render = function() { this._goalItems = []; this.el.innerHTML = '<div id="am-body" style="overflow-y:auto;height:100px"><div style="height:2000px">' + this._goalBtn(it) + '</div></div>'; };
    A.render(); const out = {}; const goals = () => JSON.parse(localStorage.getItem('ogc_goals') || '[]').length;
    el.querySelector('[data-goal]').click(); out.afterAdd = goals(); out.onBtn = !!el.querySelector('.am-goalbtn.on');
    el.querySelector('.am-goalbtn.on').click(); out.afterRemove = goals(); out.offBtn = !!el.querySelector('[data-goal]');
    return out;
  });
  assert.deepEqual(r, { afterAdd: 1, onBtn: true, afterRemove: 0, offBtn: true }, 'dodaj → ✔ cel → klik usuwa: ' + JSON.stringify(r));
  assert.deepEqual(errors, []); await page.close();
  console.log('Goal toggle regression passed; no real OGame traffic.');
} finally { await browser.close(); }
