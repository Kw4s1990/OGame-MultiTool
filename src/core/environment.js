App.Env = (function() {
    const mode = App.Storage.getRaw('ogc_interface_mode','auto');
    let m = false, tablet = false; try { const touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0; const short = Math.min(screen.width, screen.height); tablet = mode === 'tablet' || (mode === 'auto' && touch && short >= 600); m = mode === 'phone' || tablet || (mode === 'auto' && (touch || window.innerWidth < 800)); } catch (_) { /* brak window */ }
    try { document.documentElement.classList.toggle('ogc-mobile', m); document.documentElement.classList.toggle('ogc-tablet', tablet); } catch (_) { /* brak DOM */ }
    try { if (/Android/i.test(navigator.userAgent) && !document.getElementById('ogc-android-bg')) { const st = document.createElement('style'); st.id = 'ogc-android-bg'; st.textContent = 'html.ogc-mobile body{background-attachment:scroll!important;background-size:cover!important;background-repeat:no-repeat!important;background-position:center top!important;background-color:#040912!important}'; (document.head || document.documentElement).appendChild(st); } } catch (_) { /* bez poprawki tła */ }
    if (tablet) { const st = document.createElement('style'); st.id = 'ogc-tablet-css'; st.textContent = 'html.ogc-tablet #ogc-keys-bar button{min-width:52px;min-height:52px}html.ogc-tablet #customOgamePanelFull #ogc-tbg button{min-height:48px!important;font-size:14px!important}html.ogc-tablet #customOgamePanelFull .ogc-toolbar>button{min-height:48px!important}html.ogc-tablet #ogc-pp .otb a{height:48px}html.ogc-tablet #ogc-pp .otb a svg{width:28px;height:28px}'; (document.head || document.documentElement).appendChild(st); }
    const responsive = document.createElement('style'); responsive.id = 'ogc-responsive-298'; responsive.textContent = `
/* 55.298: scoped to MultiTool only; no fleet controls. */
html.ogc-mobile { --ogc-touch-target:44px; }
html.ogc-tablet { --ogc-touch-target:48px; }
html.ogc-mobile #customOgamePanelFull { box-sizing:border-box; max-width:calc(100vw - 12px)!important; min-width:min(280px,calc(100vw - 12px))!important; max-height:85vh!important; }
html.ogc-mobile #customOgamePanelFull .ogc-toolbar.ogc-tbg-on { flex-wrap:wrap!important; gap:4px!important; }
html.ogc-mobile #customOgamePanelFull .ogc-toolbar.ogc-tbg-on > button { min-width:var(--ogc-touch-target)!important; min-height:var(--ogc-touch-target)!important; }
html.ogc-mobile #customOgamePanelFull #ogc-tbg { flex-wrap:wrap!important; }
html.ogc-mobile #customOgamePanelFull #ogc-tbg button { min-width:var(--ogc-touch-target)!important; min-height:var(--ogc-touch-target)!important; }
html.ogc-mobile #ogc-dash { container-type:inline-size; }
html.ogc-mobile #ogc-dash .grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; }
html.ogc-mobile #ogc-dash .tile { min-width:0; overflow-wrap:anywhere; }
html.ogc-mobile #ogc-dash .tile .s { white-space:normal!important; }
html.ogc-mobile #ogc-dash .foot button { box-sizing:border-box; min-height:var(--ogc-touch-target)!important; }
@container (max-width:320px) { html.ogc-mobile #ogc-dash .grid { grid-template-columns:minmax(0,1fr); } }
html.ogc-mobile #ogc-settings-popup { width:min(440px,calc(100vw - 16px))!important; max-height:calc(100vh - 16px)!important; max-height:calc(100dvh - 16px)!important; overflow:auto!important; overscroll-behavior:contain; }
html.ogc-tablet #ogc-settings-popup { width:min(540px,calc(100vw - 16px))!important; }
html.ogc-mobile #ogc-settings-popup > div[style*="overflow-y:auto"] { max-height:none!important; overflow:visible!important; }
html.ogc-mobile #ogc-settings-popup #ogc-set-tabs { display:grid!important; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px!important; }
html.ogc-mobile #ogc-settings-popup #ogc-set-tabs button { min-height:var(--ogc-touch-target); font-size:12px!important; white-space:normal; }
html.ogc-mobile #ogc-settings-popup .ogc-set-row { min-height:var(--ogc-touch-target); flex-wrap:wrap; box-sizing:border-box; }
html.ogc-mobile #ogc-settings-popup .ogc-set-row label { font-size:13px!important; min-width:0; overflow-wrap:anywhere; }
html.ogc-mobile #ogc-settings-popup .ogc-set-row input[type=checkbox] { width:24px!important; height:24px!important; }
html.ogc-mobile #ogc-settings-popup .ogc-set-row :is(select,input:not([type=checkbox]):not([type=radio])) { min-height:36px; max-width:100%!important; box-sizing:border-box; font-size:16px!important; }
html.ogc-mobile #ogc-settings-close { display:inline-flex; align-items:center; justify-content:center; box-sizing:border-box; min-width:var(--ogc-touch-target); min-height:var(--ogc-touch-target); }
html.ogc-mobile :is(#ogc-dash-dlg,#ogc-strat-popup,#ogc-expe-popup,#ogc-colo-popup,#ogc-moon-popup,#ogc-acct-popup,#ogc-scrap-popup,#ogc-data-popup,#ogc-amort,#ogc-anom,#ogc-rem,#ogc-map) { box-sizing:border-box; max-width:calc(100vw - 16px)!important; max-height:calc(100vh - 16px)!important; max-height:calc(100dvh - 16px)!important; }
html.ogc-mobile #ogc-dash-dlg { overflow:auto; overscroll-behavior:contain; }
html.ogc-mobile #ogc-dash-dlg .grid2 { grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr)); }
html.ogc-mobile #ogc-dash-dlg :is(.b,select) { min-height:var(--ogc-touch-target)!important; box-sizing:border-box; }
html.ogc-mobile #ogc-dash-dlg .b { display:inline-flex; align-items:center; justify-content:center; }
html.ogc-mobile #ogc-dash-dlg .cs .x { min-width:var(--ogc-touch-target); min-height:var(--ogc-touch-target); }
html.ogc-mobile .ogc-wf-btn.ogc-wf-btn { min-width:var(--ogc-touch-target)!important; height:var(--ogc-touch-target)!important; }
html.ogc-tablet #ogc-keys-bar button { min-width:52px!important; min-height:52px!important; }
@media (orientation:landscape) and (max-height:500px) { html.ogc-mobile #ogc-keys-bar { bottom:calc(8px + env(safe-area-inset-bottom,0px)); } }
`; (document.head || document.documentElement).appendChild(responsive);
    return { isMobile: m, isTablet: tablet, badge: function() { return '<span id="ogc-env-badge" title="' + (m ? 'Telefon / tablet (ekran dotykowy) — większe przyciski, okna przesuwane palcem' : 'Komputer (mysz)') + '" style="display:inline-block; margin-left:6px; padding:1px 6px; border-radius:9px; font-size:9px; font-weight:700; vertical-align:1px; '
        + (m ? 'background:rgba(255,159,90,.15); color:#ff9f5a; border:1px solid rgba(255,159,90,.45);' : 'background:rgba(255,255,255,.04); color:#9fb4ca; border:1px solid #1d3550;') + '">' + (tablet ? '▣ Tablet' : m ? '📱 Telefon' : '💻 PC') + '</span>'; } };
})();
// ============================================================
//   Zamiast 13 ikon naraz: 4 zakładki Teraz / Rozwój / Flota / Narzędzia, a pod nimi tylko przyciski wybranej.
//   Przyciski są TE SAME (przenoszone, nie tworzone od nowa) — każdy robi dokładnie to co wcześniej,
//   więc żadna funkcja ani opcja nie znika. Opcje (⚙) widoczne zawsze. Nieznane przyciski — zawsze widoczne.
//   Kropka na zakładce: coś z tej grupy jest otwarte; pomarańczowa — Start (brakuje konfiguracji).
//   Wyłącznik w Opcjach: „Belka w grupach” (ogc_tb_groups) — wyłączony = stara belka z 13 ikonami.
// ============================================================
