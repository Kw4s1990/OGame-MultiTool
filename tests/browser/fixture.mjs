// Wspólny helper regresji UI na sztucznych stronach (cały ruch sieciowy zablokowany, bez konta gry).
// PW_CHROMIUM_PATH pozwala wskazać własną przeglądarkę (np. preinstalowany Chromium w kontenerze).
import { chromium } from 'playwright';
const HOST = 'https://s123-pl.ogame.gameforge.com/game/index.php?page=ingame&component=';
const html = body => '<!doctype html><html><head><meta name="ogame-player-id" content="123"><meta name="ogame-planet-type" content="planet"><meta name="ogame-planet-coordinates" content="1:2:3"></head><body><div id="planetList"></div><div id="middle"></div><div id="menuTable"></div>' + body + '</body></html>';
export const FLEET1 = '<div id="fleet1"><ul><li data-technology="203"><span class="amount" data-value="12804">12.804</span><input type="text" id="ship203" value=""></li></ul><a id="continueToFleet2" href="#">Dalej</a></div>'
  + '<script>document.querySelector("#fleet1 .amount").addEventListener("click",()=>{const i=document.querySelector("#fleet1 input");i.value=document.querySelector("#fleet1 .amount").dataset.value;});</script>';
export const browser = await chromium.launch({ headless: true, executablePath: process.env.PW_CHROMIUM_PATH || undefined, args: process.env.PW_CHROMIUM_PATH ? ['--no-sandbox'] : [] });
export async function open(component, body, seed) {
  const page = await browser.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async r => { if (r.request().isNavigationRequest()) await r.fulfill({ contentType: 'text/html', body: html(body) }); else await r.abort(); });
  await page.addInitScript(s => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, seed || {});
  await page.addInitScript(() => { window.GM_info = { script: { version: '55.321' } }; window.GM_getValue = (k, d) => d; window.GM_setValue = () => {}; window.GM_deleteValue = () => {}; window.GM_xmlhttpRequest = d => { d.onerror?.({ status: 0 }); return { abort() {} }; }; window.unsafeWindow = window; });
  await page.addInitScript({ path: 'dist/OGame-MultiTool.user.js' });
  await page.goto(HOST + component); return { page, errors };
}
export const waitFor = async (fn, ms = 6000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await new Promise(r => setTimeout(r, 100)); } return false; };
