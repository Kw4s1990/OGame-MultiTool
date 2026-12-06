import assert from 'node:assert/strict';
import { browser, open, waitFor } from './fixture.mjs';

// #24: pominięcie planety w kolejce zbierania nie cofa do planety sprzed pominięcia.
const body = '<meta name="ogame-planet-coordinates" content="1:2:3"><meta name="ogame-planet-type" content="planet">';
try {
    const { page, errors } = await open('fleetdispatch', body, {});
    await page.waitForTimeout(800);
    const r = await page.evaluate(async () => {
        const G = OGC_App.GoalPlus, ks = ['[1:2:2]', '[1:2:3]', '[1:2:4]'];
        let stepped = 0; G.chainStep = () => { stepped++; };
        OGC_App.Storage.set(G.CHAIN_KEY, { ts: Date.now(), to: '[1:1:1]', mission: 3, ship: 203, q: ks.map(k => ({ k })), i: 0, pend: false });
        G.chainAdvance();           // „Pomiń” na stronie planety [1:2:3], a kolejka wskazywała [1:2:2]
        await new Promise(r => setTimeout(r, 300));
        const C = OGC_App.Storage.get(G.CHAIN_KEY, null);
        return { cur: C.q[C.i] && C.q[C.i].k, left: C.q.map(x => x.k + (x.sk ? '!' : '')).join(','), stepped };
    });
    assert.equal(r.cur, '[1:2:4]', 'po pominięciu idzie dalej ([1:2:4]), nie wraca do [1:2:2]; kolejka: ' + r.left);
    assert.ok(r.stepped >= 1, 'chainStep wywołany');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
