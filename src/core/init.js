App.init = function() {
    //   które powodowały podwójne liczenie (np. 186 zamiast 184). Bezpieczne — usuwa tylko klucze != msg-id.
    try { App.Features.Passive._pruneExpeHistory(); } catch (e) {}
    const pnl = '#customOgamePanelFull, #ogc-settings-popup, #ogc-strat-popup, #ogc-income-popup, #ogc-colo-popup, #ogc-moon-popup, #ogc-calendar-popup, #ogc-dialog-box, #ogc-event-badge';
    const sub = '#ogc-trade-calc, #ogc-stats-container, #ogc-sat-calc, .group-header, .ogc-section-header, .ogc-event-header, #ogc-fleet-header, #ogc-trade-header, #ogc-goal-config';
    const inner = '#ogc-trade-calc .ogc-section-body, #goal-level-box, #goal-cost-preview, .ogc-goal-item, .flight-group table';
    const inp = '#customOgamePanelFull input, #customOgamePanelFull select, [id^="ogc-"][id$="-popup"] input, [id^="ogc-"][id$="-popup"] select, #ogc-dialog-box input';
    const btn = '#customOgamePanelFull button, [id^="ogc-"][id$="-popup"] button, #ogc-dialog-box button, .ogc-set-btn, .ogc-strat-tab, .ogc-colo-tab';

    const themesCSS = {
        'modern': `${pnl} { background:linear-gradient(160deg,#0b1524 0%,#060c16 55%,#0b1524 100%) !important; border:1px solid rgba(63,216,234,0.24) !important; border-radius:12px !important; box-shadow:0 16px 46px rgba(0,0,0,0.9), inset 0 0 0 1px rgba(63,216,234,0.05), 0 0 30px rgba(63,216,234,0.10) !important; color:#dce9f6 !important; } ${sub} { background:linear-gradient(180deg,rgba(11,21,36,0.5),rgba(6,12,22,0.5)) !important; border-color:rgba(91,157,255,0.16) !important; border-radius:9px !important; } ${inner} { background:rgba(11,21,36,0.5) !important; border-color:rgba(91,157,255,0.15) !important; border-radius:8px !important; } ${pnl.split(', ').map(s => s + ' *').join(', ')} { font-family:'Inter','Segoe UI',system-ui !important; text-shadow:none !important; } ${btn} { background:linear-gradient(180deg,#13233a,#060c16) !important; border:1px solid rgba(91,157,255,0.32) !important; border-radius:7px !important; color:#5b9dff !important; transition:0.16s ease !important; font-weight:600 !important; } ${btn.split(', ').map(s => s + ':hover').join(', ')} { background:linear-gradient(180deg,#5b9dff,#5b9dff) !important; border-color:#3fd8ea !important; color:#fff !important; box-shadow:0 0 12px rgba(63,216,234,0.5) !important; } ${inp} { background:rgba(11,21,36,0.72) !important; border:1px solid rgba(130,152,175,0.30) !important; color:#5b9dff !important; border-radius:7px !important; padding:4px !important; } ${inp.split(', ').map(s => s + ':focus').join(', ')} { border-color:#3fd8ea !important; box-shadow:0 0 0 2px rgba(63,216,234,0.28) !important; outline:none !important; }`
    };

    let themeStyleEl = document.createElement('style');
    themeStyleEl.id = 'ogc-theme-styles';
    document.head.appendChild(themeStyleEl);

    window.applyOgcTheme = function(theme) {
        if (theme !== 'classic') theme = 'modern';
        App.Storage.setRaw('ogc_theme', theme);
        themeStyleEl.innerText = (theme === 'classic') ? '' : themesCSS.modern;
    };

    window.applyOgcTheme(App.Storage.getRaw('ogc_theme', 'modern'));

    App.State.recallTargets = App.Storage.get('ogame_recall_timers', {});

    App.Utils.syncServerClock();

    App.Storage.migrate();

    //   (ROI, handel, cele, analizy). FŻ z lfNames; kilka standardowych poprawek pisowni do nazw z gry.
    try {
        if (App.Config.lfNames) for (let id in App.Config.lfNames) { if (App.Config.costs[id]) App.Config.costs[id].name = App.Config.lfNames[id]; }
        const stdFix = { silo: 'Silos rakietowy', lunar_base: 'Baza Księżycowa', phalanx: 'Czujnik Phalanx', jump_gate: 'Brama Skoku', irn: 'Międzygalaktyczna Sieć Badań Naukowych', armor: 'Opancerzenie', weapons: 'Technologia bojowa', shields: 'Technologia ochronna' };
        for (let k in stdFix) { if (App.Config.costs[k]) App.Config.costs[k].name = stdFix[k]; }
        App.Utils.applyGameNames();                    // [v54.870] nazwy zapamiętane z gry mają pierwszeństwo
        App.Utils.captureGameNames(document);          //   i odczyt z bieżącej strony
        try { App.Features.Passive.rebuildEmpireTotals(); } catch (_) {}   // [v54.871] suma Imperium bez planet spoza listy planet
        try {
            const gl = App.Storage.get('ogc_goals', []); let ch = false;
            if (Array.isArray(gl)) gl.forEach(g => { if (!g || typeof g.name !== 'string') return; const nm = g.name.replace(/^(Dodaj|Ulepsz|Add|Upgrade)\s+/i, '').replace(/\s+(do kolejki budowania|do kolejki badań|to (the )?build(ing)? queue)(?=\s|$)/i, ''); if (nm !== g.name) { g.name = nm; ch = true; } });
            if (ch) App.Storage.set('ogc_goals', gl);
        } catch (_) {}
    } catch (eNm) {}
    App.UI.injectStyles();
    App.UI.buildModals();

    App.UI.buildPanel();
    setTimeout(() => { try { if (document.documentElement.getAttribute('data-ogc-mt-dup')) App.UI.dialog('Na tej stronie uruchomiła się <b>druga kopia</b> tego skryptu (pominąłem ją). Masz go zainstalowanego dwa razy — w Tampermonkey / Violentmonkey zostaw jeden wpis, a drugi wyłącz lub usuń. Dwie kopie powodują miganie panelu.', '⚠ Dwie kopie skryptu', '#f2c14e'); } catch (_) { /* bez okna */ } }, 2500);

    App.State._origTitle = document.title;
    //   co dawało miganie. Teraz każdą zmianę cofamy od razu (MutationObserver), więc napis na karcie stoi w miejscu.
    try {
        const _lockTitle = () => { if (App.State._origTitle && document.title !== App.State._origTitle) document.title = App.State._origTitle; };
        const _tEl = document.querySelector('head > title') || (() => { const t = document.createElement('title'); t.textContent = App.State._origTitle || 'OGame'; document.head.appendChild(t); return t; })();
        new MutationObserver(_lockTitle).observe(_tEl, { childList: true, characterData: true, subtree: true });
        new MutationObserver(() => { const t = document.querySelector('head > title'); if (t && t !== _tEl) _lockTitle(); }).observe(document.head, { childList: true });
    } catch (eTl) {}

    // [v54.55] Mobile: wylacz resize na urzadzeniach dotykowych
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
        let panelEl = document.getElementById('customOgamePanelFull');
        if (panelEl) panelEl.style.resize = 'none';
    }

    App.Core.guard('init.App.Network.setupMutationObserver', () => App.Network.setupMutationObserver());
    App.Core.guard('init.App.Features.DmTooltip.setup', () => App.Features.DmTooltip.setup());
    setTimeout(() => {
        try {
            const rc = App.Storage.compactAll();
            if (rc.length) {
                rc.forEach(r => App.Logger.info('Kompresja ' + r.k + ': ' + r.przed + ' → ' + r.po + ' znaków (' + Math.round(100 * r.po / r.przed) + '%), ' + r.ms + ' ms'));
                try { App.Features.Diagnostics._usedCache = null; App.Features.Diagnostics.log('compact', rc); App.Features.Diagnostics.refreshStatus(); } catch (_) {}
            }
        } catch (eC) { App.Logger.error('compactAll', eC); }
    }, 1500);
    try { App.Icons.init(); } catch (eIc) { App.Logger.error('Icons.init', eIc); }   // [55.060] jednolite ikony zamiast emoji
    try { App.Features.Diagnostics.init(); } catch (eDi) { App.Logger.error('Diagnostics.init', eDi); }

    App.Core.guard('init.App.Core.garbageCollector', () => App.Core.garbageCollector());
    namedInterval('Core.gc', () => App.Core.guard('gc', () => App.Core.garbageCollector()), 60000);
    //   raz przy starcie plus po 1.5s (na wypadek gdyby pasek doładował się z opóźnieniem AJAX).
    App.Core.guard('init.App.Features.Passive.readPlanetIdMap', () => App.Features.Passive.readPlanetIdMap());
    App.Core.guard('init.EmpireData.migrateLegacy', () => App.EmpireData.migrateLegacy());
    setTimeout(() => App.Core.guard('planetids.retry', () => App.Features.Passive.readPlanetIdMap()), 1500);
    // szybkich przebiegów, by stan Import/Eksport (i auto-zamknięcie monitu) zadziałał od razu.
    if (/component=trader/i.test(location.href) || /traderImportExport/i.test(location.href)) {   // [v54.848] także nowy adres component=trader
        [1500, 4000, 8000].forEach(t => setTimeout(() => App.Core.guard('ie.retry', () => App.Core.importExportTick()), t));
    }
    //   z inline <script> strony (var shipsOnPlanet / var currentPlanet) — patrz komentarz przy
    //   readFleetOnPlanet(). Odświeżamy przy starcie + kilka razy na wypadek opóźnionego renderu.
    if (/component=fleetdispatch/i.test(location.href)) {
        App.Core.guard('init.App.Features.Passive.readFleetOnPlanet', () => App.Features.Passive.readFleetOnPlanet());
        [1500, 4000, 8000].forEach(t => setTimeout(() => App.Core.guard('fleetships.retry', () => {
            if (App.Features.Passive.readFleetOnPlanet()) App.UI.renderStats();
        }), t));
    }
    // (overlay „?", doładowywany AJAX-em). Czytamy ją PASYWNIE, gdy użytkownik go otworzy —
    // bez własnych żądań w tle (zgodnie z porozumieniem tolerancyjnym s259-pl).
    // (We Flocie tego pop-upu nie ma, więc tam nie skanujemy.)
    try { new MutationObserver(App.Utils.debounce(() => App.Core.guard('shipcaps.obs', () => { if (document.querySelector('.cargo_capacity span[data-base-value]')) App.Core.scanShipCaps(); }), 500)).observe(document.body, { childList: true }); } catch (eSc) { /* dodatek */ }
    if (/component=shipyard/i.test(location.href)) {
        [1500, 4000, 8000].forEach(t => setTimeout(() => App.Core.guard('dt.retry', () => App.Core.scanDtCapacity()), t));
        document.addEventListener('mouseover', () => App.Core.guard('dt.hover', () => App.Core.scanDtCapacity()), { passive: true });
        // natychmiastowe złapanie w momencie otwarcia pop-upu detali; po sukcesie rozłączamy
        try {
            let dtObs = new MutationObserver(() => {
                App.Core.guard('dt.obs', () => App.Core.scanDtCapacity());
                if (App.Core._dtCaptured) dtObs.disconnect();
            });
            dtObs.observe(document.body, { childList: true, subtree: true });
        } catch (e) {}
    }
    namedInterval('Core.engine.tick', () => App.Core.guard('engine.tick', () => App.Core.engine(false)), 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) App.Core.guard('engine.visible', () => App.Core.engine(true)); });

    // Auto-snapshot co 4h

    App.Core.guard('init.engine', () => App.Core.engine(true));
    App.Core.guard('account.overview', () => App.UI.captureAccountOverview());

    // Jeśli to pierwsze uruchomienie po aktualizacji — zerujemy ts cache forum
    // żeby pierwsze fetchForumEvents() poniżej potraktowało cache jako nieaktualny
    (function() {
        let lastSeenVersion = App.Storage.getRaw('ogc_last_seen_changelog', '0');
        if (lastSeenVersion !== '0' && lastSeenVersion !== SCRIPT_VERSION) {
            try {
                let ce = App.Storage.get('ogc_forum_events', null);
                if (ce) { ce.ts = 0; App.Storage.set('ogc_forum_events', ce); }
                let cn = App.Storage.get('ogc_forum_news', { items: [], ts: 0 });
                cn.ts = 0; App.Storage.set('ogc_forum_news', cn);
            } catch(e) {}
        }
    })();

    Promise.resolve().then(() => App.Network.fetchForumEvents()).catch(e => App.Logger.error('init.forum', e));
    const scheduleNextEventCheck = () => {
        // Losowo 3–5 h; fetchForumEvents(false) szanuje cache (TTL 4h),
        // więc realne wywołanie do forum następuje ~co 4h, nie w pętli co kilka minut.
        let delay = Math.floor(Math.random() * (18000000 - 10800000 + 1)) + 10800000;
        setTimeout(() => { App.Network.fetchForumEvents(false); scheduleNextEventCheck(); }, delay);
    };
    scheduleNextEventCheck();
    App.Core.guard('init.App.Network.checkUpdate', () => App.Network.checkUpdate());

    setTimeout(() => {
        Promise.resolve().then(() => App.Features.Sync.doSync()).catch(e => App.Logger.error('init.sync', e));
        if (!App.Features.TabView.isTabView()) {
            try { if (App.Storage.getBool('ogc_amort_open', false) && App.WinFrame.pinned('amort') && App.Features.TabView.mode() !== 'tab' && !App.Features.Amort.isOpen()) App.Features.Amort.open(); } catch (eAp) { App.Logger.error('Amort.pinned', eAp); }
            try { if (App.Storage.getBool('ogc_anom_open', false) && App.WinFrame.pinned('anom') && App.Features.Anom && !App.Features.Anom.isOpen()) App.Features.Anom.open(); } catch (eNp) { App.Logger.error('Anom.pinned', eNp); }
        }
        try { App.Features.TabView.boot(); } catch (eTv) { App.Logger.error('TabView', eTv); }


        if (document.location.href.includes('component=lfbuildings') || document.location.href.includes('component=lfresearch')) {
            setTimeout(() => { App.Core.parseLifeformsData(); }, 2000);
        }

        setTimeout(() => {
            let lastSeenVersion = App.Storage.getRaw('ogc_last_seen_changelog', '0');
            if (lastSeenVersion !== SCRIPT_VERSION) {
                App.Storage.setRaw('ogc_last_seen_changelog', SCRIPT_VERSION);
            }
        }, 2000);

    }, 1500);
};

// URUCHOMIENIE SKRYPTU
//   nie jest widoczne w zwykłej konsoli strony (F12). Eksportujemy referencję pod OGC_App na
//   unsafeWindow (świat strony) — dzięki temu np. App.Features.Passive.dedupeExpeHistory()
//   wywołuje się w konsoli jako: OGC_App.Features.Passive.dedupeExpeHistory()
//   [55.135] Na stronę wystawiam widok BEZ App.Sync — inaczej każdy skrypt na stronie mógłby wywołać OGC_App.Sync.acct() i odczytać klucz synchronizacji.
try { const HID = { Sync: 1 }, view = new Proxy(App, { get: (t, k, r) => HID[k] ? undefined : Reflect.get(t, k, r), has: (t, k) => HID[k] ? false : Reflect.has(t, k), ownKeys: t => Reflect.ownKeys(t).filter(k => !HID[k]), getOwnPropertyDescriptor: (t, k) => HID[k] ? undefined : Reflect.getOwnPropertyDescriptor(t, k) });
    (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window).OGC_App = view; } catch (e) {}
try { App.Perf.install(); } catch (e) { App.Logger.error('Perf.install',e); }
try { App.init(); } catch (e) { App.Logger.error('init.fatal', e); try { App.PlanetPanel.restoreNative(); } catch (_) {} }
// --- OBSŁUGA ZĘBATKI DT ---
document.addEventListener('click', function(e) {
    if (e.target && e.target.classList.contains('ogc-dt-settings-btn')) {
        let currentCap = localStorage.getItem('ogc_dt_cap') || 25000;
        let newCap = prompt('Podaj pojemność jednego DT (uwzględniając badanie nadprzestrzennej):', currentCap);

        if (newCap === null) return;
        if (App.Core.setManualDtCapacity(newCap)) {

            // Wymuszenie odświeżenia UI
            if (typeof App !== 'undefined' && App.UI && typeof App.UI.renderStats === 'function') App.UI.renderStats();
            if (typeof App !== 'undefined' && App.Checklist) App.Checklist.updateButton();
        } else { alert('Podaj dodatnią liczbę całkowitą bez separatorów.'); }
    }
});

// --- OBSŁUGA PRZEŁĄCZANIA CZASU FLOT ---
document.addEventListener('click', function(e) {
    let toggleBtn = e.target.closest('.ogc-fleet-time-toggle');
    if (toggleBtn) {
        e.stopPropagation(); // Blokuje zwinięcie całej grupy po kliknięciu w czas
        let key = toggleBtn.getAttribute('data-key');
        let currentMode = localStorage.getItem('ogc_fleet_time_mode_' + key) || 'last';

        // Zmiana trybu na przeciwny
        localStorage.setItem('ogc_fleet_time_mode_' + key, currentMode === 'last' ? 'first' : 'last');

        // Wymuszenie odświeżenia widoku w skrypcie
        if (typeof App !== 'undefined') {
            if (App.Core && App.Core.engine) {
                App.Core.engine(true);
            } else if (App.UI && App.UI.renderStats) {
                App.UI.renderStats();
            }
        }
    }
});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', __ogcMain, { once: true }); else __ogcMain();
})();
