App.StratTabs = {
    tick: function() {
        const pop = document.getElementById('ogc-strat-popup'); if (!pop || !App.WinPin._vis(pop)) return;
        let bar = pop.querySelector(':scope > .ogc-sb-tabs');
        if (!bar) { const hd = document.getElementById('ogc-strat-header'); if (!hd) return;
            bar = document.createElement('div'); bar.className = 'ogc-sb-tabs'; bar.setAttribute('role', 'tablist');
            bar.innerHTML = '<button type="button" data-sbt="strat" class="on">Strategie</button><button type="button" data-sbt="bon">Bonusy FŻ</button>';
            hd.parentNode.insertBefore(bar, hd.nextSibling);
            const box = document.createElement('div'); box.id = 'ogc-strat-bonus'; pop.appendChild(box);
            (App.UI._statsL || []).forEach(x => { try { box.addEventListener(x[0], x[1], x[2]); } catch (_) { /* jak w panelu */ } });
            bar.addEventListener('click', e => { const b = e.target.closest('[data-sbt]'); if (!b) return; e.stopPropagation(); this.show(pop, b.getAttribute('data-sbt')); });
            if (!document.getElementById('ogc-sb-css')) { const st = document.createElement('style'); st.id = 'ogc-sb-css';
                st.textContent = '#ogc-strat-popup .ogc-sb-tabs{display:flex;gap:3px;margin:-4px 0 8px;border-bottom:1px solid #13233a}#ogc-strat-popup .ogc-sb-tabs button{all:unset;cursor:pointer;padding:8px 14px;font:700 10.5px Arial,sans-serif;text-transform:uppercase;color:#9fb4ca;border-bottom:2px solid transparent}'
                    + '#ogc-strat-popup .ogc-sb-tabs button.on{color:#fff;border-bottom-color:#a97bff;background:rgba(169,123,255,.08)}#ogc-strat-bonus{display:none;overflow:auto;flex:1;min-height:0}'
                    + '#ogc-strat-popup.ogc-sb-bon > :not(#ogc-strat-header):not(.ogc-sb-tabs):not(#ogc-strat-bonus):not(.ogc-wf-btn){display:none!important}#ogc-strat-popup.ogc-sb-bon > #ogc-strat-bonus{display:block}';
                document.head.appendChild(st); } }
    },
    show: function(pop, t) {
        pop.classList.toggle('ogc-sb-bon', t === 'bon'); pop.querySelectorAll('.ogc-sb-tabs button').forEach(b => b.classList.toggle('on', b.getAttribute('data-sbt') === t));
        if (t !== 'bon') return; const box = document.getElementById('ogc-strat-bonus');
        let hd = document.querySelector('#ogc-stats-content .ogc-section-header[data-section="lf"]') || document.querySelector('.ogc-detach .ogc-section-header[data-section="lf"]');
        if (!hd) { try { App.UI.renderStats(); } catch (_) { /* panel */ } hd = document.querySelector('#ogc-stats-content .ogc-section-header[data-section="lf"]'); }
        if (!hd) { box.innerHTML = '<div style="padding:14px;color:#8fa3b8;font-size:11px">Brak odczytu bonusów Form życia — <a href="index.php?page=ingame&component=lfbonuses" style="color:#a97bff">otwórz Formy życia → Bonusy</a>.</div>'; return; }
        const cl = hd.parentElement.cloneNode(true); const b = cl.querySelector('.ogc-section-body'); if (b) b.classList.remove('collapsed');
        cl.querySelectorAll('.ogc-detach-btn, .ogc-open-strat').forEach(x => x.remove()); box.textContent = ''; box.appendChild(cl);
    },
    setup: function() { try { setInterval(() => { if (!document.hidden) this.tick(); }, 500); } catch (e) { App.Logger.error('StratTabs.setup', e); } }
};
// ============================================================
//   do osobnego okna: przeciągasz je w dowolne miejsce, rozciągasz uchwytem w rogu, a okno zostaje tam na stałe (także po
//   odświeżeniu strony). ⇲ w oknie przypina sekcję z powrotem do panelu.
//   • Imperium / Cele / FŻ: panel przerysowuje je co chwilę — po każdym przerysowaniu blok sekcji trafia do swojego okna,
//     a okno ma te same obsługi kliknięć co panel (lista App.UI._statsL).
//   • Floty / Wydarzenia: przenoszone są same elementy panelu (aktualizują się jak dotąd), na ich miejscu zostaje znacznik.
//   Klucze: ogc_detach_<k> = { on, l, t, w, h }.
// ============================================================
