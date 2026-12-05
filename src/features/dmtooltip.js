App.Features.DmTooltip = {
    _formatNum: (n) => n.toLocaleString('pl-PL').replace(/,/g, '.'),
    _rawDM: function() {
        let dmSpan = document.getElementById('resources_darkmatter');
        if (!dmSpan) return 0;
        return parseInt(dmSpan.getAttribute('data-raw'), 10) || 0;
    },
    _calcHtml: function(rawDM) {
        const fn = App.Features.DmTooltip._formatNum;
        const row = (label, cost, color) => {
            let n = Math.floor(rawDM / cost), rem = fn(rawDM % cost);
            return `<tr><th style="text-align:left; ${color ? 'color:' + color + ';' : ''}">${label} (${fn(cost)}):</th><td style="text-align:right;"><span class="undermark" style="font-weight:bold;">${n} szt.</span> <span style="color:#888; font-size:9px;">(+${rem})</span></td></tr>`;
        };
        return `
                <tr><th colspan="2" style="text-align:center; color:#6cf; padding-top:8px; border-top:1px dashed #444;">Paczki i Pakiety (Standard)</th></tr>
                ${row('Metal', 60000)}
                ${row('Kryształ', 120000)}
                ${row('Deuter', 180000)}
                ${row('Pakiet surowców', 360000, '#ff9f00')}
                <tr><th colspan="2" style="text-align:center; color:#6cf; padding-top:6px; border-top:1px dotted #333;">Paczki i Pakiety (Rabat -30%)</th></tr>
                ${row('Metal', 42000)}
                ${row('Kryształ', 84000)}
                ${row('Deuter', 126000)}
                ${row('Pakiet surowców', 252000, '#ff9f00')}
            `;
    },
    inject: function() {
        let rawDM = this._rawDM();
        if (!rawDM) return;
        let html = this._calcHtml(rawDM);
        // 1) Atrybut kafelka (data-tooltip-title) — tak, by dymek gry od razu zawierał doliczony blok.
        let dmBox = document.getElementById('darkmatter_box');
        if (dmBox) {
            let attr = dmBox.getAttribute('data-tooltip-title');
            if (attr && !attr.includes('Paczki i Pakiety')) {
                dmBox.setAttribute('data-tooltip-title', attr.replace('</table>', html + '</table>'));
            }
        }
        // 2) Już otwarty/renderujący się dymek na żywo (gdy tooltip pojawia się na ekranie).
        document.querySelectorAll('table.resourceTooltip').forEach(tabela => {
            if ((tabela.textContent.includes('Znaleziona') || tabela.textContent.includes('Kupiona')) && !tabela.textContent.includes('Paczki i Pakiety')) {
                tabela.insertAdjacentHTML('beforeend', html);
            }
        });
    },
    setup: function() {
        if (this._setupDone) return;
        this._setupDone = true;
        let tm = 0; const run = () => { if (tm) return; tm = setTimeout(() => { tm = 0; try { App.Features.DmTooltip.inject(); } catch (e) { App.Logger.error('DmTooltip.inject', e); } }, 120); };
        new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
        window.addEventListener('mouseover', run);
    }
};

// ============================================================
// DIAGNOSTYKA — [v54.845] plik JSON do zgłaszania problemów (bez otwierania konsoli).
//   [v54.846] + TRYB NAGRYWANIA (ogc_diag_rec): gdy włączony, skrypt LOKALNIE (nic nie jest wysyłane) zapisuje w tle
//   to, co potrzebne do diagnozy: strukturę każdej odwiedzonej zakładki (szkielet DOM, listy technologii, paski kolejek,
//   liczniki), oś czasu zdarzeń (wczytania stron, kliknięcia w panelu, odświeżenia, zmiany kolejki), zapytania skryptu
//   (adres, status, czas), adresy żądań wysyłanych przez GRĘ (PerformanceObserver — bez podmieniania XHR/fetch) i błędy.
//   „Zapisz diagnostykę" składa to w jeden plik. Bufor ma twardy limit rozmiaru (najstarsze wpisy odpadają).
//   Przy wyłączonym nagrywaniu: zero nasłuchów, zero zapisów.
// ============================================================
// ============================================================
//   Tryb „zakładka”: kliknięcie otwiera zwykłą stronę gry (Podgląd) z dopiskiem #ogc-view=expe|amort.
//   Hash nie trafia na serwer. Na takiej stronie skrypt chowa interfejs gry i pokazuje samo okno na całą szerokość
//   (czytelne na telefonie). Dane te same co w grze — wspólna pamięć skryptu. Zamknięcie okna = zamknięcie zakładki.
// ============================================================
