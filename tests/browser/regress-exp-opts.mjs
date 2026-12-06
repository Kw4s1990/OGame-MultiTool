import assert from 'node:assert/strict';
import { browser, open, waitFor } from './fixture.mjs';

// Opcje ekspedycji/floty z OGLight: dozwolone największe statki, losowy system, wartość ekspedycji, domyślna misja (krok 2) — w menu ustawień i w logice.
try {
    const { page, errors } = await open('overview', '<div id="x"></div>', {});
    assert.ok(await waitFor(() => page.evaluate(() => !!document.getElementById('ogc-settings-btn')), 8000), 'przycisk ustawień');
    const r = await page.evaluate(() => {
        const G = OGC_App.GoalPlus, out = {};
        out.bigDef = G.bigShips();
        localStorage.setItem('ogc_exp_bigships', JSON.stringify([206, 999]));
        out.bigSet = G.bigShips();
        localStorage.setItem('ogc_exp_randsys', '0'); out.rand0 = G.randSystem(100);
        localStorage.setItem('ogc_exp_randsys', '3'); const s = new Set(); for (let i = 0; i < 300; i++) s.add(G.randSystem(100));
        out.randMin = Math.min(...s); out.randMax = Math.max(...s);
        localStorage.setItem('ogc_exp_randsys', '9'); out.randEdge = [G.randSystem(2), G.randSystem(498)].map(v => v >= 1 && v <= 499);
        // domyślna misja: tylko wybór, gdy dostępna i nic nie zaznaczone
        const mk = (page, mission, av) => { window.fleetDispatcher = { currentPage: page, mission, getAvailableMissions() { return av; }, selectMission(m) { this.mission = m; } }; return window.fleetDispatcher; };
        localStorage.setItem('ogc_def_mission', '3');
        let fd = mk('fleet2', 0, [3, 4]); G.defMissionTick(); out.dm1 = fd.mission;
        fd = mk('fleet2', 4, [3, 4]); G.defMissionTick(); out.dm2 = fd.mission;
        fd = mk('fleet2', 0, [4]); G.defMissionTick(); out.dm3 = fd.mission;
        fd = mk('fleet1', 0, [3]); G.defMissionTick(); out.dm4 = fd.mission;
        return out;
    });
    assert.deepEqual(r.bigDef, [204, 205, 206, 207, 215], 'domyślnie jak OGLight');
    assert.deepEqual(r.bigSet, [206], 'tylko dozwolone statki z listy');
    assert.equal(r.rand0, 100, 'losowy system wyłączony = układ startowy');
    assert.ok(r.randMin >= 97 && r.randMax <= 103 && r.randMin < r.randMax, 'losowy system w ±3: ' + r.randMin + '..' + r.randMax);
    assert.deepEqual(r.randEdge, [true, true], 'zakres 1..499 przy brzegach');
    assert.equal(r.dm1, 3, 'domyślna misja wybrana');
    assert.equal(r.dm2, 4, 'wybrana ręcznie misja nie jest nadpisywana');
    assert.equal(r.dm3, 0, 'niedostępna misja nie jest wybierana');
    assert.equal(r.dm4, 0, 'tylko na kroku 2');
    // menu: wiersze są i zapisują
    await page.evaluate(() => document.getElementById('ogc-settings-btn').click());
    const m = await page.evaluate(() => {
        const rows = [...document.querySelectorAll('#ogc-settings-popup .ogc-set-row')], row = re => rows.find(x => re.test(x.textContent));
        const t = row(/Wartość ekspedycji/).querySelector('input'); t.value = '50%'; t.dispatchEvent(new Event('change', { bubbles: true })); const v1 = OGC_App.Storage.get('ogc_exp_target', '');
        t.value = 'abc'; t.dispatchEvent(new Event('change', { bubbles: true })); const v2 = OGC_App.Storage.get('ogc_exp_target', '');
        const rs = row(/Losowy system/).querySelector('input'); rs.value = '4'; rs.dispatchEvent(new Event('change', { bubbles: true }));
        const b = row(/największe statki/).querySelector('button[data-ship="204"]'); b.click();
        const sel = row(/Domyślna misja/).querySelector('select'); sel.value = '8'; sel.dispatchEvent(new Event('change', { bubbles: true }));
        return { v1, v2, rnd: localStorage.getItem('ogc_exp_randsys'), big: localStorage.getItem('ogc_exp_bigships'), mis: localStorage.getItem('ogc_def_mission'), ship: !!row(/Domyślny statek/) };
    });
    assert.equal(m.v1, '50%', 'wartość ekspedycji zapisana'); assert.equal(m.v2, '50%', 'błędna wartość odrzucona');
    assert.equal(m.rnd, '4'); assert.deepEqual(JSON.parse(m.big).sort(), [204, 206], 'przełącznik statku dodaje do listy'); assert.equal(m.mis, '8'); assert.ok(m.ship, 'domyślny statek w menu');
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
