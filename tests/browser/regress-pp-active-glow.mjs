import assert from 'node:assert/strict';
import { browser, open } from './fixture.mjs';

// Active planet and moon are independent; compact layout, reduced motion and focus are preserved.
try {
    const { page, errors } = await open('overview', '<div id="pp-selection-host"></div>', {});
    await page.waitForTimeout(800);
    const sample = async (reduced = false) => {
        await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
        return page.evaluate(() => {
            // Render actual rows with the real CSS in an isolated document, without game requests.
            const PP = OGC_App.PlanetPanel;
            const iframe = document.createElement('iframe'); document.body.appendChild(iframe);
            const doc = iframe.contentDocument, w = iframe.contentWindow;
            const st = doc.createElement('style'); st.textContent = PP.css + OGC_App.GameStyle.css(); doc.head.appendChild(st);
            const host = doc.createElement('div'); host.id = 'ogc-pp'; host.className = 'm-o'; doc.body.appendChild(host);
            const p = { id: '101', coords: '[1:2:3]', name: 'Test', href: '?cp=101', moon: { href: '?cp=102' } };
            const other = { id: '103', coords: '[1:2:4]', name: 'Other', href: '?cp=103', moon: { href: '?cp=104' } };
            const oldMeta = document.querySelector('meta[name="ogame-planet-id"]');
            const meta = oldMeta || document.head.appendChild(document.createElement('meta'));
            const oldContent = meta.content; meta.name = 'ogame-planet-id';
            try {
                const capture = (id, compact) => {
                    meta.content = id; host.classList.toggle('cmp', compact);
                    host.innerHTML = '<div class="pn">' + PP._row(p, {}, 'o', {}, false) + PP._row(other, {}, 'o', {}, false) + '</div>';
                    return [...host.querySelectorAll('.r.o>a')].map(e => ({
                        active: e.classList.contains('on'), border: w.getComputedStyle(e).borderTopColor,
                        animation: w.getComputedStyle(e, '::after').animationName, duration: w.getComputedStyle(e, '::after').animationDuration,
                        pointer: w.getComputedStyle(e, '::after').pointerEvents, width: e.getBoundingClientRect().width,
                        height: e.getBoundingClientRect().height
                    }));
                };
                return [capture('101', false), capture('102', false), capture('101', true), capture('102', true)];
            } finally { if (oldMeta) meta.content = oldContent; else meta.remove(); iframe.remove(); }
        });
    };
    for (const reduced of [false, true]) {
        const results = await sample(reduced);
        for (let i = 0; i < results.length; i++) {
            const states = results[i], active = i % 2;
            assert.deepEqual(states.map(s => s.active), active === 0 ? [true, false, false, false] : [false, true, false, false]);
            assert.equal(states[active].border, active === 0 ? 'rgb(56, 189, 248)' : 'rgb(63, 212, 138)');
            assert.equal(states[active].animation, reduced ? 'none' : 'ogcpp-active-glow');
            if (!reduced) assert.equal(states[active].duration, '3.8s');
            assert.equal(states[active].pointer, 'none');
            assert.ok(states.filter((_, n) => n !== active).every(s => s.animation === 'none'));
            if (i % 2) assert.deepEqual(states.map(s => [s.width, s.height]), results[i - 1].map(s => [s.width, s.height]));
        }
    }
    assert.deepEqual(errors, []);
} finally { await browser.close(); }
