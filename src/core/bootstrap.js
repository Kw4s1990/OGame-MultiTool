// ==UserScript==
// @name         OGame - Live Monitor Zdarzeń PRO (100% Passive) Stable
// @namespace    http://tampermonkey.net/
// @version      55.321
// @description  100% pasywny — Monitor zdarzeń, kalkulator celów, FŻ i handel 3:2:1
// @author        Wujek Kwas
// @note         Supports only Polish language in-game / Działa tylko z polskim językiem gry.
// @contribution  Sirius & Ruda (OGame.pl Board) - Lifeform build strategies
// @contribution  proxyforgame.com - Game formulas and data
// @contribution  AstralCodex - Lifeform playstyle tech choices
// @contribution  OGame Origin Board - Lifeform step-by-step progression tables
// @contribution  OGLight - Seamless data integration
// @match        https://*.ogame.gameforge.com/game/*
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        unsafeWindow
// @connect      forum.pl.ogame.gameforge.com
// @connect      update.greasyfork.org
// @connect      mt-czat.wujekkwas.workers.dev
// @license      MIT
// @run-at       document-start
// @downloadURL https://update.greasyfork.org/scripts/581640/OGame%20-%20Live%20Monitor%20Zdarze%C5%84%20PRO%20%28100%25%20Passive%29%20Stable.user.js
// @updateURL https://update.greasyfork.org/scripts/581640/OGame%20-%20Live%20Monitor%20Zdarze%C5%84%20PRO%20%28100%25%20Passive%29%20Stable.meta.js
// ==/UserScript==

(function() {
'use strict';
/* Wersja 55.291: panel planet startuje po inicjalizacji DOM i obsługi zdarzeń. */
// [55.295] Pre-paint guard: native list retains layout until the replacement is ready.
(function __ogcPlanetPrepaint() {
    try {
        if ((localStorage.getItem('ogc_pp_mode') || 'o') === 'gra') return;
        let observer = null;
        const release = () => {
            if (observer) observer.disconnect();
            if (document.documentElement) document.documentElement.classList.remove('ogc-pp-early');
            const st = document.getElementById('ogc-pp-prepaint'); if (st) st.remove();
        };
        const install = () => {
            const root = document.documentElement; if (!root) return false;
            if (document.getElementById('ogc-pp-prepaint') || document.getElementById('ogc-pp')) return true;
            const st = document.createElement('style'); st.id = 'ogc-pp-prepaint';
            st.textContent = 'html.ogc-pp-early #planetList{visibility:hidden!important;pointer-events:none!important}html.ogc-pp-early #countColonies{display:none!important}';
            (document.head || root).appendChild(st); root.classList.add('ogc-pp-early'); return true;
        };
        // Independent fail-open watchdog, even if main initialization throws.
        setTimeout(release, 8000);
        if (!install()) { observer = new MutationObserver(() => { if (install()) observer.disconnect(); }); observer.observe(document, {childList:true}); }
    } catch (_) { if (document.documentElement) document.documentElement.classList.remove('ogc-pp-early'); }
})();
function __ogcMain() {
//   (rysowanie mapy, układ planet) to ~20× wolniej (mapa: 600 ms zamiast 20 ms). Lokalne aliasy przesłaniają Proxy; to te same obiekty, więc nic się nie zmienia poza szybkością.
const Math = window.Math, Object = window.Object, Array = window.Array, JSON = window.JSON, Date = window.Date, String = window.String, Number = window.Number, Set = window.Set, Map = window.Map,
    Promise = window.Promise, RegExp = window.RegExp, Error = window.Error, parseInt = window.parseInt, parseFloat = window.parseFloat, isFinite = window.isFinite, isNaN = window.isNaN, document = window.document, performance = window.performance;

try { const de = document.documentElement; if (de.getAttribute('data-ogc-mt-run')) { de.setAttribute('data-ogc-mt-dup', '1'); console.warn('[OGMonitor] druga kopia skryptu na tej stronie — pomijam'); return; } de.setAttribute('data-ogc-mt-run', '1'); } catch (_) { /* brak DOM */ }

// Żelazne zabezpieczenie pobierania wersji natychmiast na starcie
const SCRIPT_VERSION = (typeof GM_info !== 'undefined' && GM_info.script) ? GM_info.script.version : '55.321';

const App = {};
