App.WinFrame = {
    W: [
        { k: 'strat', sel: '#ogc-strat-popup', close: '#ogc-strat-close' }, { k: 'expe', sel: '#ogc-expe-popup', close: '#ogc-expe-close' },
        { k: 'colo', sel: '#ogc-colo-popup', close: '#ogc-colo-close' }, { k: 'moon', sel: '#ogc-moon-popup', close: '#ogc-moon-close' },
        { k: 'acct', sel: '#ogc-acct-popup', close: '#ogc-acct-close' }, { k: 'scrap', sel: '#ogc-scrap-popup', close: '#ogc-scrap-close' },
        { k: 'data', sel: '#ogc-data-popup', close: '#ogc-data-close' },
        { k: 'amort', sel: '#ogc-amort', close: '.am-head .am-x[title^="Zamknij"]' }, { k: 'anom', sel: '#ogc-anom', close: '.am-head .am-x[title^="Zamknij"]' }, { k: 'rem', sel: '#ogc-rem', close: '.am-head .am-x[title^="Zamknij"]' }, { k: 'map', sel: '#ogc-map', close: '.am-head .am-x[title^="Zamknij"]' }
    ],
    pinned: function() { return true; },
    css: '.ogc-wf-btn.ogc-wf-btn{display:inline-flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;min-width:26px!important;height:26px!important;padding:0 5px!important;margin:0 0 0 4px!important;border-radius:6px!important;border:1px solid #1d3550!important;background:rgba(255,255,255,.03)!important;color:#9fb4ca!important;font:13px/1 Arial,sans-serif!important;cursor:pointer!important;opacity:1!important;flex-shrink:0!important;text-decoration:none!important}'
        + '.ogc-wf-btn.ogc-wf-btn:hover{background:rgba(255,255,255,.08)!important;color:#fff!important;border-color:#3f6ea3!important}'
        + ':is(#ogc-amort,#ogc-anom,#ogc-rem,#ogc-map) .am-head,.ogc-detach-h{touch-action:none}'
        // telefon / tablet (App.Env: dotyk albo wąskie okno) — html.ogc-mobile
        + 'html.ogc-mobile #customOgamePanelFull #ogc-tbg button{min-height:44px!important;font-size:13px!important}'
        + 'html.ogc-mobile #customOgamePanelFull .ogc-toolbar > button{min-height:46px!important}'
        + 'html.ogc-mobile .ogc-wf-btn.ogc-wf-btn{min-width:38px!important;height:38px!important;font-size:16px!important}'
        + 'html.ogc-mobile #ogc-dash .tile{min-height:80px}html.ogc-mobile #ogc-dash .tile .v{font-size:17px}html.ogc-mobile #ogc-dash .tile .s{font-size:10.5px}html.ogc-mobile #ogc-dash .foot button{padding:7px 11px;font-size:11px}'
        + 'html.ogc-mobile .ogc-detach-h{height:42px!important}html.ogc-mobile .ogc-detach-h button{padding:7px 11px!important}html.ogc-mobile .ogc-detach-r{width:28px!important;height:28px!important}',
    decorate: function(w, el) {
        const cl = el.querySelector(w.close); if (!cl) return;
        if (!cl.classList.contains('ogc-wf-btn')) { cl.classList.add('ogc-wf-btn', 'ogc-wf-x'); if (!cl.getAttribute('aria-label')) cl.setAttribute('aria-label', 'Zamknij'); }
        const old = cl.parentNode.querySelector(':scope > .ogc-wf-pin'); if (old) old.remove();   // [v54.996] bez 📌
    },
    tick: function() { this.W.forEach(w => { const el = document.querySelector(w.sel); if (el && App.WinPin._vis(el)) { try { this.decorate(w, el); } catch (e) { App.Logger.error('WinFrame.' + w.k, e); } } }); },
    setup: function() {
        try {
            if (!document.getElementById('ogc-wf-css')) { const st = document.createElement('style'); st.id = 'ogc-wf-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
            this.tick(); setInterval(() => { if (!document.hidden) this.tick(); }, 500);
        } catch (e) { App.Logger.error('WinFrame.setup', e); }
    }
};

// ============================================================
//   sekcje) pod nazwą, np. „Rano”, i przywróć jednym kliknięciem. Przywrócenie zamyka okna spoza układu.
//   Klucz: ogc_layouts = [{ n, ts, w: [{ k, l, t, wd, h }], d: [{ k, l, t, wd, h }] }].
// ============================================================
