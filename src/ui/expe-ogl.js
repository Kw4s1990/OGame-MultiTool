// ============================================================
//  [55.334] Ekspedycje — podstawowy widok w układzie jak w OGLight (ogl_stats), w kolorach MT.
//  Pasek dni miesiąca (wysokość = MSU z surowców), pierścień wyników, siatka statków 3×5, tabela sum
//  i opcje statystyk (wartość floty %, ignoruj straty). Dane: App.Features.Passive.expeStats.
// ============================================================
App.ExpeOgl = {
    ORDER: [202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 213, 214, 215, 218, 219],
    SH: { 202: 'transporterSmall', 203: 'transporterLarge', 204: 'fighterLight', 205: 'fighterHeavy', 206: 'cruiser', 207: 'battleship', 208: 'colonyShip', 209: 'recycler', 210: 'espionageProbe', 211: 'bomber', 213: 'destroyer', 214: 'deathstar', 215: 'interceptor', 218: 'reaper', 219: 'explorer' },
    NM: { 202: 'Mały transporter', 203: 'Duży transporter', 204: 'Lekki myśliwiec', 205: 'Ciężki myśliwiec', 206: 'Krążownik', 207: 'Okręt wojenny', 208: 'Statek kolonizacyjny', 209: 'Recykler', 210: 'Sonda szpiegowska', 211: 'Bombowiec', 213: 'Niszczyciel', 214: 'Gwiazda Śmierci', 215: 'Pancernik', 218: 'Rozpruwacz', 219: 'Pionier' },
    RES: { ressources: ['Surowce', '#3fd8ea', '◆'], shipwrecks: ['Statki', '#43c9a0', '▲'], nothing: ['Nic', '#8a97a8', '✕'], combatPirates: ['Bitwa (piraci)', '#f2c14e', '⚔'], combatAliens: ['Bitwa (obcy)', '#ff6b7a', '⚔'], navigation: ['Czas lotu', '#5b9dff', '◔'], darkmatter: ['Antymateria', '#a97bff', '◆'], trader: ['Handlarz', '#e8c662', '¤'], items: ['Przedmioty', '#e8c662', '★'], fleetLost: ['Strata floty', '#ff6b7a', '☠'] },
    st: { mode: 'm', ym: '', day: '' },
    _u: function(v) { v = +v || 0; const a = Math.abs(v), u = a >= 1e12 ? ['T', 1e12] : a >= 1e9 ? ['G', 1e9] : a >= 1e6 ? ['M', 1e6] : a >= 1e3 ? ['k', 1e3] : ['', 1]; return (u[1] === 1 ? String(Math.round(v)) : (v / u[1]).toFixed(u[1] >= 1e6 ? 2 : 1).replace('.', ',')) + (u[0] ? '<small>' + u[0] + '</small>' : ''); },
    _ymNow: function() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); },
    _range: function() {
        const s = this.st, d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = Math.floor(d0.getTime() / 1000);
        if (s.day) { const [y, m, d] = s.day.split('-').map(Number), a = Math.floor(new Date(y, m - 1, d).getTime() / 1000); return [a, a + 86399, 'day']; }
        if (s.mode === 'd') return [t0, t0 + 86399, 'day'];
        if (s.mode === 't') return [t0 - 6 * 86400, t0 + 86399, 'week'];
        if (s.mode === 'a') return [0, Infinity, 'all'];
        const [y, m] = (s.ym || this._ymNow()).split('-').map(Number); return [Math.floor(new Date(y, m - 1, 1).getTime() / 1000), Math.floor(new Date(y, m, 1).getTime() / 1000) - 1, 'month'];
    },
    _ic: function(cls, size) { const k = size / 48; return '<span class="xo-ic" style="width:' + size + 'px;height:' + size + 'px"><span class="' + cls + '" style="position:absolute;left:0;top:0;transform:scale(' + k + ');transform-origin:top left"></span></span>'; },
    html: function() {
        const P = App.Features.Passive, s = this.st, ym = s.ym || this._ymNow(), [Y, M] = ym.split('-').map(Number), nd = new Date(Y, M, 0).getDate(), R = this._range(), now = new Date();
        const mon = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'][M - 1] + ' ' + Y, ign = App.Storage.getBool('ogc_expe_ign_lost', false), ignF = App.Storage.getBool('ogc_expe_ign_fuel', false), rate = P.expeShipRate();
        const ck = [ym, ign, ignF, rate].join('|'), cc = this._dc; let days = [], mx = 0;
        if (cc && cc.k === ck && Date.now() - cc.t < 15000) { days = cc.days; mx = cc.mx; }   /* kliki w widoku nie liczą miesiąca od nowa (8000 wpisów ≈ 0,5 s) */
        else {
        for (let d = 1; d <= nd; d++) { const a = Math.floor(new Date(Y, M - 1, d).getTime() / 1000), x = P.expeStats(null, a, a + 86399), v = (x.n ? x.resMSU - x.lossMSU + x.fleetMSU * rate : 0) - (ignF ? 0 : App.Utils.msu(0, 0, x.conso)); days.push({ d: d, key: Y + '-' + M + '-' + d, v: v, n: x.n || (x.conso > 0 ? 1 : 0), fut: new Date(Y, M - 1, d) > now }); if (Math.abs(v) > mx) mx = Math.abs(v); }
        this._dc = { k: ck, t: Date.now(), days: days, mx: mx };
        }
        const A = P.expeStats(null, R[0], R[1]), fl = A.fleetMSU * rate, n = Math.max(1, A.n), co = A.conso || 0, cm = ignF ? 0 : co;
        const btn = (a, l, on) => '<button class="xo-b' + (on ? ' on' : '') + '" data-a="' + a + '">' + l + '</button>';
        let h = '<div class="xo-top" id="ogc-xo-head">' + btn('d', 'D', s.mode === 'd' && !s.day) + btn('t', 'T', s.mode === 't' && !s.day) + btn('m', 'M', s.mode === 'm' && !s.day) + btn('a', 'ALL', s.mode === 'a' && !s.day) + '<i class="xo-dot"></i>' + btn('p', '‹', 0) + '<span class="xo-mon">' + mon + '</span>' + btn('n', '›', 0) + '<button class="xo-b xo-an" data-a="legacy" title="Dawne okno: analiza, rytm fal, import z OGame Tracker">Analiza</button><button class="xo-x" data-a="x" title="Zamknij">✕</button></div>';
        h += '<div class="xo-bar">' + days.map(x => '<div class="xo-col' + (x.fut ? ' fut' : '') + (s.day === x.key ? ' sel' : '') + '" data-day="' + x.key + '" title="' + x.d + '.' + String(M).padStart(2, '0') + ' · ' + x.n + ' eksp. · ' + (x.n ? Math.round(x.v).toLocaleString('de-DE') + ' MSU' : 'brak') + '"><div class="xo-well"><i class="' + (x.v < 0 ? 'neg' : '') + '" style="height:' + (mx && x.n ? Math.max(4, Math.round(Math.abs(x.v) / mx * 100)) : 0) + '%"></i></div><span>' + x.d + '</span></div>').join('') + '</div>';
        const title = R[2] === 'all' ? 'Cała historia' : R[2] === 'month' ? mon : R[2] === 'week' ? 'Ostatnie 7 dni' : new Date(R[0] * 1000).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
        h += '<div class="xo-hrow"><b class="xo-title">' + title + '</b><div class="xo-opts"><button class="xo-o' + (ignF ? ' on' : '') + '" data-a="fuel" title="Ignoruj zużycie paliwa przez floty (' + (ignF ? 'włączone' : 'wyłączone') + ')">⛽</button><button class="xo-o' + (ign ? ' on' : '') + '" data-a="lost" title="Ignoruj statki stracone w ekspedycjach (' + (ign ? 'włączone' : 'wyłączone') + ')">☠</button><button class="xo-o xo-pct" data-a="pct" title="Wartość znalezionej floty (%) — kliknij, by zmienić">🚀<em>' + Math.round(rate * 100) + '%</em></button></div></div>';
        const keys = Object.keys(A.byResult).sort((a, b) => A.byResult[b] - A.byResult[a]), tot = A.n || 1;
        let arcs = '', ang = 0; const r = 78, C = 2 * Math.PI * r;
        keys.forEach(k => { const f = A.byResult[k] / tot, col = (this.RES[k] || ['', '#8a97a8'])[1]; arcs += '<circle cx="100" cy="100" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="22" stroke-dasharray="' + (f * C).toFixed(2) + ' ' + (C - f * C).toFixed(2) + '" stroke-dashoffset="' + (-ang * C).toFixed(2) + '" transform="rotate(-90 100 100)"/>'; ang += f; });
        h += '<div class="xo-mid"><div class="xo-pie"><svg viewBox="0 0 200 200" width="200" height="200"><circle cx="100" cy="100" r="78" fill="none" stroke="#1a2230" stroke-width="22"/>' + arcs + '<circle cx="100" cy="100" r="62" fill="none" stroke="rgba(63,216,234,.18)" stroke-width="6"/><text x="100" y="98" text-anchor="middle" fill="#dce9f6" font-size="24" font-weight="700">' + A.n + '</text><text x="100" y="118" text-anchor="middle" fill="#dce9f6" font-size="13">Ekspedycje</text></svg><div class="xo-leg">'
            + keys.map(k => { const c = this.RES[k] || [k, '#8a97a8', '•']; return '<div><i style="color:' + c[1] + '">' + c[2] + '</i><span>' + c[0] + '</span><b>' + A.byResult[k] + '</b><em>' + (A.byResult[k] / tot * 100).toFixed(2).replace('.', ',') + '%</em></div>'; }).join('') + '</div></div>';
        h += '<div class="xo-ships">' + this.ORDER.map(k => '<div title="' + this.NM[k] + '">' + this._ic('sprite sprite_small small ' + this.SH[k], 40) + '<span>' + this._u(A.ships[k] || 0) + '</span></div>').join('') + '</div></div>';
        const cell = (c, v, neg) => '<div class="' + c + (neg ? ' neg' : '') + '">' + (v == null ? '–' : this._u(v)) + '</div>';
        const row = (lab, cnt, m, k, d, msu, dm, art, neg) => '<div class="xo-r"><div class="xo-rh">' + lab + '</div>' + cell('xw', cnt) + cell('xm', m, neg) + cell('xc', k, neg) + cell('xd', d, neg) + cell('xu', msu, neg) + cell('xq', dm) + cell('xa', art) + '</div>';
        const art = A.art ? (typeof A.art === 'number' ? A.art : (A.art.n != null ? A.art.n : Object.keys(A.art).length)) : 0;
        h += '<div class="xo-sum"><div class="xo-r xo-hd"><div></div><div><svg width="22" height="22" viewBox="0 0 24 24"><path d="M3 11.2 21 3l-5.6 18-4.1-6.4z" fill="#dce9f6"/></svg></div><div>' + this._ic('resourceIcon metal', 26) + '</div><div>' + this._ic('resourceIcon crystal', 26) + '</div><div>' + this._ic('resourceIcon deuterium', 26) + '</div><div class="xu">MSU</div><div>' + this._ic('resourceIcon darkmatter', 26) + '</div><div class="xa">Art.</div></div>'
            + row('Ekspedycje', A.n, A.m, A.c, A.d, A.resMSU, A.dm, art)
            + row('Średnia', A.n, A.m / n, A.c / n, A.d / n, A.resMSU / n, A.dm / n, null)
            + row('Zużycie paliwa', null, null, null, -co, -App.Utils.msu(0, 0, co), null, null, true)
            + row('Straty floty', null, -A.lM, -A.lC, -A.lD, -A.lossMSU, null, null, true)
            + row('Razem', A.n, A.m - A.lM, A.c - A.lC, A.d - A.lD - cm, A.resMSU - A.lossMSU + fl - App.Utils.msu(0, 0, cm), A.dm, art) + '</div>';
        return h;
    },
    css: '#ogc-xo{position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:99999999;box-sizing:border-box;width:940px;max-width:97vw;max-height:92vh;overflow:auto;padding:16px 18px 18px;border-radius:8px;background:linear-gradient(#293746,#212a36 10px,#171c25 60px);border:1px solid #1d3552;color:#dce9f6;font:13px Arial,sans-serif;box-shadow:0 24px 70px rgba(0,0,0,.75)}'
        + '#ogc-xo button{all:unset;box-sizing:border-box;cursor:pointer}#ogc-xo small{font-size:.72em;margin-left:2px;opacity:.8}'
        + '#ogc-xo .xo-top{display:flex;align-items:center;gap:6px;margin-bottom:14px;cursor:move}#ogc-xo .xo-b{min-width:34px;height:28px;padding:0 10px;border-radius:4px;background:linear-gradient(#1c2535,#131b29);border:1px solid #232d3d;color:#a9c4ff;text-align:center;font:700 12px/26px Arial}#ogc-xo .xo-b:hover{border-color:#3fd8ea;color:#fff}#ogc-xo .xo-b.on{border-color:#3fd8ea;color:#3fd8ea;background:#12354a}#ogc-xo .xo-dot{width:6px;height:6px;border-radius:50%;background:#2a3a50;margin:0 4px}#ogc-xo .xo-mon{min-width:90px;text-align:center;font-weight:700;color:#dce9f6;font-size:14px}#ogc-xo .xo-an{margin-left:auto;color:#8298af}#ogc-xo .xo-x{width:30px;height:28px;text-align:center;line-height:26px;color:#8298af;font-size:16px}#ogc-xo .xo-x:hover{color:#ff6b7a}'
        + '#ogc-xo .xo-bar{display:flex;gap:4px;padding:10px 10px 8px;border-radius:6px;background:linear-gradient(#131a25,#0e131b);border:1px solid #1d2b3b;margin-bottom:12px}#ogc-xo .xo-col{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:3px 0 2px;border:2px solid transparent;border-radius:5px;cursor:pointer}#ogc-xo .xo-well{width:100%;height:60px;background:#0b0f15;border-radius:3px;display:flex;align-items:flex-end;overflow:hidden}#ogc-xo .xo-well i{display:block;width:100%;background:#35cf95;border-radius:2px 2px 0 0}#ogc-xo .xo-well i.neg{background:#e14848}#ogc-xo .xo-col span{font:700 12px Arial;color:#dce9f6}#ogc-xo .xo-col.fut span{color:#566579}#ogc-xo .xo-col:hover{border-color:#2f5d6e}#ogc-xo .xo-col.sel{border-color:#3fd8ea}#ogc-xo .xo-col.sel span{color:#3fd8ea;text-decoration:underline}'
        + '#ogc-xo .xo-hrow{position:relative;display:flex;justify-content:center;align-items:center;margin:2px 0 12px}#ogc-xo .xo-title{font:700 13px Arial;color:#3fd8ea}#ogc-xo .xo-opts{position:absolute;right:0;top:-8px;display:flex;gap:2px;padding:4px 6px;border-radius:6px;background:linear-gradient(#1c2535,#131b29);border:1px solid #232d3d}#ogc-xo .xo-o{min-width:28px;height:26px;text-align:center;line-height:26px;font-size:15px;color:#6b7a8d;border-radius:4px}#ogc-xo .xo-o.on{color:#3fd8ea}#ogc-xo .xo-o:hover{background:#12354a}#ogc-xo .xo-pct{display:flex;align-items:center;gap:2px;color:#a9c4ff}#ogc-xo .xo-pct em{font:700 11px Arial;font-style:normal;color:#dce9f6}#ogc-xo .xo-o input{width:42px;background:#0b0f15;border:1px solid #3fd8ea;border-radius:3px;color:#dce9f6;font:700 11px Arial;padding:2px 3px}'
        + '#ogc-xo .xo-mid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-bottom:16px}#ogc-xo .xo-pie{display:flex;align-items:center;gap:14px;padding:12px;border-radius:6px;background:linear-gradient(#1c2535,#131b29);border:1px solid #232d3d}#ogc-xo .xo-pie svg{flex:none}#ogc-xo .xo-leg{flex:1;display:flex;flex-direction:column;gap:6px;min-width:0}#ogc-xo .xo-leg div{display:grid;grid-template-columns:18px 1fr auto 52px;gap:6px;align-items:center}#ogc-xo .xo-leg i{font-style:normal;text-align:center}#ogc-xo .xo-leg span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ogc-xo .xo-leg b{font-variant-numeric:tabular-nums}#ogc-xo .xo-leg em{font-style:normal;font-size:11px;color:#8298af;text-align:right}'
        + '#ogc-xo .xo-ships{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}#ogc-xo .xo-ships>div{display:flex;align-items:center;gap:8px;height:42px;padding-right:10px;border-radius:4px;background:linear-gradient(#1c2535,#131b29);border:1px solid #232d3d;overflow:hidden}#ogc-xo .xo-ships>div>span{flex:1;text-align:right;font:700 13px Arial;font-variant-numeric:tabular-nums}#ogc-xo .xo-ic{display:inline-block;position:relative;overflow:hidden;flex:none;border-radius:3px}'
        + '#ogc-xo .xo-sum{display:grid;gap:4px;font-variant-numeric:tabular-nums}#ogc-xo .xo-r{display:grid;grid-template-columns:128px repeat(7,minmax(0,1fr));gap:4px;align-items:stretch}#ogc-xo .xo-r>div{display:flex;align-items:center;justify-content:center;height:28px;border-radius:4px;background:linear-gradient(#1c2535,#131b29);border:1px solid #232d3d;font:700 13px Arial}#ogc-xo .xo-r>.xo-rh{color:#dce9f6;font-weight:400}#ogc-xo .xo-hd>div{background:none;border:0;height:34px;color:#dce9f6}#ogc-xo .xw{color:#fff}#ogc-xo .xm{color:#b4bfcc}#ogc-xo .xc{color:#74d8ee}#ogc-xo .xd{color:#3fd49a}#ogc-xo .xu{color:#dce9f6}#ogc-xo .xq{color:#a97bff}#ogc-xo .xa{color:#f2c14e}#ogc-xo .neg{color:#ff6b7a!important}'
        + '@media(max-width:760px){#ogc-xo{left:0!important;top:0!important;transform:none!important;width:100vw;max-width:100vw;max-height:100vh;border-radius:0;padding:10px 8px;font-size:12px}#ogc-xo .xo-mid{grid-template-columns:minmax(0,1fr)}#ogc-xo .xo-pie{flex-direction:column}#ogc-xo .xo-r{grid-template-columns:70px repeat(7,minmax(0,1fr));gap:2px}#ogc-xo .xo-r>div{font-size:11px;padding:0 1px}#ogc-xo .xo-bar{gap:1px;padding:6px 4px}#ogc-xo .xo-col span{font-size:9px}#ogc-xo .xo-ships>div{height:36px;padding-right:6px}#ogc-xo .xo-top{flex-wrap:wrap}}',
    _pct: function(btn) {
        const em = btn.querySelector('em'); if (!em || btn.querySelector('input')) return;
        const inp = document.createElement('input'); inp.type = 'text'; inp.value = String(Math.round(App.Features.Passive.expeShipRate() * 100)); em.replaceWith(inp); inp.focus(); inp.select();
        const done = ok => { if (ok) { const v = Math.max(0, Math.min(100, parseFloat(String(inp.value).replace(',', '.')) || 0)); App.Storage.setRaw('ogc_expe_ship_pct', String(v)); } this.refresh(); };
        inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') done(true); else if (e.key === 'Escape') done(false); });
        inp.addEventListener('blur', () => done(true)); inp.addEventListener('click', e => e.stopPropagation());
    },
    toggle: function() { const el = document.getElementById('ogc-xo'); if (el) el.remove(); else this.open(); },
    open: function() {
        let el = document.getElementById('ogc-xo'); if (el) { el.remove(); }
        if (!document.getElementById('ogc-xo-css')) { const st = document.createElement('style'); st.id = 'ogc-xo-css'; st.textContent = this.css; document.head.appendChild(st); }
        el = document.createElement('div'); el.id = 'ogc-xo'; document.body.appendChild(el);
        const draw = () => { el.innerHTML = this.html(); };
        el.addEventListener('click', ev => {
            const b = ev.target.closest('[data-a]'), dy = ev.target.closest('[data-day]'), s = this.st;
            if (b && b.dataset.a === 'pct') { this._pct(b); return; }
            if (dy) { s.day = s.day === dy.dataset.day ? '' : dy.dataset.day; draw(); return; }
            if (!b) return; const a = b.dataset.a;
            if (a === 'x') { el.remove(); return; }
            if (a === 'legacy') { el.remove(); if (App.UI.openExpePopupLegacy) App.UI.openExpePopupLegacy(); return; }
            if (a === 'fuel') { App.Storage.setRaw('ogc_expe_ign_fuel', App.Storage.getBool('ogc_expe_ign_fuel', false) ? 'false' : 'true'); try { const cb = document.getElementById('ogc-set-expe-fuel'); if (cb) cb.checked = App.Storage.getBool('ogc_expe_ign_fuel', false); } catch (_) { /* brak okna ustawień */ } draw(); return; }
            if (a === 'lost') { App.Storage.setRaw('ogc_expe_ign_lost', App.Storage.getBool('ogc_expe_ign_lost', false) ? 'false' : 'true'); try { const cb = document.getElementById('ogc-set-expe-lost'); if (cb) cb.checked = App.Storage.getBool('ogc_expe_ign_lost', false); } catch (_) { /* brak okna ustawień */ } draw(); return; }
            if (a === 'p' || a === 'n') { const [y, m] = (s.ym || this._ymNow()).split('-').map(Number), d = new Date(y, m - 1 + (a === 'n' ? 1 : -1), 1); s.ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); s.mode = 'm'; s.day = ''; }
            else { s.mode = a; s.day = ''; if (a === 'm') s.ym = ''; }
            draw();
        });
        this._draw = draw; draw();
    },
    refresh: function() { if (this._draw && document.getElementById('ogc-xo')) this._draw(); }
};
