App.Utils = {
    //   1) window.timeDiff (ms) — różnica liczona przez samą grę; najdokładniejsza,
    //   2) meta ogame-timestamp (s) odniesiona do chwili odebrania odpowiedzi (performance.timeOrigin + responseStart),
    //      a nie do chwili startu skryptu — skrypt rusza na document-end, czasem kilka sekund później,
    //   3) meta względem Date.now() (dotychczasowa metoda).
    //   Źródło 1 przyjmujemy tylko, gdy zgadza się z meta (±5 s) — chroni przed nadpisaną/zepsutą zmienną globalną.
    //   Nagłówka HTTP Date nie da się odczytać bez dostępu do ruchu sieciowego, więc go tu nie ma.
    syncServerClock: function() {
        try {
            const w = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
            const metaEl = document.querySelector('meta[name="ogame-timestamp"]');
            const metaS = metaEl ? parseInt(metaEl.getAttribute('content') || '0', 10) : 0;
            let metaOffMs = NaN, src = 'local';
            if (metaS > 0) {
                let ref = Date.now();
                try {
                    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
                    if (nav && nav.responseStart > 0 && Number.isFinite(performance.timeOrigin)) { ref = performance.timeOrigin + nav.responseStart; src = 'meta+nav'; }
                    else src = 'meta';
                } catch (_) { src = 'meta'; }
                metaOffMs = metaS * 1000 - ref;
            }
            let offMs = metaOffMs;
            const td = Number(w && w.timeDiff), dMs = metaS > 0 ? metaS * 1000 - Date.now() : NaN;   // dMs: meta względem zegara w chwili startu skryptu
            //   a bez niego — pomiar względem zegara przy starcie (błąd ≤ kilka s).
            if (Number.isFinite(metaOffMs) && Number.isFinite(dMs) && Math.abs(metaOffMs - dMs) > 60000) { offMs = (Number.isFinite(td) && Math.abs(td - dMs) <= 15000) ? td : dMs; src = Number.isFinite(td) && offMs === td ? 'timeDiff' : 'meta'; try { App.Logger.warn('syncServerClock: pomiary czasu serwera rozbieżne', { nav: Math.round(metaOffMs / 1000), zegar: Math.round(dMs / 1000), timeDiff: Math.round(td / 1000) || null }); } catch (_) { /* log */ } }
            else if (Number.isFinite(td) && Math.abs(td) < 86400000 && (!Number.isFinite(metaOffMs) || Math.abs(td - metaOffMs) <= 5000)) { offMs = td; src = 'timeDiff'; }
            if (!Number.isFinite(offMs)) return false;
            App.State.serverOffsetMs = Math.round(offMs);
            App.State.serverUnixOffset = Math.round(offMs / 1000);
            App.State.serverClockSrc = src;
            return true;
        } catch (e) { App.Logger.error('syncServerClock', e); return false; }
    },
    SHIP_SPRITE: { '202': 'transporterSmall', '203': 'transporterLarge', '204': 'fighterLight', '205': 'fighterHeavy', '206': 'cruiser', '207': 'battleship', '208': 'colonyShip', '209': 'recycler', '210': 'espionageProbe', '211': 'bomber', '212': 'solarSatellite', '213': 'destroyer', '214': 'deathstar', '215': 'interceptor', '217': 'resbuggy', '218': 'reaper', '219': 'explorer' },
    BLDG_SPRITE: { '1': 'metalMine', '2': 'crystalMine', '3': 'deuteriumSynthesizer', '4': 'solarPlant', '12': 'fusionPlant', '22': 'metalStorage', '23': 'crystalStorage', '24': 'deuteriumStorage', '14': 'roboticsFactory', '15': 'naniteFactory', '21': 'shipyard', '31': 'researchLaboratory', '33': 'terraformer', '44': 'missileSilo', '41': 'allianceDepot', '42': 'sensorPhalanx', '43': 'jumpGate', '113': 'energyTechnology', '120': 'laserTechnology', '121': 'ionTechnology', '114': 'hyperspaceTechnology', '122': 'plasmaTechnology', '115': 'combustionDriveTechnology', '117': 'impulseDriveTechnology', '118': 'hyperspaceDriveTechnology', '106': 'espionageTechnology', '108': 'computerTechnology', '124': 'astrophysicsTechnology', '123': 'researchNetworkTechnology', '199': 'gravitonTechnology', '109': 'weaponsTechnology', '110': 'shieldingTechnology', '111': 'armorTechnology' },
    ogIcon: function (cls, size) { size = size || 16; let s = size / 48; return `<span style="display:inline-block;width:${size}px;height:${size}px;overflow:hidden;position:relative;vertical-align:middle;flex-shrink:0;"><span class="${cls}" style="position:absolute;top:0;left:0;transform:scale(${s});transform-origin:top left;"></span></span>`; },
    resIcon: function (k, size) { let m = { metal: 'metal', crystal: 'crystal', deut: 'deuterium', deuterium: 'deuterium', dm: 'darkmatter', darkmatter: 'darkmatter', energy: 'energy' }; return m[k] ? this.ogIcon('resourceIcon ' + m[k], size) : ''; },
    shipIcon: function (sid, size) { return this.SHIP_SPRITE[sid] ? this.ogIcon('sprite sprite_small small ' + this.SHIP_SPRITE[sid], size) : ''; },
    techIcon: function (id, size) { id = '' + id; if (/^1[1-4][12]\d\d$/.test(id)) return this.ogIcon('lifeformsprite sprite_small small lifeformTech' + id, size); if (this.SHIP_SPRITE[id]) return this.shipIcon(id, size); if (this.BLDG_SPRITE[id]) return this.ogIcon('sprite sprite_small small ' + this.BLDG_SPRITE[id], size); return ''; },
    removeDiacritics: function(str) { return str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L"); },
    formatTimeLeft: function(seconds) {
        if (seconds <= 0) return "0s";
        let h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
        let pad = (num) => num < 10 ? '0' + num : num;
        if (h > 0) return `${h}g ${pad(m)}m ${pad(s)}s`;
        if (m > 0) return `${m}min. ${s}sek.`;
        return `${s}sek.`;
    },
    formatElapsed: function(seconds) {
        if (!(seconds > 0)) return 'nigdy';
        let h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
        if (h > 0) return `${h}g ${m}m temu`;
        if (m > 0) return `${m}m ${s}s temu`;
        return `${s}s temu`;
    },
    formatClock: function(timestamp, currentServerUnix) {
        let d = new Date(timestamp * 1000), pad = (num) => num < 10 ? '0' + num : num;
        let clockStr = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        if (currentServerUnix) {
            let sDate = new Date(currentServerUnix * 1000);
            if (d.toDateString() !== sDate.toDateString()) clockStr += ` ${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}`;
        }
        return clockStr;
    },
    formatDateAndClock: function(timestamp) {
        if (!timestamp) return 'Brak Danych';
        let d = new Date(timestamp * 1000), pad = (num) => num < 10 ? '0' + num : num;
        return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    },
    //   odcień, półprzezroczysty. Wrogie loty -> czerwień.
    _tint: function(hex, a) {
        let m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
        if (!m) return 'transparent';
        return `rgba(${parseInt(m[1], 16)}, ${parseInt(m[2], 16)}, ${parseInt(m[3], 16)}, ${a})`;
    },
    ogColor: function(missionType, themeKey) {
        if (themeKey === 'hostile') return '#ff6b7a';
        return App.Config.missionColors[missionType] || '#3fd8ea';
    },
    ogBg: function(missionType, themeKey) {
        if (themeKey === 'hostile') return 'rgba(255,107,122,0.16)';
        return App.Utils._tint(App.Config.missionColors[missionType] || '#3fd8ea', 0.11);
    },
    makeCoordsClickable: function(text) {
        if (!text) return '';
        return text.replace(/\[(\d+):(\d+):(\d+)\]/g, (match, g, s, p) => {
            let galUrl = `/game/index.php?page=ingame&component=galaxy&galaxy=${g}&system=${s}&position=${p}`;
            return `<a href="${galUrl}" target="_top" class="ogc-coord-link" title="Skocz do Galaktyki (${g}:${s})">${match}</a><span class="ogc-copy-btn" data-coords="${match}" title="${App.I18N.t('sCopy')}">📋</span>`;
        });
    },
    fmtNumber: function(v) {
        if (v >= 1e9) return (v / 1e9).toFixed(2) + 'G';
        if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
        if (v >= 1e3) return (v / 1e3).toFixed(2) + 'k';
        return Math.floor(v).toLocaleString('pl-PL');
    },
    parseInput: function(str) {
        if (!str) return 0;
        let s = str.toString().trim().toLowerCase();
        if (/kkk|g/.test(s)) {
            return Math.floor(parseFloat(s.replace(/[kkkg]/g, '').replace(',', '.')) * 1e9) || 0;
        } else if (/kk|m/.test(s)) {
            return Math.floor(parseFloat(s.replace(/[kkm]/g, '').replace(',', '.')) * 1e6) || 0;
        } else if (/k/.test(s)) {
            return Math.floor(parseFloat(s.replace(/k/g, '').replace(',', '.')) * 1e3) || 0;
        } else {
            // Brak sufiksu — usuwamy wszystkie kropki i spacje (separatory tysięcy), zamieniamy przecinek na kropkę dziesiętną
            let clean = s.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
            return Math.floor(parseFloat(clean)) || 0;
        }
    },
    tooltipProd: function(boxId) {
        try {
            const el = document.getElementById(boxId); if (!el) return 0;
            const t = (el.getAttribute('data-tooltip-title') || el.getAttribute('title') || '').replace(/&nbsp;|\u00a0/g, ' ');
            const m = t.match(/produkcja[^<]*<\/th>\s*<td[^>]*>(?:\s*<[^>]+>)*\s*([+\-]?\s*[\d.\s]+)/i);
            if (!m) return 0;
            const n = parseInt(m[1].replace(/[^\d-]/g, ''), 10);
            return n > 0 ? n : 0;
        } catch (e) { return 0; }
    },
    formatPretty: function(n) { return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."); },
    //   pozycji kosztowej — rozpoznaje ją po samoreferencyjnym _key (patrz App.Config._fillSelfKeys).
    //   Statki/obrona: klucz w costs[] JEST już surowym ID (np. '202'), więc trafiamy bezpośrednio.
    //   Budynki/badania: klucz to nazwa (np. 'd_synth'), więc odwracamy _ipIdToKey żeby dostać ID.
    msuRate: function() { const q = App.Storage.get('ogc_trade_ratio', { m: 3, c: 2, d: 1 }) || {}, m = +q.m > 0 ? +q.m : 3, c = +q.c > 0 ? +q.c : 2, d = +q.d > 0 ? +q.d : 1; return { c: m / c, d: m / d, txt: [m, c, d].map(x => String(x).replace('.', ',')).join(':') }; },
    msu: function(m, c, d) { const r = this.msuRate(); return (+m || 0) + (+c || 0) * r.c + (+d || 0) * r.d; },
    getCostReductionPct: function(cost) {
        if (!cost || !cost._key) return 0;
        let key = cost._key;
        let cr = App.Storage.get('ogc_cost_reduction', {});
        if (/^\d+$/.test(key)) return cr[key] || 0;
        let idMap = App.Features.Passive._ipIdToKey;
        for (let id in idMap) { if (idMap[id] === key) return cr[id] || 0; }
        return 0;
    },
    //   aria-label z nazwą w języku serwera. Zapamiętujemy { id: nazwa } i podmieniamy nazwy w tabeli kosztów
    //   (ROI, Cele, W budowie, handel — wszędzie, gdzie czytane jest costs[].name / lfNames).
    GAME_NAMES_KEY: 'ogc_game_names',
    captureGameNames: function(doc) {
        try {
            const els = (doc || document).querySelectorAll('li[data-technology][aria-label], .technology[data-technology][aria-label]'); if (!els.length) return 0;
            const all = App.Storage.get(this.GAME_NAMES_KEY, {}) || {}; let n = 0;
            Array.prototype.forEach.call(els, el => {
                if (el.matches('button, a, input')) return;
                const id = String(el.getAttribute('data-technology') || ''), nm = this.cleanGameName(el.getAttribute('aria-label'));
                if (!/^\d{1,5}$/.test(id) || nm.length < 2 || nm.length > 80 || /^\d+$/.test(nm) || all[id] === nm) return;
                all[id] = nm; n++;
            });
            if (n) { App.Storage.set(this.GAME_NAMES_KEY, all); this.applyGameNames(all); }
            return n;
        } catch (e) { return 0; }
    },
    cleanGameName: function(t) {
        let s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
        s = s.replace(/^(dodaj|ulepsz|rozbuduj|zbadaj|buduj|add|upgrade|improve|research|build)\s+/i, '').replace(/\s+(do kolejki( budowania| badań)?|to (the )?(build(ing)? )?queue)\s*$/i, '').replace(/\s*\((poziom|level|poz\.)\s*\d+\)\s*$/i, '').trim();
        return s;
    },
    gameName: function(id) { const all = App.Storage.get(this.GAME_NAMES_KEY, {}) || {}; return this.cleanGameName(all[String(id)] || ''); },
    applyGameNames: function(all) {
        try {
            all = all || App.Storage.get(this.GAME_NAMES_KEY, {}) || {}; const C = App.Config.costs, map = (App.Features && App.Features.Passive && App.Features.Passive._ipIdToKey) || {};
            Object.keys(all).forEach(id => {
                const nm = this.cleanGameName(all[id]); if (!nm) return;
                const key = C[id] ? id : map[id]; if (key && C[key]) C[key].name = nm;
                if (App.Config.lfNames && /^1[1-4][12]\d\d$/.test(id)) App.Config.lfNames[id] = nm;
                if (App.Config.gameNames) App.Config.gameNames[id] = nm;
            });
        } catch (e) { /* zostają nazwy wbudowane */ }
    },
    calcLevelCost: function(cost, level, context) {
        return App.CostEngine.level(cost,level,context);
    },
    calcRangeCost: function(cost, lFrom, lTo, context) {
        return App.CostEngine.range(cost,lFrom,lTo,context);
    },
    //   p = { avail, need, eff, eco, mu, base, hoursWait }  (avail/need w jednostkach surowca; eff/eco na GODZINĘ;
    //   mu = mnożniki handlu do wspólnej jednostki; base = surowiec bazowy ★; hoursWait = czas czekania w godzinach).
    //   Zwraca: wait (ile czego zbierzesz), trade (transakcje krok po kroku + bilans), packs (bezpośrednio / z wymianą).
    planGoal: function(p) {
        const K = ['m', 'c', 'd'], mu = p.mu;
        const PRICE = { m: 60000, c: 120000, d: 180000 };      // AM za paczkę (ceny ze Sklepu, jak w _packVal)
        const sumMU = (o) => K.reduce((s, k) => s + (o[k] || 0) * mu[k], 0);
        const shOf = (a) => { const o = {}; K.forEach(k => { o[k] = Math.max(0, p.need[k] - a[k]); }); return o; };
        const suOf = (a) => { const o = {}; K.forEach(k => { o[k] = Math.max(0, a[k] - p.need[k]); }); return o; };

        // Handel: sprzedaj nadwyżki (baza ★ najpierw, potem największa w MU) — tylko te surowce, których NIE brakuje.
        const planTrade = (avail) => {
            const sh = shOf(avail), su = suOf(avail), needMU = sumMU(sh);
            if (needMU <= 0) return null;
            const order = K.filter(k => su[k] > 0 && sh[k] <= 0).sort((a, b) => (a === p.base ? -1 : b === p.base ? 1 : (su[b] * mu[b]) - (su[a] * mu[a])));
            let rem = needMU; const sells = [];
            order.forEach(k => { if (rem <= 1e-9) return; const use = Math.min(su[k] * mu[k], rem); if (use > 0) { sells.push({ k, amt: use / mu[k], mu: use }); rem -= use; } });
            const soldMU = needMU - Math.max(0, rem);
            if (soldMU <= 0) return { sells: [], txs: [], cov: 0, needMU, sh, su, after: Object.assign({}, avail), remainMU: needMU };
            const cov = Math.min(1, soldMU / needMU);
            // Alokacja: każda sprzedaż pokrywa braki od największego (w MU); przy cov<1 pokrywamy proporcjonalnie.
            const need = {}; K.filter(k => sh[k] > 0).forEach(k => { need[k] = sh[k] * mu[k] * cov; });
            const txs = [];
            sells.forEach(s => {
                let left = s.mu; const gets = [];
                K.filter(k => need[k] > 1e-9).sort((a, b) => need[b] - need[a]).forEach(k => { if (left <= 1e-9) return; const t = Math.min(left, need[k]); if (t > 0) { gets.push({ k, amt: t / mu[k] }); need[k] -= t; left -= t; } });
                txs.push({ sell: s.k, amt: s.amt, gets });
            });
            const after = Object.assign({}, avail);
            txs.forEach(t => { after[t.sell] -= t.amt; t.gets.forEach(g => { after[g.k] += g.amt; }); });
            return { sells, txs, cov, needMU, sh, su, after, remainMU: Math.max(0, rem) };
        };

        // Czekanie: ile czego zbierzesz do chwili, gdy cel jest osiągalny (produkcja efektywna: kopalnie + Crawlery + ekspedycje).
        let wait = null;
        if (isFinite(p.hoursWait) && p.hoursWait > 0) {
            wait = { hours: p.hoursWait, rows: K.map(k => { const got = p.eff[k] * p.hoursWait; const total = p.avail[k] + got; return { k, perDay: p.eff[k] * 24, got, total, need: p.need[k], left: total - p.need[k] }; }) };
        }

        // Paczki: 1 paczka = doba produkcji EKONOMICZNEJ danego surowca (kopalnie + Crawlery, bez ekspedycji).
        const gain = {}; K.forEach(k => { gain[k] = Math.max(0, p.eco[k]) * 24; });
        const sh0 = shOf(p.avail);
        let direct = null;
        if (K.some(k => sh0[k] > 0)) {
            const lines = []; let ok = true, am = 0, packs = 0;
            K.forEach(k => { if (sh0[k] > 0) { if (gain[k] <= 0) { ok = false; return; } const n = Math.ceil(sh0[k] / gain[k]); lines.push({ k, n, get: n * gain[k], am: n * PRICE[k] }); am += n * PRICE[k]; packs += n; } });
            direct = ok ? { lines, am, packs } : null;
        }
        let viaTrade = null;
        const missingMU = sumMU(p.need) - sumMU(p.avail);
        if (missingMU > 0) {
            // Paczki są CAŁKOWITE, więc wybieramy typ o najniższym koszcie PO zaokrągleniu (a nie „najlepszej wartości"):
            //   przy drogiej paczce zaokrąglenie w górę potrafi przewrócić ranking z ciągłych ilości.
            const cand = K.filter(k => gain[k] > 0).map(k => { const n = Math.ceil(missingMU / (gain[k] * mu[k])); return { k, n, am: n * PRICE[k], val: gain[k] * mu[k] / PRICE[k] }; })
                .sort((a, b) => (a.am - b.am) || (b.val - a.val));
            if (cand.length) {
                const c = cand[0], k = c.k, n = c.n;
                const avail2 = Object.assign({}, p.avail); avail2[k] += n * gain[k];
                viaTrade = { k, n, get: n * gain[k], am: n * PRICE[k], trade: planTrade(avail2) };
            }
        }
        // „Paczki jednego surowca + jedna wymiana" — NIE ruszasz nadwyżek pozostałych surowców: kupujesz paczki surowca o
        //   najlepszej wartości za AM (spośród tych, których nie brakuje), a następnie sprzedajesz TYLKO jego, by pokryć braki.
        //   Własną nadwyżkę tego surowca wliczamy (zmniejsza liczbę paczek). To droga, którą pokazywał dawny „27× ★".
        let viaBase = null, viaSingle = [];
        const shortMU = sumMU(sh0);
        if (shortMU > 0) {
            const cand2 = K.filter(k => gain[k] > 0 && sh0[k] <= 0).map(k => { const suK = Math.max(0, p.avail[k] - p.need[k]); const n = Math.max(0, Math.ceil((shortMU - suK * mu[k]) / (gain[k] * mu[k]))); return { k, n, am: n * PRICE[k], val: gain[k] * mu[k] / PRICE[k] }; })
                .sort((a, b) => (a.am - b.am) || (b.val - a.val));
            // Wszystkie opcje „jednego surowca" (najtańsza pierwsza) — użytkownik może woleć sprzedawać akurat swój surowiec bazowy ★.
            viaSingle = cand2.filter(c => c.n > 0).map(c => ({ k: c.k, n: c.n, get: c.n * gain[c.k], am: c.n * PRICE[c.k], sell: { k: c.k, amt: shortMU / mu[c.k] }, gets: K.filter(j => sh0[j] > 0).map(j => ({ k: j, amt: sh0[j] })) }));
            // Jeśli któryś surowiec ma już dość nadwyżki (n=0) — sama sprzedaż go wystarcza, paczki zbędne w tej drodze.
            if (cand2.some(c => c.n === 0)) viaSingle = [];
            viaBase = viaSingle.length ? viaSingle[0] : null;
        }
        let best = null;
        if (direct && viaTrade) best = (viaTrade.am <= direct.am) ? 'viaTrade' : 'direct'; else if (viaTrade) best = 'viaTrade'; else if (direct) best = 'direct';
        return { sh: sh0, su: suOf(p.avail), wait, trade: planTrade(p.avail), packs: { direct, viaTrade, viaBase, viaSingle, best, needed: K.some(k => sh0[k] > 0), tradeEnough: missingMU <= 0 }, PRICE };
    },
    debounce: function(func, wait) { let timeout; return (...args) => { clearTimeout(timeout); timeout = setTimeout(() => func.apply(this, args), wait); }; },

    hasOGL: function() {
        const now = Date.now(), c = App.Utils._oglCache;
        if (c && now - c.t < 1000) return c.v;
        let v = false;
        try {
            const W = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window);
            v = !!((W && W.ogl) || window.ogl || document.querySelector('#planetList .ogl_available, .ogl_topbar, .ogl_clockNotif, [class*="ogl_"]'));
        } catch (e) { v = false; }
        App.Utils._oglCache = { t: now, v: v };
        return v;
    }
};

// ============================================================
// NETWORK — komunikacja z forum (eventy, newsy) i sprawdzanie aktualizacji
// Dodawanie nowych źródeł HOT: szukaj "fetchForumEvents" i dodaj nowy blok if(needXxx)
// ============================================================
