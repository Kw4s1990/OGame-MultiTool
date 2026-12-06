// ============================================================
//  [55.334] Ustawienia w jednym miejscu, w stylu OGLight (ogl_config): panel z boku ekranu, sekcje
//  Flota / Ogólne / Interfejs / Ekspedycje / Statystyki / Wiadomości / Dane. Okno ustawień (#ogc-settings-popup)
//  zostaje to samo (te same ID i obsługa), tu tylko: przegrupowanie kart w sekcje, dokładki z opcjami rozsianymi
//  po modułach i wygląd „panel z boku”. Otwiera je zębatka ⚙ nad panelem planet i przycisk ⚙️ w belce.
// ============================================================
App.CfgOgl = {
    ORDER: ['Okna', 'Flota', 'Ogólne', 'Interfejs', 'Ekspedycje', 'Statystyki', 'Wiadomości', 'Dane i narzędzia'],
    MAP: { 'Widoczność interfejsu': 'Interfejs', 'Wygląd skryptu': 'Interfejs', 'Mechanika i moduły': 'Ogólne', 'Ekspedycje — statystyki': 'Statystyki', 'Układy okien i zmiany': 'Dane i narzędzia', 'Pamięć skryptu (diagnostyka)': 'Dane i narzędzia', 'Społeczność i aktualizacje': 'Dane i narzędzia' },
    ICON: { 'Okna': '🗔', 'Flota': '🚀', 'Ogólne': '⚙️', 'Interfejs': '🎨', 'Ekspedycje': '🛰️', 'Statystyki': '📊', 'Wiadomości': '✉️', 'Dane i narzędzia': '🗄️' },
    PP_MODES: [['o', 'Jak OGLight'], ['a', 'Pasek surowców'], ['b', 'Dwie linie'], ['c', 'Pierścienie'], ['d', 'Karty z obrazem'], ['e', 'Kafelki']],
    _sync: [],
    _row: function(label, ctl, tip) { const r = document.createElement('div'); r.className = 'ogc-set-row'; const l = document.createElement('label'); l.textContent = label; if (tip) l.title = tip; r.appendChild(l); r.appendChild(ctl); return r; },
    _chk: function(label, key, o) {   // o: { def, mode: 'tf' | '01', tip, after }
        o = o || {}; const el = document.createElement('input'), mode = o.mode || 'tf'; el.type = 'checkbox';
        const get = () => mode === '01' ? App.Storage.getRaw(key, '1') !== '0' : App.Storage.getRaw(key, String(o.def === true)) === 'true';
        el.addEventListener('change', () => { App.Storage.setRaw(key, mode === '01' ? (el.checked ? '1' : '0') : String(el.checked)); try { if (o.after) o.after(); } catch (e) { App.Logger.error('CfgOgl', e); } });
        this._sync.push(() => { el.checked = get(); }); return this._row(label, el, o.tip);
    },
    _sel: function(label, opts, get, set, tip) {
        const el = document.createElement('select'); el.style.cssText = 'background:var(--bg3,#12161c);color:#dce9f6;max-width:150px;border:1px solid #1d3552;border-radius:4px;padding:2px 4px';
        opts.forEach(x => { const o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; el.appendChild(o); });
        el.addEventListener('change', () => { try { set(el.value); } catch (e) { App.Logger.error('CfgOgl', e); } });
        this._sync.push(() => { el.value = String(get()); }); return this._row(label, el, tip);
    },
    _txt: function(label, get, set, o) {   // o: { ph, w, tip }
        o = o || {}; const el = document.createElement('input'); el.type = 'text'; el.placeholder = o.ph || ''; el.style.cssText = 'width:' + (o.w || 96) + 'px;background:#0d1520;color:#dce9f6;border:1px solid #1d3552;border-radius:4px;padding:2px 6px;text-align:right';
        el.addEventListener('change', () => { try { const ok = set(el.value); if (ok === false) { el.style.borderColor = '#ff6b7a'; return; } el.style.borderColor = '#1d3552'; } catch (e) { App.Logger.error('CfgOgl', e); } });
        this._sync.push(() => { el.value = get(); el.style.borderColor = '#1d3552'; }); return this._row(label, el, o.tip);
    },
    _ships: function(label, ids, names, get, set, tip) {   // przełączniki statków (ikony gry)
        const box = document.createElement('div'); box.style.cssText = 'display:flex;flex-wrap:wrap;gap:3px;justify-content:flex-end;max-width:210px';
        ids.forEach(id => { const b = document.createElement('button'); b.type = 'button'; b.dataset.ship = id; b.title = names[id] || id; b.style.cssText = 'cursor:pointer;width:28px;height:28px;padding:0;border-radius:4px;border:1px solid #232d3d;background:#0d1520;position:relative;overflow:hidden';
            b.innerHTML = '<span class="sprite sprite_small small ' + (this.SPR[id] || '') + '" style="position:absolute;left:0;top:0;transform:scale(.58);transform-origin:top left"></span>';
            b.addEventListener('click', e => { e.stopPropagation(); const cur = get(), on = cur.indexOf(id) >= 0, nx = on ? cur.filter(v => v !== id) : cur.concat([id]); try { set(nx); } catch (er) { App.Logger.error('CfgOgl', er); } this.sync(); }); box.appendChild(b); });
        this._sync.push(() => { const cur = get(); box.querySelectorAll('button').forEach(b => { const on = cur.indexOf(+b.dataset.ship) >= 0; b.style.borderColor = on ? '#3fd8ea' : '#232d3d'; b.style.opacity = on ? '1' : '.45'; }); });
        return this._row(label, box, tip);
    },
    SPR: { 202: 'transporterSmall', 203: 'transporterLarge', 204: 'fighterLight', 205: 'fighterHeavy', 206: 'cruiser', 207: 'battleship', 209: 'recycler', 210: 'espionageProbe', 211: 'bomber', 213: 'destroyer', 215: 'interceptor', 218: 'reaper', 219: 'explorer' },
    SHN: { 202: 'Mały transporter', 203: 'Duży transporter', 204: 'Lekki myśliwiec', 205: 'Ciężki myśliwiec', 206: 'Krążownik', 207: 'Okręt wojenny', 209: 'Recykler', 210: 'Sonda szpiegowska', 211: 'Bombowiec', 213: 'Niszczyciel', 215: 'Pancernik', 218: 'Rozpruwacz', 219: 'Pionier' },
    _btn: function(label, text, fn, tip) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.style.cssText = 'cursor:pointer;background:#0d1520;color:#a9c4ff;border:1px solid #1d3552;border-radius:5px;padding:3px 10px;font:700 11px Arial';
        b.addEventListener('click', e => { e.stopPropagation(); try { fn(); } catch (er) { App.Logger.error('CfgOgl', er); } }); return this._row(label, b, tip);
    },
    _card: function(title, rows) {
        const c = document.createElement('div'); c.className = 'ogc-set-card'; c.dataset.cfg = title;
        c.innerHTML = '<div class="ogc-set-card-hdr"><span class="i">' + (this.ICON[title] || '') + '</span><span class="t"></span></div><div class="ogc-set-card-body"></div>';
        c.querySelector('.t').textContent = title; const b = c.querySelector('.ogc-set-card-body'); rows.forEach(r => b.appendChild(r)); return c;
    },
    _click: function(id) { const e = document.getElementById(id); if (e) e.click(); },
    extra: function() {   // opcje dotąd rozsiane po modułach: [sekcja, wiersze]
        const PP = () => App.PlanetPanel, rows = { 'Okna': [], 'Flota': [], 'Interfejs': [], 'Ekspedycje': [], 'Statystyki': [] };
        const GP = () => App.GoalPlus;
        [['ogc-expe-btn-tb', 'Ekspedycje', 'Statystyki ekspedycji'], ['ogc-rem-btn-tb', 'Przypomnienia', 'Przypomnienia o zawróceniu floty'], ['ogc-lim-btn-tb', 'Limity', 'Limitery zasobów i statków'], ['ogc-trade-btn-tb', 'Handel', 'Kalkulator handlu'], ['ogc-moon-btn-tb', 'Księżyc', 'Kalkulator księżyca'], ['ogc-colo-btn-tb', 'Kolonie', 'Kolonizacja'], ['ogc-checklist-btn', 'Lista kontrolna', 'Checklista konta']].forEach(w => { rows['Okna'].push(this._btn(w[1], 'Otwórz', () => { if (w[0] === 'ogc-expe-btn-tb' && App.UI.openExpePopup) App.UI.openExpePopup(); else this._click(w[0]); }, w[2])); });
        rows['Interfejs'].push(this._chk('Belka MT: tylko „Teraz” i „Rozwój” (reszta w tym menu)', 'ogc_tb_slim', { def: true, tip: 'Zmiana działa po odświeżeniu strony' }));
        rows['Flota'].push(this._sel('Domyślny statek transportowy', [[203, 'Duży transporter'], [202, 'Mały transporter'], [219, 'Pionier'], [209, 'Recykler'], [210, 'Sonda']], () => App.Storage.getRaw(GP().SHIP_KEY, '203'), v => GP().setShip(v), 'Statek używany przy „Wyślij braki” i zbieraniu'));
        rows['Flota'].push(this._sel('Domyślna misja (krok 2 floty)', [['0', '— brak —'], ['3', 'Transport'], ['4', 'Stacjonuj'], ['8', 'Zbieraj'], ['1', 'Atakuj'], ['15', 'Ekspedycja']], () => App.Storage.getRaw(GP().MISSION_KEY, '0'), v => App.Storage.setRaw(GP().MISSION_KEY, v), 'Zaznaczana, gdy dostępna i żadna nie jest wybrana. Nic nie wysyła.'));
        rows['Flota'].push(this._btn('Limitery (zasoby / statki / jedzenie)', 'Otwórz', () => { if (App.Limiters && App.Limiters.open) App.Limiters.open(); }, 'Ustawienia limiterów kroku 1 i 2 floty'));
        rows['Flota'].push(this._btn('Skróty klawiszowe', 'Otwórz', () => this._click('ogc-set-keys')));
        rows['Interfejs'].push(this._sel('Panel planet — układ', this.PP_MODES, () => PP().mode(), v => PP().setMode(v)));
        rows['Interfejs'].push(this._chk('Panel planet — kolumna lotów po prawej', PP().RAIL_KEY, { def: true, after: () => { try { PP().apply(); } catch (_) { /* panel odświeży się sam */ } } }));
        rows['Interfejs'].push(this._chk('Panel planet — tryb kompaktowy (niższe wiersze)', PP().CMP_KEY, { def: false, tip: 'Tylko w układzie „Jak OGLight”: surowce w jednej linii, mniejsze obrazy — więcej planet bez przewijania', after: () => { try { PP().apply(); } catch (_) { /* panel odświeży się sam */ } } }));
        rows['Interfejs'].push(this._chk('Panel planet — podsumowanie sum (recap)', 'ogc_pp_recap', { mode: '01', after: () => { try { PP().apply(); } catch (_) { /* panel odświeży się sam */ } } }));
        rows['Ekspedycje'].push(this._txt('Wartość ekspedycji (ładowność)', () => String(App.Storage.get(GP().EXP_TARGET_KEY, '') || ''), v => { const p = GP().parseExpTarget(v); if (!p) return false; App.Storage.set(GP().EXP_TARGET_KEY, p.mode === 'auto' ? '' : String(v).trim()); return true; }, { ph: '(auto)', w: 110, tip: 'Docelowa ładowność ekspedycji: liczba albo %. Puste = wyliczona automatycznie' }));
        rows['Ekspedycje'].push(this._txt('Losowy system (±N układów)', () => App.Storage.getRaw(GP().EXP_RND_KEY, '0'), v => { const n = parseInt(v, 10); if (!(n >= 0 && n <= 499)) return false; App.Storage.setRaw(GP().EXP_RND_KEY, String(n)); return true; }, { w: 50, tip: '0 = układ planety startowej; N = losowy układ w zakresie ±N' }));
        rows['Ekspedycje'].push(this._ships('Dozwolone największe statki (eskorta)', GP().BIG_ALL.slice().sort((a, b) => a - b), this.SHN, () => GP().bigShips(), v => App.Storage.setRaw(GP().EXP_BIG_KEY, JSON.stringify(v)), 'Który statek bojowy może dołączyć do ekspedycji jako eskorta („auto”)'));
        rows['Ekspedycje'].push(this._btn('Wysyłanie ekspedycji', 'Konfiguracja', () => { if (App.Dash && App.Dash.expDialog) App.Dash.expDialog(); }, 'Ile statków, planety startowe, eskorta'));
        rows['Ekspedycje'].push(this._chk('Znaczki na stronach gry (wynik, ostatnia ekspedycja)', 'ogc_expe_mark', { mode: '01' }));
        rows['Ekspedycje'].push(this._chk('Kafelek z wynikiem ekspedycji na stronie', 'ogc_expe_card', { mode: '01' }));
        rows['Ekspedycje'].push(this._chk('Wpisuj średnią z ekspedycji do ETA automatycznie', 'ogc_expe_autoincome', { tip: 'Średnia dzienna surowców z ekspedycji trafia do dochodu w ETA' }));
        rows['Ekspedycje'].push(this._sel('Okno średniej dla ETA', [['1', 'dziś'], ['7', '7 dni'], ['30', '30 dni'], ['all', 'cała historia']], () => App.Storage.getRaw('ogc_expe_income_win', '7'), v => { App.Storage.setRaw('ogc_expe_income_win', v); try { if (App.Storage.getBool('ogc_expe_autoincome', false)) App.Features.Passive.applyExpeIncome(false); } catch (_) { /* przelicz przy następnym wejściu */ } }));
        rows['Statystyki'].push(this._chk('Przyrost punktów w rankingu', 'ogc_hs_delta', { def: true, tip: 'Przy punktach gracza: zmiana od wcześniejszej migawki (publiczne dane gry)' }));
        return rows;
    },
    arrange: function(popup) {
        try {
            const sc = popup.querySelector('div[style*="overflow-y:auto"]'); if (!sc) return;
            popup.classList.add('ogc-cfg-side'); if (!document.getElementById('ogc-cfg-css')) { const st = document.createElement('style'); st.id = 'ogc-cfg-css'; st.textContent = this.css; document.head.appendChild(st); }
            const ttl = popup.querySelector('span[style*="letter-spacing:-0.2px"]'); if (ttl) ttl.textContent = 'Ustawienia';
            const groups = {}; this.ORDER.forEach(n => { groups[n] = []; });
            sc.querySelectorAll(':scope > .ogc-set-card').forEach(c => { const t = c.querySelector('.ogc-set-card-hdr .t'), n = this.MAP[(t && t.textContent.trim()) || ''] || 'Dane i narzędzia'; groups[n].push(c); });
            const ex = this.extra();
            this.ORDER.forEach(n => {
                const first = groups[n][0], body = first && first.querySelector('.ogc-set-card-body');
                if (n === 'Wiadomości') {   // wiersze „Ukryj newsy / eventy forum” z karty Ogólne
                    const rs = ['ogc-set-hide-news', 'ogc-set-hide-forum-events'].map(id => { const i = document.getElementById(id) || sc.querySelector('#' + id); return i && i.closest('.ogc-set-row'); }).filter(Boolean);
                    if (rs.length) { const c = this._card(n, rs); sc.appendChild(c); } return;
                }
                if (!groups[n].length) { const c = this._card(n, ex[n] || []); if (ex[n] && ex[n].length) sc.appendChild(c); return; }
                groups[n].forEach((c, i) => { if (i) { const hdr = c.querySelector('.ogc-set-card-hdr .t'); if (hdr) hdr.textContent = hdr.textContent; } sc.appendChild(c); });
                const t0 = first.querySelector('.ogc-set-card-hdr .t'), i0 = first.querySelector('.ogc-set-card-hdr .i'); if (t0) t0.textContent = n; if (i0) i0.textContent = this.ICON[n] || i0.textContent;
                groups[n].slice(1).forEach(c => { const h = c.querySelector('.ogc-set-card-hdr'); if (h) h.style.display = 'none'; });
                (ex[n] || []).forEach(r => body.appendChild(r));
            });
            this.sync();
        } catch (e) { App.Logger.error('CfgOgl.arrange', e); }
    },
    sync: function() { this._sync.forEach(f => { try { f(); } catch (_) { /* element usunięty */ } }); },
    css: '#ogc-settings-popup.ogc-cfg-side{left:auto!important;right:0!important;top:0!important;bottom:0!important;height:100vh!important;max-height:100vh!important;width:min(380px,100vw)!important;border-radius:0!important;border-width:0 0 0 1px!important;background:linear-gradient(192deg,#252e3a,#171c24 70%)!important;overflow:hidden!important;display:none;flex-direction:column;padding:14px 14px 10px!important}'
        + '#ogc-settings-popup.ogc-cfg-side[style*="display: block"]{display:flex!important}'
        + '#ogc-settings-popup.ogc-cfg-side>div[style*="overflow-y:auto"]{flex:1;max-height:none!important;min-height:0}'
        + '#ogc-settings-popup.ogc-cfg-side .ogc-set-card{background:transparent!important;border:0!important;margin-bottom:6px}'
        + '#ogc-settings-popup.ogc-cfg-side .ogc-set-card-hdr{background:none!important;border:0!important;padding:8px 2px 4px!important;text-transform:uppercase;letter-spacing:.6px}'
        + '#ogc-settings-popup.ogc-cfg-side .ogc-set-card-hdr .t{color:#3fd8ea!important;font:700 11px Arial}'
        + '#ogc-settings-popup.ogc-cfg-side .ogc-set-row{background:linear-gradient(#1c2535,#131b29);border:1px solid #232d3d;border-radius:4px;padding:4px 8px;margin-bottom:3px;min-height:26px;align-items:center}'
        + '#ogc-settings-popup.ogc-cfg-side .ogc-set-sublabel{color:#8298af;margin:6px 2px 3px}'
        + '#ogc-settings-popup.ogc-cfg-side #ogc-set-tabs{display:none!important}'
};
