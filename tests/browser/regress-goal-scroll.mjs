// Zwrot inwestycji: dodanie celu (🎯 cel) nie może przewijać listy na górę — pozycja przewinięcia zostaje. Cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor } from './fixture.mjs';
try {
  const { page, errors } = await open('overview', '<div id="x"></div>'); assert.ok(await waitFor(() => page.evaluate(() => !!(window.OGC_App && OGC_App.Features && OGC_App.Features.Amort))), 'Amort niedostępny'); await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const A = OGC_App.Features.Amort, el = document.createElement('div'); el.style.display = 'flex'; el.innerHTML = '<div id="am-body" style="overflow-y:auto;height:100px"><div style="height:2000px">lista</div></div>'; document.body.appendChild(el); A.el = el;
    A.render = function() { const b = this.el.querySelector('#am-body'); b.innerHTML = '<div style="height:2000px">lista</div>'; b.scrollTop = 0; };   // jak prawdziwy render: nowa zawartość, przewinięcie na górę
    el.querySelector('#am-body').scrollTop = 700;
    const ok = A.addGoal({ type: 'mine', id: 1, from: 15, cost: { m: 1, c: 1, d: 1 }, p: '[1:2:3]' });
    return { ok, top: el.querySelector('#am-body').scrollTop };
  });
  assert.equal(r.ok, true, 'cel dodany'); assert.equal(r.top, 700, 'pozycja przewinięcia zostaje po dodaniu celu, jest ' + r.top);
  assert.deepEqual(errors, []); await page.close();
  console.log('Goal scroll regression passed; no real OGame traffic.');
} finally { await browser.close(); }
