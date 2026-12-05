App.Features.TabView = {
    KEY: 'ogc_win_mode',   // 'game' | 'tab'
    VIEWS: { expe: 'Ekspedycje', amort: 'Amortyzacja' },
    mode: function() { return App.Storage.getRaw(this.KEY, 'game') === 'tab' ? 'tab' : 'game'; },
    current: function() { const m = /[#&]ogc-view=(expe|amort)\b/.exec(location.hash || ''); return m ? m[1] : null; },
    isTabView: function() { return !!this.current(); },
    url: function(view) { return location.origin + location.pathname + '?page=ingame&component=overview#ogc-view=' + view; },
    // true = otworzono w nowej zakładce (wywołujący nie pokazuje okna w grze).
    redirect: function(view) {
        if (this.mode() !== 'tab' || this.isTabView()) return false;
        const w = window.open(this.url(view), 'ogc_view_' + view);
        if (!w) return false;   // zablokowane wyskakujące okno → pokaż normalnie w grze
        try { w.focus(); } catch (_) {}
        return true;
    },
    closeTab: function() { try { window.close(); } catch (_) {} setTimeout(() => { if (!window.closed) location.href = location.origin + location.pathname + '?page=ingame&component=overview'; }, 150); },
    injectCss: function() {
        if (document.getElementById('ogc-tabview-css')) return;
        if (!document.querySelector('meta[name="viewport"]')) { const mv = document.createElement('meta'); mv.name = 'viewport'; mv.content = 'width=device-width, initial-scale=1'; document.head.appendChild(mv); }
        else document.querySelector('meta[name="viewport"]').setAttribute('content', 'width=device-width, initial-scale=1');
        const st = document.createElement('style'); st.id = 'ogc-tabview-css';
        st.textContent = `
html.ogc-tabview, html.ogc-tabview body { background:#060c16 !important; background-image:none !important; min-width:0 !important; width:auto !important; height:auto !important; overflow:auto !important; margin:0 !important; padding:0 !important; }
html.ogc-tabview body > *:not(#ogc-amort):not(#ogc-expe-popup):not(#ogc-tabview-wait):not(.ui-tooltip):not([class*="tooltip"]):not(script):not(style) { display:none !important; }
html.ogc-tabview #ogc-amort { position:relative !important; left:auto !important; top:auto !important; transform:none !important; display:flex !important; width:auto !important; max-width:1100px !important; max-height:none !important; margin:0 auto !important; border-radius:0 !important; min-height:100vh; box-sizing:border-box; }
html.ogc-tabview #ogc-amort .am-body { overflow:visible !important; }
html.ogc-tabview #ogc-amort .am-head { position:sticky; top:0; z-index:2; }
html.ogc-tabview #ogc-amort .am-tabs { position:sticky; top:40px; z-index:2; }
html.ogc-tabview #ogc-amort .am-body table { display:block; overflow-x:auto; }
html.ogc-tabview #ogc-expe-popup { position:relative !important; left:auto !important; top:auto !important; transform:none !important; display:block !important; width:auto !important; max-width:1100px !important; max-height:none !important; margin:0 auto !important; border-radius:0 !important; min-height:100vh; overflow-x:auto !important; }
#ogc-tabview-wait { color:#8298af; font:13px 'Segoe UI',system-ui,sans-serif; text-align:center; padding:40px 16px; }
@media (max-width: 700px) {
  html.ogc-tabview #ogc-amort { font-size:12.5px !important; }
  html.ogc-tabview #ogc-amort table { font-size:11.5px !important; }
  html.ogc-tabview #ogc-amort .am-tab { font-size:11px !important; padding:11px 2px !important; }
  html.ogc-tabview #ogc-amort .am-hint { font-size:11px !important; }
  html.ogc-tabview #ogc-expe-popup { padding:10px !important; font-size:13px !important; }
}`;
        document.head.appendChild(st);
    },
    // Wywoływane po pełnej inicjalizacji skryptu na stronie z #ogc-view=…
    boot: function() {
        const v = this.current(); if (!v) return;
        document.documentElement.classList.add('ogc-tabview');
        this.injectCss();
        App.State._origTitle = this.VIEWS[v] + ' · OGame'; document.title = App.State._origTitle;
        try {
            if (v === 'amort') App.Features.Amort.open();
            else if (App.UI.openExpePopup) { const p = document.getElementById('ogc-expe-popup'); if (!p || p.style.display !== 'block') App.UI.openExpePopup(); }
        } catch (e) { App.Logger.error('TabView.boot', e); }
        // Na zmianę hasha (np. ten sam adres z innym widokiem) — przeładuj widok.
        window.addEventListener('hashchange', () => location.reload());
    },
    // Wczesne ukrycie gry, zanim skrypt się zainicjuje (bez mignięcia strony gry).
    early: function() {
        if (!this.isTabView()) return;
        document.documentElement.classList.add('ogc-tabview');
        const go = () => { this.injectCss(); if (document.body && !document.getElementById('ogc-tabview-wait') && !document.getElementById('ogc-amort') && !document.getElementById('ogc-expe-popup')) { const d = document.createElement('div'); d.id = 'ogc-tabview-wait'; d.textContent = 'Wczytywanie okna…'; document.body.appendChild(d); } };
        if (document.head && document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true });
    }
};
try { App.Features.TabView.early(); } catch (_) {}

// ============================================================
//   Gdy włączony, stronie gry udostępniany jest obiekt window.__MT (konsola przeglądarki) do sprawdzania liczenia na żywym koncie:
//     __MT.version          — wersja skryptu
//     __MT.zwrot(n)         — n najlepszych pozycji rankingu Zwrotu: typ, element, planeta, poziom, koszt, przyrost / h, dni
//     __MT.model()          — model Zwrotu (planety: baza kopalń, mnożniki, pełzacze; badania FŻ; plazma)
//     __MT.store(klucz)     — odczyt zapisu MT z localStorage (np. 'ogc_planet_resources')
//     __MT.imperium()       — dane kafelka Imperium (MSU konta z lotami)
//   Tylko odczyt: funkcje zwracają kopie danych, nic nie zmieniają w skrypcie ani w grze. Wyłączenie usuwa window.__MT.
// ============================================================
