App.PlanetList = {
    ON_KEY: 'ogc_pl_store', WARN: 0.9,
    on: function() { return App.Storage.getRaw(this.ON_KEY, 'true') !== 'false'; },
    // Pojemność magazynów bieżącej planety / księżyca z dymków surowców gry („Pojemność magazynu” = 2. wiersz).
    _capture: function() {
        try { const co = (document.querySelector('meta[name="ogame-planet-coordinates"]') || {}).content, ty = (document.querySelector('meta[name="ogame-planet-type"]') || {}).content; if (!co) return;

            try { const df = document.getElementById('diameterContentField'), fm = df && /(\d+)\s*\/\s*(\d+)/.exec(df.textContent || ''); if (fm && +fm[2] > 0) { const fk = '[' + co + ']' + (ty === 'moon' ? 'm' : ''), FR = App.Storage.get('ogc_planet_resources', {}) || {}, cur = (FR[fk] || {}).fields;
                if (!cur || cur[0] !== +fm[1] || cur[1] !== +fm[2]) { FR[fk] = Object.assign({}, FR[fk] || {}, { fields: [+fm[1], +fm[2]] }); App.Storage.set('ogc_planet_resources', FR); } } } catch (_) { /* brak pola na tej stronie */ }
            const cap = {}; let any = false;
            [['m', 'metal_box'], ['c', 'crystal_box'], ['d', 'deuterium_box']].forEach(([k, id]) => { const el = document.getElementById(id); if (!el) return;
                const t = String(el.getAttribute('data-tooltip-title') || el.getAttribute('title') || ''), nums = [];
                t.replace(/<td[^>]*>(?:\s*<[^>]+>)*\s*([+\-]?[\d.,\s ]+)/g, (_, n) => { nums.push(parseInt(String(n).replace(/[^\d]/g, ''), 10) || 0); return _; });
                if (nums.length >= 3 && nums[1] > 0) { cap[k] = nums[1]; any = true; } });
            if (!any) return; const key = '[' + co + ']' + (ty === 'moon' ? 'm' : ''), R = App.Storage.get('ogc_planet_resources', {}) || {};
            R[key] = Object.assign({}, R[key] || {}, { cap: cap, capTs: Date.now() }); if (ty === 'moon') R[key].isMoon = true; App.Storage.set('ogc_planet_resources', R);
        } catch (e) { App.Logger.error('PlanetList.capture', e); }
    },
    // Planety z listy gry (także przerobionej przez OGL): id, współrzędne, nazwa, linki, księżyc, budowa.
    planets: function() {
        const out = []; document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
            const a = sp.querySelector('a.planetlink'), ko = sp.querySelector('.planet-koords'), nm = sp.querySelector('.planet-name'), img = sp.querySelector('img.planetPic, .planetPic'), ml = sp.querySelector('a.moonlink');
            const co = ko ? (String(ko.textContent).match(/\[?\d+:\d+:\d+\]?/) || [''])[0].replace(/^\[?/, '[').replace(/\]?$/, ']') : ''; if (!a || !co) return;
            const mi = ml && ml.querySelector('img');
            // Ikona budowy: gra stawia ikonę PLANETY za linkiem księżyca — księżyc = ikona z klasą „moon” albo prowadząca do księżyca.
            const cpOf = h => (String(h || '').match(/[?&]cp=(\d+)/) || [])[1] || '', mcp = ml ? cpOf(ml.getAttribute('href')) : '', bld = { p: false, m: false };
            sp.querySelectorAll('.constructionIcon').forEach(ci => { if (ml && (ci.classList.contains('moon') || ml.contains(ci) || (mcp && cpOf(ci.getAttribute('href')) === mcp))) bld.m = true; else bld.p = true; });
            out.push({ id: (sp.id || '').replace(/\D/g, ''), coords: co, name: nm ? nm.textContent.trim() : co, href: a.getAttribute('href'), img: img ? img.getAttribute('src') : '',
                cur: sp.classList.contains('hightlightPlanet'), build: bld.p,
                moon: ml ? { href: ml.getAttribute('href'), img: mi ? mi.getAttribute('src') : '', cur: sp.classList.contains('hightlightMoon'), build: bld.m } : null });
        });
        return out;
    },
    _capOf: lvl => 5000 * Math.floor(2.5 * Math.exp(20 * (+lvl || 0) / 33)),   // pojemność magazynu (wzór gry)
    _f: function(v) { v = Math.max(0, v || 0); return v >= 1e9 ? (v / 1e9).toFixed(2).replace('.', ',') + ' mld' : v >= 1e6 ? (v / 1e6).toFixed(1).replace('.', ',') + ' mln' : v >= 1e3 ? Math.round(v / 1e3) + ' tys.' : String(Math.round(v)); },
    // Liczba z OGL: <span class="ogl_unit"><span>1.6</span><span class="ogl_suffix">G</span></span>
    _oglNum: function(el) {
        const u = el && el.querySelector('.ogl_unit'); if (!u) return null; const sp = u.querySelectorAll('span'); if (!sp.length) return null;
        const n = parseFloat(String(sp[0].textContent).replace(',', '.')); if (!isFinite(n)) return null;
        const s = String((sp[1] || {}).textContent || '').trim().toUpperCase(), mul = { K: 1e3, M: 1e6, G: 1e9, B: 1e9, T: 1e12, MLD: 1e9, MLN: 1e6 }[s] || 1; return n * mul;
    },
    // Stan, pojemność i produkcja magazynu (k = m / c / d) planety albo księżyca.

    _store: function(key, k, shown, own, snapshot, now) {
        const R = snapshot || this._Rc || App.EmpireData.records(), r = R[key]; if (!r) return null;
        const sid = { m: '22', c: '23', d: '24' }[k], pk = { m: 'prodM', c: 'prodC', d: 'prodD' }[k], b = r.bld || {};
        const cap = (r.cap && +r.cap[k] > 0) ? +r.cap[k] : b[sid] != null ? this._capOf(b[sid]) : 0; if (!(cap > 0)) return null;
        const prod = (r.isMoon || /m$/.test(String(key))) ? 0 : (+r[pk] || 0), h = Math.max(0, ((now || Date.now()) - (r.ts || now || Date.now())) / 3600000);   // księżyc nie produkuje — stan stały

        const mine = own && r[k] != null && isFinite(+r[k]) && r.ts > 0;
        const v0 = +r[k] || 0, v = shown != null && !mine ? shown : v0 >= cap ? v0 : Math.min(cap, v0 + prod * h);
        return { v: v, cap: cap, f: v / cap, prod: prod };
    },
    // Stan surowców planety teraz (dla Celów): zapis + produkcja od zapisu, nie ponad magazyn.
    _res: function(r) {
        if (!r) return null; const h = Math.max(0, (Date.now() - (r.ts || Date.now())) / 3600000), b = r.bld || {}, out = {};
        [['m', 'prodM', '22'], ['c', 'prodC', '23'], ['d', 'prodD', '24']].forEach(([k, pk, sid]) => {
            const pr = r.isMoon ? 0 : (+r[pk] || 0), cap = (r.cap && +r.cap[k] > 0) ? +r.cap[k] : b[sid] != null ? this._capOf(b[sid]) : 0, v0 = +r[k] || 0, v = cap && v0 < cap ? Math.min(cap, v0 + pr * h) : v0 + (cap ? 0 : pr * h);
            out[k] = v; out[k + 'f'] = cap ? v / cap : null; });
        return out;
    },
    _tip: function(nm, s) {
        const left = s.prod > 0 && s.v < s.cap ? (s.cap - s.v) / s.prod : 0, hh = Math.floor(left), mm = Math.round((left - hh) * 60);
        return nm + ': ' + this._f(s.v) + ' / ' + this._f(s.cap) + ' (' + Math.round(s.f * 100) + '%)' + (s.f > 1.001 ? ' — ponad pojemność magazynu' : s.f >= 0.999 ? ' — magazyn pełny' : left > 0 ? ' · pełny za ' + (hh >= 24 ? Math.floor(hh / 24) + 'd ' + (hh % 24) + 'g' : hh + 'g ' + mm + 'min') : '');
    },
    _bar: function(s) { const cl = s.f >= 0.999 ? ' full' : s.f >= this.WARN ? ' warn' : ''; return '<i class="ogc-sb' + cl + '"><b style="width:' + Math.min(100, Math.round(s.f * 100)) + '%"></b></i>'; },
    css: '.ogc-sb{display:block;height:3px;margin-top:1px;background:rgba(255,255,255,.08);border-radius:2px;overflow:hidden;pointer-events:none}.ogc-sb b{display:block;height:100%;background:#4f8fc9;border-radius:2px}'
        + '.ogc-sb.warn b{background:#f2c14e}.ogc-sb.full b{background:#ff5a5a}.ogl_metal .ogc-sb b{background:#a9b4c2}.ogl_crystal .ogc-sb b{background:#6fa8ff}.ogl_deut .ogc-sb b{background:#4fd18f}'
        + '.ogl_metal .ogc-sb.warn b,.ogl_crystal .ogc-sb.warn b,.ogl_deut .ogc-sb.warn b{background:#f2c14e}.ogl_metal .ogc-sb.full b,.ogl_crystal .ogc-sb.full b,.ogl_deut .ogc-sb.full b{background:#ff5a5a}'
        + '.ogc-sb.none{background:repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 3px,transparent 3px 6px)}.ogc-store{display:flex;gap:2px;width:100%;margin-top:1px}.ogc-store .ogc-sb{flex:1}'

        + 'body.ogc-pl-store #planetList .smallplanet{height:48px!important}body.ogc-pl-store #planetList .smallplanet .ogl_available{row-gap:1px}'

        + '#planetList a.moonlink{position:relative}#planetList .ogc-moonfleet{position:absolute;right:-3px;top:-3px;z-index:3;min-width:12px;height:12px;padding:0 2px;box-sizing:border-box;border-radius:6px;background:#1f6f43;border:1px solid #63e0a1;color:#fff;font:700 8px/10px Arial,sans-serif;text-align:center;pointer-events:auto;cursor:help;box-shadow:0 0 0 1px rgba(0,0,0,.6)}',
    decorate: function() {
        const hasOgl = App.Utils.hasOGL() && !!document.querySelector('#planetList .ogl_available'); document.body.classList.toggle('ogc-pl-store', this.on() && hasOgl);
        if (!this.on()) { document.querySelectorAll('.ogc-sb, .ogc-store, .ogc-moonfleet').forEach(x => x.remove()); return; }
        if (!document.getElementById('ogc-store-css')) { const st = document.createElement('style'); st.id = 'ogc-store-css'; st.textContent = this.css; (document.head || document.documentElement).appendChild(st); }
        const NM = { m: 'Metal', c: 'Kryształ', d: 'Deuter' }, OGL = { m: 'ogl_metal', c: 'ogl_crystal', d: 'ogl_deut' };
        this._Rc = App.EmpireData.records();
        const FB = App.Storage.get('ogc_fleet_by_planet', {}) || {}, C = App.Config.costs || {};
        try {
        document.querySelectorAll('#planetList .smallplanet').forEach(sp => {
            const ko = sp.querySelector('.planet-koords'), co = ko ? (String(ko.textContent).match(/\d+:\d+:\d+/) || [''])[0] : ''; if (!co) return;
            {
                const ml = sp.querySelector('a.moonlink'), ships = FB['[' + co + ']m'] || {}, ids = Object.keys(ships).filter(id => +ships[id] > 0), n = ids.reduce((a, id) => a + (+ships[id] || 0), 0);
                let mb = ml && ml.querySelector(':scope > .ogc-moonfleet');
                if (!ml || !n) { if (mb) mb.remove(); }
                else { const txt = n >= 1e6 ? Math.round(n / 1e5) / 10 + 'M' : n >= 1e3 ? Math.round(n / 100) / 10 + 'k' : String(n), tip = 'Na księżycu stacjonuje ' + n.toLocaleString('pl-PL') + ' statków (ostatni znany stan):\n' + ids.map(id => ((C[id] && C[id].name) || id) + ': ' + (+ships[id]).toLocaleString('pl-PL')).join('\n');
                    if (!mb) { mb = document.createElement('span'); mb.className = 'ogc-moonfleet'; ml.appendChild(mb); } if (mb.textContent !== txt) mb.textContent = txt; if (mb.title !== tip) mb.title = tip; }
            }
            [['a.planetlink', ''], ['a.moonlink', 'm']].forEach(([sel, suf]) => {
                const link = sp.querySelector(sel); if (!link) return; const key = '[' + co + ']' + suf, av = link.querySelector('.ogl_available');
                if (av) {   // OGL: pasek pod jego liczbą
                    ['m', 'c', 'd'].forEach(k => { const el = av.querySelector('.' + OGL[k]); if (!el) return; const s = this._store(key, k, this._oglNum(el), true); let bar = el.querySelector(':scope > .ogc-sb');
                        if (suf && (!s || !(s.v > 0))) { if (bar) bar.remove(); el.removeAttribute('title'); return; }
                        if (!s) { const h0 = '<i class="ogc-sb none"></i>'; if (!bar || bar.outerHTML !== h0) { if (bar) bar.remove(); el.insertAdjacentHTML('beforeend', h0); } el.title = NM[k] + ': brak pojemności magazynu — otwórz raz Podgląd imperium (wszystkie planety) albo tę planetę'; return; }   // [v54.945]
                        const h = this._bar(s); if (!bar || bar.outerHTML !== h) { if (bar) bar.remove(); el.insertAdjacentHTML('beforeend', h); } el.title = this._tip(NM[k], s); });
                } else if (!suf) {   // gra bez OGL: trzy paski pod nazwą planety
                    const S = ['m', 'c', 'd'].map(k => this._store(key, k)); let box = link.querySelector('.ogc-store');
                    if (!S.some(Boolean)) { if (box) box.remove(); return; }
                    const h = '<span class="ogc-store" title="' + S.map((s, i) => s ? this._tip(NM['mcd'[i]], s) : '').filter(Boolean).join('\n') + '">' + S.map(s => s ? this._bar(s) : '<i class="ogc-sb"></i>').join('') + '</span>';
                    if (!box || box.outerHTML !== h) { if (box) box.remove(); link.insertAdjacentHTML('beforeend', h); }
                }
            });
        });
        } finally { this._Rc = null; }
    },
    setup: function() {
        try {
            this._capture(); this.decorate();
            const pl = document.getElementById('planetList');

            //   zamiast tego najpóźniej 300 ms po zmianie dorysowujemy paski (bez zmian = bez ruszania DOM, więc bez pętli).
            let pend = false; const run = () => { pend = false; try { this.decorate(); } catch (e) { App.Logger.error('PlanetList.decorate', e); } };
            if (pl) new MutationObserver(() => { if (!pend) { pend = true; setTimeout(run, 300); } }).observe(pl, { childList: true, subtree: true, characterData: true });
            setInterval(() => { if (!document.hidden) run(); }, 2000);   // [v54.986] paski z naszego wydobycia — co 2 s
        } catch (e) { App.Logger.error('PlanetList.setup', e); }
    }
};

// ============================================================
//   Tylko dane już zapisane przez skrypt (nic nie jest pobierane ani wysyłane):
//     • planety: ogc_planet_resources (Imperium / odwiedzone planety) — kopalnie, temperatura, produkcja,
//     • punkty: ogc_points_log (migawka z Analizy konta),
//     • badania: ogc_research_levels,
//     • formy życia: ogc_amort_lft (Bonusy FŻ), ogc_planet_resources.lfb i ogc_amort_fresh.lft (poziomy).
//   Tekst trafia do pola podglądu i do schowka po kliknięciu „Kopiuj”.
// ============================================================
App.Features.AccountExport = {
    CFG_KEY: 'ogc_export_cfg',
    SECTIONS: [['planets', 'Kopalnie'], ['prod', 'Produkcja na dobę'], ['points', 'Punkty i miejsca'], ['research', 'Badania (wszystkie)'], ['lf', 'Formy życia: wzmocnienia (bonusy %)'], ['lfdet', 'Formy życia: budynki i badania']],
    cfg: function() {
        const c = Object.assign({ fmt: 'discord' }, App.Storage.get(this.CFG_KEY, {}) || {}); c.sec = Object.assign({}, c.sec || {});
        this.SECTIONS.forEach(s => { if (c.sec[s[0]] == null) c.sec[s[0]] = s[0] !== 'lfdet'; }); return c;   // szczegóły FŻ są długie — domyślnie wyłączone
    },
    saveCfg: function(c) { App.Storage.set(this.CFG_KEY, c); },
    _n: function(v) { return Math.round(+v || 0).toLocaleString('pl-PL'); },
    _k: function(v) {
        v = +v || 0; const a = Math.abs(v);
        if (a >= 1e9) return (v / 1e9).toFixed(2).replace('.', ',') + ' mld';
        if (a >= 1e6) return (v / 1e6).toFixed(1).replace('.', ',') + ' mln';
        if (a >= 1e3) return (v / 1e3).toFixed(0) + ' tys.';
        return String(Math.round(v));
    },
    // Planety (bez księżyców) w kolejności z listy gry, potem reszta wg współrzędnych.
    planets: function() {
        const pr = App.Storage.get('ogc_planet_resources', {}) || {};
        const keys = Object.keys(pr).filter(k => /^\[\d+:\d+:\d+\]$/.test(k) && !(pr[k] || {}).isMoon);
        //   temperatur, nazwy z listy planet gry / Ustawień surowców. Planeta bez znanych kopalń nie zaniża średniej.
        const fr = App.Storage.get('ogc_amort_fresh', {}) || {}, tc = App.Storage.get('ogc_planet_temp_cache', {}) || {}, rs = App.Storage.get('ogc_amort_rs', {}) || {};
        let dom = []; try { dom = App.PlanetList && App.PlanetList.planets ? App.PlanetList.planets() : []; } catch (e) { dom = []; }
        const order = dom.map(p => p.coords), names = {}; dom.forEach(p => { if (p.name && p.name !== p.coords) names[p.coords] = p.name; });
        const num = k => k.replace(/\D+/g, ' ').trim().split(' ').map(x => ('000' + x).slice(-3)).join('');
        keys.sort((a, b) => { const ia = order.indexOf(a), ib = order.indexOf(b); if (ia >= 0 || ib >= 0) return (ia < 0 ? 1e3 : ia) - (ib < 0 ? 1e3 : ib); return num(a) < num(b) ? -1 : 1; });
        return keys.map(k => {
            const r = pr[k] || {}, b = r.bld || {}, F = fr[k] || {}, R = rs[k] || {}, lv = id => { const v = F.mines && F.mines[id] != null ? F.mines[id] : (b[id] != null ? b[id] : (R.lvl || {})[id]); return parseInt(v, 10) || 0; };
            let T = r.temp != null ? Number(r.temp) : NaN; if (!isFinite(T)) { const t = tc[k]; T = Number(t && typeof t === 'object' ? (t.max != null ? t.max : t.temp) : t); }
            const m = lv('1'), c = lv('2'), d = lv('3');
            return { coords: k, name: names[k] || r.name || R.name || '', m: m, c: c, d: d, known: !!(m || c || d), temp: isFinite(T) ? Math.round(T) : null,
                pm: (+r.prodM || 0) * 24, pc: (+r.prodC || 0) * 24, pd: (+r.prodD || 0) * 24, crawl: +r.crawlers || +F.crawl || 0,
                lfb: Object.assign({}, r.lfb || {}, F.lfb || {}), lft: F.lft || {} };
        });
    },
    _pct: function(v) { v = +v || 0; return (v > 0 ? '+' : '') + (Math.round(v * 100) / 100).toString().replace('.', ',') + '%'; },
    _lfName: function(id) { return (App.Utils.gameName && App.Utils.gameName(id)) || (App.Config.lfNames && App.Config.lfNames[id]) || ((App.Config.costs && App.Config.costs[id] || {}).name || '').replace(/\s*\([LRMK]\)$/, '') || ('#' + id); },
    RESEARCH: [['energy_tech', 113, 'Energia'], ['laser_tech', 120, 'Laser'], ['ion_tech', 121, 'Jony'], ['hyper_tech', 114, 'Hiperprzestrzeń'], ['plasma_tech', 122, 'Plazma'], ['espionage', 106, 'Szpiegostwo'],
        ['computer', 108, 'Komputery'], ['astro', 124, 'Astrofizyka'], ['irn', 123, 'SMBI'], ['gravity', 199, 'Grawitony'], ['comb_drive', 115, 'Napęd spalinowy'], ['imp_drive', 117, 'Napęd impulsowy'],
        ['hyper_drive', 118, 'Napęd nadprzestrzenny'], ['weapons', 109, 'Bojowa'], ['shields', 110, 'Ochrona'], ['armor', 111, 'Opancerzenie'], ['expedition', 125, 'Ekspedycje']],
    _gn: function(id, fb) { return (App.Utils.gameName && App.Utils.gameName(id)) || fb; },
    build: function(fmt, sec) {
        const c = this.cfg(); fmt = fmt || c.fmt; sec = sec || c.sec;
        const bb = fmt === 'bbcode', B = s => bb ? '[b]' + s + '[/b]' : '**' + s + '**';
        const meta = n => (document.querySelector('meta[name="' + n + '"]') || {}).content || '';
        const who = [meta('ogame-player-name'), meta('ogame-universe-name') || (location.host.split('.')[0] || '')].filter(Boolean).join(' · ');
        const today = new Date().toLocaleDateString('pl-PL');
        const out = [B('Konto' + (who ? ' — ' + who : '')) + ' (' + today + ')'];
        const add = (title, lines) => { if (!lines.length) return; out.push(''); out.push(B(title)); if (bb) { out.push('[list]'); lines.forEach(l => out.push('[*]' + l)); out.push('[/list]'); } else lines.forEach(l => out.push(l)); };
        const pl = this.planets();
        const kn = pl.filter(p => p.known), avg = k => kn.length ? (kn.reduce((a, p) => a + p[k], 0) / kn.length).toFixed(1).replace('.', ',') : '0';
        // [v54.923] Tylko całe konto (bez rozbijania na planety).
        const sum = k => kn.reduce((a, p) => a + p[k], 0), crawl = pl.reduce((a, p) => a + p.crawl, 0);
        if (sec.planets) add('Kopalnie (' + kn.length + (kn.length < pl.length ? ' z ' + pl.length : '') + ' planet)', kn.length ? ['Średnio: Metal ' + avg('m') + ' · Kryształ ' + avg('c') + ' · Deuter ' + avg('d'),
            'Razem poziomów: Metal ' + sum('m') + ' · Kryształ ' + sum('c') + ' · Deuter ' + sum('d') + (crawl ? ' · pełzacze ' + this._n(crawl) : '')] : ['brak danych — kliknij „odśwież” nad listą planet albo otwórz Imperium']);
        if (sec.prod) {
            const t = pl.reduce((a, p) => { a.m += p.pm; a.c += p.pc; a.d += p.pd; return a; }, { m: 0, c: 0, d: 0 });
            const known = pl.filter(p => p.pm || p.pc || p.pd).length;
            add('Produkcja na dobę', known ? ['Metal ' + this._k(t.m) + ' · Kryształ ' + this._k(t.c) + ' · Deuter ' + this._k(t.d) + (known < pl.length ? ' (z ' + known + ' z ' + pl.length + ' planet)' : '')] : ['brak danych — kliknij „odśwież” nad listą planet albo otwórz Imperium']);
        }
        if (sec.points) {
            const log = App.Storage.get('ogc_points_log', []) || [], e = Array.isArray(log) && log.length ? log[log.length - 1] : null;
            const pt = (lbl, s, r) => lbl + ' ' + this._n(s) + (r ? ' (#' + this._n(r) + ')' : '');
            add('Punkty' + (e && e.day ? ' (' + e.day + ')' : ''), e ? [pt('Ogółem', e.total, e.rTot), pt('Ekonomia', e.eco, e.rEco), pt('Badania', e.res, e.rRes), pt('Wojsko', e.mil, e.rMil)].concat(e.lfB || e.lfR ? [pt('FŻ budynki', e.lfB, e.rLfB) + ' · ' + pt('FŻ badania', e.lfR, e.rLfR)] : []) : ['brak migawki — otwórz Analizę konta']);
        }
        if (sec.research) {
            const rl = App.Storage.get('ogc_research_levels', {}) || {};
            const items = this.RESEARCH.filter(x => rl[x[0]] != null).map(x => this._gn(x[1], x[2]) + ' ' + rl[x[0]]);
            const lines = []; for (let i = 0; i < items.length; i += 6) lines.push(items.slice(i, i + 6).join(' · '));
            add('Badania', lines.length ? lines : ['brak danych — otwórz stronę Badania']);
        }
        if (sec.lf) {
            const L = App.Storage.get('ogc_amort_lft', null) || {}, T = L.totals || {}, lines = [];
            const has = k => T[k] != null;
            if (has('m') || has('c') || has('d')) lines.push('Konto (suma z gry): Metal ' + this._pct(T.m) + ' · Kryształ ' + this._pct(T.c) + ' · Deuter ' + this._pct(T.d));
            if (has('er') || has('es')) lines.push('Ekspedycje: surowce ' + this._pct(T.er) + ' · statki ' + this._pct(T.es));
            const CL = { collector: 'Zbieracz', general: 'Generał', discoverer: 'Odkrywca' }, cl = Object.keys(L.cls || {}).filter(k => CL[k]).map(k => CL[k] + ' ' + this._pct(L.cls[k]));
            if (cl.length) lines.push('Klasy: ' + cl.join(' · '));
            add('Formy życia — wzmocnienia' + (L.ts ? ' (' + new Date(L.ts).toLocaleDateString('pl-PL') + ')' : ''), lines.length ? lines : ['brak danych — otwórz Formy życia → Bonusy']);
        }
        if (sec.lfdet) {
            const agg = key => { const A = {}; pl.forEach(p => Object.keys(p[key] || {}).forEach(id => { const v = +p[key][id] || 0; if (v <= 0) return; const a = A[id] = A[id] || { s: 0, n: 0, mx: 0 }; a.s += v; a.n++; a.mx = Math.max(a.mx, v); })); return A; };
            const fmtA = A => Object.keys(A).sort().map(id => { const a = A[id], av = Math.round(a.s / a.n * 10) / 10; return this._lfName(id) + ' — śr. ' + String(av).replace('.', ',') + (a.mx !== av ? ' · max ' + a.mx : '') + ' (' + a.n + ' pl.)'; });
            const Bl = fmtA(agg('lfb')), Rl = fmtA(agg('lft'));
            add('Formy życia — budynki', Bl.length ? Bl : ['brak danych — kliknij „odśwież” nad listą planet albo otwórz Imperium']);
            add('Formy życia — badania', Rl.length ? Rl : ['brak danych — otwórz Badania FŻ na planetach']);
        }
        out.push(''); out.push(bb ? '[size=9]OGame Multitool[/size]' : '-# OGame Multitool');
        return out.join('\n');
    },
    cardHtml: function() {
        const c = this.cfg();
        return '<div class="ogc-set-card" id="ogc-exp-card"><div class="ogc-set-card-hdr"><span class="i">📋</span><span class="t">Eksport konta</span></div><div class="ogc-set-card-body" style="padding-bottom:10px;">'
            + '<div style="color:var(--t2);font-size:9px;line-height:1.4;margin-bottom:6px;">Gotowy tekst o koncie do wklejenia na Discord lub forum — z danych, które skrypt już zebrał.</div>'
            + '<div class="ogc-set-row"><label for="ogc-exp-fmt">Format</label><select id="ogc-exp-fmt" style="background:var(--bg3);color:var(--t0);border:1px solid var(--sep2);border-radius:4px;padding:2px 4px;font-size:10px;">'
            + [['discord', 'Discord'], ['bbcode', 'Forum (BBCode)']].map(f => '<option value="' + f[0] + '"' + (c.fmt === f[0] ? ' selected' : '') + '>' + f[1] + '</option>').join('') + '</select></div>'
            + this.SECTIONS.map(s => '<div class="ogc-set-row"><label for="ogc-exp-s-' + s[0] + '">' + s[1] + '</label><input type="checkbox" class="ogc-exp-sec" data-s="' + s[0] + '" id="ogc-exp-s-' + s[0] + '"' + (c.sec[s[0]] ? ' checked' : '') + '></div>').join('')
            + '<button class="ogc-set-btn" id="ogc-exp-copy" style="width:100%; margin-top:6px; background:transparent; border:1px solid rgba(99,224,161,0.35); color:#63e0a1; font-size:11px; padding:7px; border-radius:5px; cursor:pointer;">📋 Kopiuj do schowka</button>'
            + '<textarea id="ogc-exp-out" readonly style="display:none; width:100%; box-sizing:border-box; margin-top:6px; height:140px; background:#060c16; color:#cbdcf0; border:1px solid var(--sep2); border-radius:5px; font:10px/1.35 monospace; padding:5px; resize:vertical;"></textarea>'
            + '<div id="ogc-exp-st" style="color:var(--t2);font-size:9px;margin-top:4px;"></div></div></div>';
    },
    _copy: function(text, ta) {
        const done = ok => { const st = document.getElementById('ogc-exp-st'); if (st) st.textContent = ok ? '✔ Skopiowano (' + text.split('\n').length + ' linii) — wklej na Discord / forum.' : 'Zaznacz tekst w polu i skopiuj ręcznie.'; };
        const fallback = () => { let ok = false; try { ta.focus(); ta.select(); ok = document.execCommand('copy'); } catch (e) { ok = false; } done(ok); };
        try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(() => done(true), fallback); return; } } catch (e) { /* niżej */ }
        fallback();
    },
    _bound: false,
    bind: function() {
        if (this._bound) return; this._bound = true;
        document.addEventListener('change', e => {
            const t = e.target; if (!t || !t.closest || !t.closest('#ogc-exp-card')) return;
            const c = this.cfg();
            if (t.id === 'ogc-exp-fmt') c.fmt = t.value === 'bbcode' ? 'bbcode' : 'discord';
            if (t.classList.contains('ogc-exp-sec')) c.sec[t.getAttribute('data-s')] = !!t.checked;
            this.saveCfg(c);
            const ta = document.getElementById('ogc-exp-out'); if (ta && ta.style.display !== 'none') ta.value = this.build();
        }, true);
        document.addEventListener('click', e => {
            const b = e.target && e.target.closest && e.target.closest('#ogc-exp-copy'); if (!b) return;
            try { const ta = document.getElementById('ogc-exp-out'), txt = this.build(); ta.value = txt; ta.style.display = ''; this._copy(txt, ta); }
            catch (err) { App.Logger.error('AccountExport.copy', err); }
        }, true);
    }
};
try { App.Features.AccountExport.bind(); } catch (eAx) { /* ignore */ }

// ============================================================
//   Pomysł z InfoCompte (rozkład punktów + wykres kołowy), kod własny. Trzy widoki: Konto / Planety / Flota.
//   Tylko dane już zapisane przez skrypt (zero dodatkowych zapytań):
//     • ranking (migawka punktów, ogc_points_log): suma, badania, budynki FŻ, badania FŻ — dokładne,
//     • Imperium (⟳, ogc_planet_resources): poziomy kopalń/budynków, obrona, budynki FŻ → koszt ÷ 1000,
//     • flota: ogc_fleet / ogc_fleet_by_planet + loty (fleetInFlightShips),
//     • statki w widoku Konto = suma − pozostałe kategorie (jak w InfoCompte),
//     • W budowie: ogc_in_production_v1, miejsca w rankingu: ogc_hs_near (z migawki).
// ============================================================
