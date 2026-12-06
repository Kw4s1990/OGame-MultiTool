// Karta planety w Celach: lista celów z polami wyboru; odznaczony cel nie wchodzi do „Potrzeba” / „Wyślij braki” / „Wyślij całość”. Cały ruch sieciowy zablokowany.
import assert from 'node:assert/strict'; import { browser, open, waitFor } from './fixture.mjs';
const goals = [{ m: 100, c: 0, d: 0, preset: 'custom', lF: 1, lT: 2, multiplier: 1, name: 'Cel A', planet: '[1:2:3]' }, { m: 200, c: 0, d: 0, preset: 'custom', lF: 1, lT: 2, multiplier: 1, name: 'Cel B', planet: '[1:2:3]' }];
try {
  const { page, errors } = await open('overview', '<div id="x"></div>', { ogc_goals: JSON.stringify(goals), ogc_planet_resources: JSON.stringify({ '[1:2:3]': { m: 0, c: 0, d: 0, ts: Date.now() } }) });
  assert.ok(await waitFor(() => page.evaluate(() => !!(window.OGC_App && OGC_App.GoalPlus))), 'GoalPlus niedostępny'); await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const GP = OGC_App.GoalPlus, g = () => GP.summary().find(x => x.p === '[1:2:3]'), out = {}; document.body.insertAdjacentHTML('beforeend', '<div id="host"></div>');
    out.need0 = g().need.m; out.items = (g().items || []).length; const host = document.getElementById('host'); host.innerHTML = GP.summaryHtml(); out.boxes = host.querySelectorAll('input[data-gskip]').length;
    const b = host.querySelector('input[data-gskip]'); b.checked = false; b.dispatchEvent(new Event('change', { bubbles: true }));
    out.need1 = g().need.m; out.stored = JSON.parse(localStorage.getItem('ogc_gp_skip') || '[]').length;
    return out;
  });
  assert.deepEqual(r, { need0: 300, items: 2, boxes: 2, need1: 200, stored: 1 }, 'wybór celów: ' + JSON.stringify(r));
  assert.deepEqual(errors, []); await page.close();
  console.log('Goal pick regression passed; no real OGame traffic.');
} finally { await browser.close(); }
