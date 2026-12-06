import assert from 'node:assert/strict';
import { browser, open } from './fixture.mjs';

const arrival = Math.floor(Date.now() / 1000) + 3600;
const panel = `<div id="eventboxContent" style="display:none">
    <div id="eventHeader"></div>
    <table id="eventContent"><tbody>
        <tr class="eventFleet" id="eventRow-123" data-mission-type="3" data-arrival-time="${arrival}">
            <td class="originFleet">Test</td><td class="destFleet">Cel</td>
        </tr>
    </tbody></table>
</div>`;

try {
    const { page, errors } = await open('overview', '<button id="js_eventDetailsClosed">Zdarzenia</button>' + panel);
    for (const scenario of ['initial', 'reload', 'replacement', 'delayed']) {
        if (scenario === 'reload' || scenario === 'delayed') await page.reload();
        await page.locator('#ogc-evt-tabs').waitFor({ state: 'attached', timeout: 5000 });
        const visible = await page.evaluate(async ({ replacement, delayed }) => {
            if (replacement) document.querySelector('#eventboxContent').outerHTML = replacement;
            const box = document.querySelector('#eventboxContent');
            const button = document.querySelector('#js_eventDetailsClosed');
            button.onclick = async () => {
                if (delayed) await new Promise(requestAnimationFrame);
                box.style.display = '';
            };
            button.click();
            if (delayed) await new Promise(requestAnimationFrame);
            await new Promise(requestAnimationFrame);
            return !!box.querySelector('#ogc-evt-mtlist [id^="ogc-mtrow-"]')?.getClientRects().length;
        }, { replacement: scenario === 'replacement' ? panel : '', delayed: scenario === 'delayed' });
        assert.ok(visible, scenario + ': first frame must contain a flight');
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
