App.Features.Amort = {
    RS_KEY: 'ogc_amort_rs', LFT_KEY: 'ogc_amort_lft', CFG_KEY: 'ogc_amort_cfg', FRESH_KEY: 'ogc_amort_fresh',
    //   Ustawień surowców / Bonusów FŻ. Model dociąga z nich poziomy, więc po rozbudowie nie trzeba wchodzić w Ustawienia surowców.
    //   map = { '[x:y:z]': { mines: {1,2,3}, lfb: {11106: 7, …}, lft: {11202: 15, …}, crawl: n } }
    noteFresh: function(map) {
        try {
            const all = App.Storage.get(this.FRESH_KEY, {}) || {}, now = Date.now(); let ch = false, real = false;   // [55.024] real = poziomy faktycznie się zmieniły
            Object.keys(map || {}).forEach(c => {
                if (!/^\[\d+:\d+:\d+\]$/.test(c)) return; const part = map[c] || {}, cur = all[c] = all[c] || {};
                ['mines', 'lfb', 'lft', 'anom'].forEach(k => {
                    const v = part[k]; if (!v || !Object.keys(v).length) return;
                    const nv = Object.assign({}, cur[k] || {}); Object.keys(v).forEach(id => { const L = parseInt(v[id], 10); if (L >= 0) nv[id] = L; });
                    if (JSON.stringify(nv) !== JSON.stringify(cur[k] || {})) real = true; cur[k] = nv; cur[k + 'Ts'] = now; ch = true;
                });
                if (part.anomLock) { if (JSON.stringify(cur.anomLock || {}) !== JSON.stringify(part.anomLock)) real = true; cur.anomLock = part.anomLock; cur.anomLockTs = now; ch = true; }
                if (part.crawl != null && part.crawl >= 0) { if (cur.crawl !== part.crawl) real = true; cur.crawl = part.crawl; cur.crawlTs = now; ch = true; }
                if (part.lft0) { if (JSON.stringify(cur.lft0 || {}) !== JSON.stringify(part.lft0)) real = true; cur.lft0 = part.lft0; cur.lft0Ts = now; ch = true; }   // odblokowane badania FŻ na poziomie 0
            });
            if (ch) { App.Storage.set(this.FRESH_KEY, all); if (real) { this._dirty = true; this._stepsCache = null; } }   // [55.023] unieważnij pamięć kroków
        } catch (e) { App.Logger.error('Amort.noteFresh', e); }
    },
    // Poziomy z bieżącej strony budowy/badań (elementy [data-technology] z .level[data-value]) — tylko planety (nie księżyce).
    _captureLevels: function(doc) {
        const cp = this._curPlanet(doc); if (!cp || cp.moon) return false;
        const lv = {}, z = {}, lock = {}; let has40 = false; Array.prototype.forEach.call(doc.querySelectorAll('[data-technology]'), el => {
            const id = el.getAttribute('data-technology'), l = el.querySelector('.level[data-value]'); if (!id || !l) return;
            if (/^40\d\d$/.test(id)) { has40 = true; if (/disabled|locked/i.test(String(el.getAttribute('data-status') || '') + ' ' + String(el.className || ''))) { const mt = /(\d+)\s*$/.exec(String(el.getAttribute('data-tooltip-title') || '').replace(/<[^>]*>/g, ' ').replace(/[^\d]+$/, '').trim()); lock[id] = mt ? +mt[1] : 1; } }
            const v = parseInt(l.getAttribute('data-value'), 10); if (v >= 0) lv[id] = v;
            // odblokowane (nie „disabled”) badanie FŻ na poziomie 0
            const stt = String(el.getAttribute('data-status') || '') + ' ' + String(el.className || '');
            if (v === 0 && /^1[1-4]2\d\d$/.test(id) && !/disabled|locked/i.test(stt)) z[id] = 1; });
        const part = { mines: {}, lfb: {}, lft: {}, anom: {} };
        if (/component=lfresearch/i.test(location.href)) part.lft0 = z;   // pełna lista slotów tej planety → zastępuje poprzednią
        Object.keys(lv).forEach(id => { if (/^[123]$/.test(id)) part.mines[id] = lv[id]; else if (/^1[1-4]1\d\d$/.test(id)) part.lfb[id] = lv[id]; else if (/^1[1-4]2\d\d$/.test(id)) part.lft[id] = lv[id]; else if (this.ANOM[id]) part.anom[id] = lv[id]; });
        if (has40) part.anomLock = lock;   // [55.052]
        if (!Object.keys(part.mines).length && !Object.keys(part.lfb).length && !Object.keys(part.lft).length && !Object.keys(part.anom).length) return false;
        const m = {}; m[cp.coords] = part; this.noteFresh(m); return true;
    },
    RS_URL: /component=resourcesettings|page=resourcesettings/i,   // [v54.863] oba warianty adresu Ustawień surowców
    RES: ['m', 'c', 'd'],
    MINES: { '1': { key: 'm_mine', r: 'm', e: 10 }, '2': { key: 'c_mine', r: 'c', e: 10 }, '3': { key: 'd_synth', r: 'd', e: 20 } },
    // Budynki FŻ zwiększające produkcję NA SWOJEJ planecie: % na poziom (domyślne — gdy poziom > 0, liczymy dokładnie z rozkładu gry).
    LF_PROD: {
        '11106': { race: 1, pct: { m: 1.5 } },            // Wysokoenergetyczne Wytapianie
        '11108': { race: 1, pct: { c: 1.5, d: 1 } },      // Wydobywanie Fuzyjne
        '12106': { race: 2, pct: { m: 2 } },              // Magma
        '12109': { race: 2, pct: { c: 2 } },              // Rafineria Kryształów
        '12110': { race: 2, pct: { d: 2 } },              // Syntezator Deuteru
        '13110': { race: 3, pct: { d: 2 }, approx: true } // Wysokowydajny Syntezator (wartość domyślna przybliżona)
    },
    // Budynki wzmacniające bonusy badań FŻ na swojej planecie: % na poziom. null = nieznane → do wpisania w zakładce Dane.
    LF_AMP: { '11111': { race: 1, pct: 0.5 }, '13111': { race: 3, pct: 0.4 }, '13107': { race: 3, pct: 0.3 }, '14107': { race: 4, pct: null } },   // [v54.871] domyślne % Masowej Produkcji Chipów i Transformatora
    RC: { 1: '11103', 2: '12103', 3: '13103', 4: '14103' },   // centra badań: −0,25% kosztu badań FŻ / poziom (na planecie)
    PLASMA: { m: 1, c: 0.66, d: 0.33 },
    //   [v54.871] + 4002 (lit z anomalii), 4005 (doświadczenie FŻ i artefakty), 4007 (konwerter: −0,05% kosztu zamiany litu) — koszty zmierzone w grze (55.062): baza × 1,5^(poziom−1) dla wszystkich 4001–4007.
    ANOM: { '45': { n: 'Międzygwiezdny skaner anomalii', m: 90, c: 45, d: 15 }, '4001': { n: 'Międzygalaktyczne Centrum Odzysku', m: 75000, c: 52500, d: 22500 },
            '4002': { n: 'Laboratorium Elektrolizy Litu', m: 52500, c: 37500, d: 37500 }, '4003': { n: 'Linia do Recyklingu Metalu', m: 112500, c: 37500, d: 18000 },
            '4004': { n: 'Oczyszczanie Kryształu', m: 37500, c: 67500, d: 27000 }, '4005': { n: 'Centrum Analiz Anomalii', m: 67500, c: 37500, d: 22500 },
            '4006': { n: 'Wysokociśnieniowe Zbiorniki Deuteru', m: 30000, c: 37500, d: 45000 }, '4007': { n: 'Katalizator Konwersji', m: 127500, c: 112500, d: 52500 } },
    //   Gdy nigdzie go nie masz — wartości domyślne (bazowe %/poziom × bonus poziomu rasy), oznaczone ≈.
    LFT_BASE: {
        '11202': { m: 0.06, c: 0.06, d: 0.06 }, '11208': { m: 0.06, c: 0.06, d: 0.06 },
        '12202': { c: 0.08 }, '12203': { d: 0.08 }, '12205': { m: 0.08, c: 0.08, d: 0.08 }, '12207': { m: 0.08 }, '12210': { m: 0.08 }, '12211': { c: 0.08 }, '12212': { d: 0.08 },
        '13201': { d: 0.08 }, '13206': { m: 0.06, c: 0.06, d: 0.06 }, '13213': { m: 0.06, c: 0.06, d: 0.06 },
        '14202': { d: 0.08 }, '14212': { m: 0.06, c: 0.06, d: 0.06 }
    },                        // % produkcji kopalń / poziom
    //   × bonus poziomu FŻ Rock'talów i wzmacniacze planety (jak inne badania FŻ). Działa tylko dla klasy Zbieracz.
    COL_ENH: { id: '12218', pct: 0.2 },
    //   surowców i statków z ekspedycji (× bonus poziomu FŻ Kaeleshów i wzmacniacze planety). Tylko klasa Odkrywca.
    DISC_ENH: { id: '14218', pct: 0.2 },
    SKIP_ROWS: { '4': 1, '12': 1, '212': 1 },                  // energia / zużycie deuteru — nie wchodzą do K

    // ── czyste obliczenia (bez DOM i storage — testowalne w Node) ─────────────────────────────
    calc: {
        g: function(L) { return L * Math.pow(1.1, L); },
        clone: function(o) { return JSON.parse(JSON.stringify(o)); },
        _tt: (typeof WeakMap !== 'undefined') ? new WeakMap() : null,
        techTotal: function(st, r) {
            if (!st.tech.length) return st.techObs[r] || 0;
            let m = this._tt && this._tt.get(st.tech);
            if (!m) { m = { m: 0, c: 0, d: 0 }; st.tech.forEach(t => { m.m += t.cur.m || 0; m.c += t.cur.c || 0; m.d += t.cur.d || 0; }); if (this._tt) this._tt.set(st.tech, m); }
            return m[r] || 0;
        },
        K: function(st, p, r) { const P = st.planets[p]; return 1 + (P.local[r] || 0) + this.techTotal(st, r) + (st.plasma.pct[r] || 0) + (P.other[r] || 0) + this.crawlT(st, P, r) + ((P.cls && P.cls[r]) || 0) * (st.clsMul || 1); },
        crawlT: function(st, P, r) { const C = P.crawl; if (!C || !(C.n > 0)) return 0; return Math.min(0.5, Math.min(C.n, C.max > 0 ? C.max : C.n) * ((C.pc && C.pc[r]) || 0) * (st.crawlMul || 1)); },
        //   Zbieracz: +25% produkcji kopalń i +50% bonusu pełzaczy — oba × (1 + bonus FŻ do klasy); pełzacze można dobudować do limitu.
        DISC_RES: 1.5,
        scenario: function(st0, target, sc) {
            const st = this.clone(st0), cur = st0.cls || '', lf = ((sc && sc.lfCol) || 0) / 100, ov = ((sc && sc.ov) || 100) / 100, colF = 1 + 0.5 * (1 + lf);
            if (target === cur) return st;
            Object.keys(st.planets).forEach(p => { const P = st.planets[p]; P.cls = P.cls || {}; ['m', 'c', 'd'].forEach(r => { P.cls[r] = target === 'collector' ? 0.25 * (1 + lf) : 0; }); });
            const m0 = st0.crawlMul || 1;   // składamy z mnożnikiem wejściowym (model z gry ma 1)
            if (target === 'collector') { st.crawlMul = m0 * (cur === 'collector' ? 1 : colF) * ov; if (sc && sc.noExpe) st.expe = null; }
            else st.crawlMul = m0 * (cur === 'collector' ? 1 / colF : 1);
            //   Historia ekspedycji jest z OBECNEJ klasy, więc przy zmianie na / z Odkrywcy przeliczamy znaleziska surowców i liczbę slotów.
            if (st.expe && (target === 'discoverer') !== (cur === 'discoverer')) {
                const E = st.expe, DF = this.DISC_RES * (st.speed || 1), into = target === 'discoverer', k = into ? DF : 1 / DF;
                E.resBase = { m: (E.resBase.m || 0) * k, c: (E.resBase.c || 0) * k, d: (E.resBase.d || 0) * k };
                E.slots = Math.max(1, (E.slots || 1) + (into ? 2 : -2)); E.clsAdj = into ? 'disc+' : 'disc-';
            }
            st.cls = target; return st;
        },
        prod: function(st, r) { let s = 0; Object.keys(st.planets).forEach(p => { s += (st.planets[p].base[r] || 0) * this.K(st, p, r); }); return s; },
        prodValue: function(st, val) { return this.prod(st, 'm') * val.m + this.prod(st, 'c') * val.c + this.prod(st, 'd') * val.d + this.expeValue(st, val) / 24 + this.anomValue(st, val); },
        lithium: function(L, speed) { return L > 0 ? 15.36 * (speed || 1) * L * Math.pow(1.1, L) : 0; },
        anomValue: function(st, val) {
            const A = st.anom, cfg = st.anomCfg; if (!A || !cfg || !cfg.on) return 0; let v = 0;
            const li = Number(cfg.li) || 0, loot = cfg.loot || {}, sp = st.speed || 1;
            Object.keys(A).forEach(p => { const a = A[p] || {};
                if (li > 0) v += this.lithium(a['45'] || 0, sp) * li * val.m;
                v += 0.002 * (a['4003'] || 0) * (Number(loot.m) || 0) / 24 * val.m + 0.002 * (a['4004'] || 0) * (Number(loot.c) || 0) / 24 * val.c
                   + 0.002 * (a['4006'] || 0) * (Number(loot.d) || 0) / 24 * val.d + 0.002 * (a['4001'] || 0) * (Number(loot.s) || 0) / 24 * val.m
                   + 0.002 * (a['4002'] || 0) * (Number(loot.li) || 0) / 24 * li * val.m
                   + 0.002 * (a['4005'] || 0) * (Number(loot.art) || 0) / 24 * val.m
                   + 0.0005 * (a['4007'] || 0) * (Number(loot.conv) || 0) / 24 * val.m; });
            return v;
        },
        //   „bazowe" = średnia z historii podzielona przez obecny bonus, więc każdy kolejny % liczy się od tej samej bazy (jak w grze — bonusy się sumują).
        expeValue: function(st, val) {
            const E = st.expe; if (!E || !(E.n > 0)) return 0;
            const res = (E.resBase.m || 0) * val.m + (E.resBase.c || 0) * val.c + (E.resBase.d || 0) * val.d;
            const shp = (E.shipBase.m || 0) * val.m + (E.shipBase.c || 0) * val.c + (E.shipBase.d || 0) * val.d;
            return (res * (1 + E.bR) + shp * (1 + E.bS)) * (E.slots0 > 0 ? E.slots / E.slots0 : 1);
        },
        // Wszystkie kroki „o poziom wyżej" możliwe w modelu.
        candidates: function(st, A) {
            const out = [];
            Object.keys(st.planets).forEach(p => {
                const P = st.planets[p];
                Object.keys(A.MINES).forEach(id => { if (P.lvl[id] > 0) out.push({ type: 'mine', p: p, id: id, from: P.lvl[id] }); });
                Object.keys(P.lfb).forEach(id => out.push({ type: 'lfb', p: p, id: id, from: P.lfb[id].lvl }));
                Object.keys(P.amp).forEach(id => { if (P.amp[id].a > 0 && st.tech.some(t => t.p === p)) out.push({ type: 'amp', p: p, id: id, from: P.amp[id].lvl }); });
                if (st.cls === 'collector' && P.crawl && P.crawl.max > P.crawl.n) out.push({ type: 'crawl', p: p, id: '217', from: P.crawl.n, to: P.crawl.max });
            });
            st.tech.forEach(t => { if (t.lvl >= 0) out.push({ type: 'tech', p: t.p, id: t.id, from: t.lvl }); });   // [v54.858] także odblokowane na poziomie 0
            if (st.plasma.lvl > 0) out.push({ type: 'plasma', p: '', id: '122', from: st.plasma.lvl });
            if (st.expe && st.expe.n > 0) (st.etech || []).forEach(t => { if (t.lvl >= 0) out.push({ type: 'etech', p: t.p, id: t.id, from: t.lvl }); });
            //   (albo od razu, gdy jest wolne miejsce) + rozbudowa tej planety do poziomu Twojej typowej planety (kopalnie, budynki FŻ,
            //   badania FŻ — wszystko wyrównane). Kolejny poziom Astrofizyki dopiero po tym kroku. Slot ekspedycji liczy się przy okazji.
            {
                const L = st.astro || 0, tp = this.tmplPlanet(st);
                if (L > 0 && tp) {
                    //   więc krok liczy się dla NASTĘPNEJ planety. Kolonie = floor((Astro+1)/2) → +1 miejsce co 2 poziomy (nieparzyste).
                    const res = st.mobNew ? 1 : 0, need = (st.nPl || 0) + 1 + res, maxPl = st.maxPl > 0 ? st.maxPl : (st.nPl || 0);
                    const short = Math.max(0, need - maxPl), free = short === 0, to = free ? L : L + (L % 2 ? 2 * short : 2 * short - 1);
                    out.push({ type: 'astro', p: '', id: '124', from: L, to: to, free: free, tmpl: tp, res: res });
                }
            }
            if (st.anom && st.anomCfg && st.anomCfg.on) Object.keys(st.anom).forEach(p => {
                const a = st.anom[p] || {}, lk = (st.anomLock || {})[p] || {}; Object.keys(A.ANOM).forEach(id => { if (!lk[id] && a[id] != null && A.ANOM[id].m != null && (id !== '45' || Number(st.anomCfg.li) > 0)) out.push({ type: 'anom', p: p, id: id, from: a[id] }); });
            });
            if (st.mobile) { for (let i = out.length - 1; i >= 0; i--) if (out[i].p === st.mobile) out.splice(i, 1); }   // [v54.858] planeta mobilna (lotnik) — bez rozbudowy
            out.forEach(c => { c.key = c.type + '|' + c.p + '|' + c.id; });
            return out;
        },
        // Zastosuj krok na KOPII modelu.
        //   Wcześniej pełna kopia JSON całego konta przy każdym kandydacie (~300 × na krok) — przy 17 planetach sekundy na listę.
        apply: function(st0, c, A) {
            const st = this._apply(st0, c, A);
            if (c.extra && c.extra.length && st0.planets[c.p]) {   // [v55.009] dobudowane razem poziomy CBM / Megalitu / centrum badań
                const P = st.planets[c.p] === st0.planets[c.p] ? (st.planets[c.p] = this.clone(st0.planets[c.p])) : st.planets[c.p];
                c.extra.forEach(x => { P[x.key] = x.to; });
            }
            return st;
        },
        _apply: function(st0, c, A) {
            const st = Object.assign({}, st0); st.planets = Object.assign({}, st0.planets);
            const ownP = () => (st.planets[c.p] = this.clone(st0.planets[c.p]));
            const ownTech = pred => { st.tech = st0.tech.map(t => pred(t) ? this.clone(t) : t); return st.tech; };
            if (c.type === 'mine') {
                const P = ownP(), m = A.MINES[c.id], L = P.lvl[c.id];
                P.base[m.r] = (P.base[m.r] || 0) * this.g(L + 1) / this.g(L);
                P.efree -= Math.ceil(m.e * this.g(L + 1)) - Math.ceil(m.e * this.g(L));
                P.lvl[c.id] = L + 1;
                if (P.crawl && P.crawl.g > 0) P.crawl.max = Math.floor(8 * ((P.lvl['1'] || 0) + (P.lvl['2'] || 0) + (P.lvl['3'] || 0)) * P.crawl.g);   // limit pełzaczy = 8 × Σ poziomów kopalń (× geolog)
            } else if (c.type === 'crawl') {
                ownP().crawl.n = c.to;
            } else if (c.type === 'lfb') {
                const P = ownP(), b = P.lfb[c.id]; A.RES.forEach(r => { if (b.per[r]) P.local[r] = (P.local[r] || 0) + b.per[r]; }); b.lvl++;
            } else if (c.type === 'tech') {
                const t = ownTech(x => x.p === c.p && x.id === c.id).find(x => x.p === c.p && x.id === c.id); A.RES.forEach(r => { if (t.per[r]) t.cur[r] = (t.cur[r] || 0) + t.per[r]; }); t.lvl++;
                if (t.per.col) {
                    const B0 = st0.colB || 0, B1 = B0 + t.per.col; t.cur.col = (t.cur.col || 0) + t.per.col; st.colB = B1;
                    if (st0.cls === 'collector') { st.clsMul = (st0.clsMul || 1) * (1 + B1) / (1 + B0); st.crawlMul = (st0.crawlMul || 1) * (1 + 0.5 * (1 + B1)) / (1 + 0.5 * (1 + B0)); }
                }
            } else if (c.type === 'amp') {
                const P = ownP(), a = P.amp[c.id].a / 100, L = P.amp[c.id].lvl, f = (1 + a * (L + 1)) / (1 + a * L);
                ownTech(t => t.p === c.p).forEach(t => { if (t.p !== c.p) return; A.RES.forEach(r => { t.cur[r] = (t.cur[r] || 0) * f; t.per[r] = (t.per[r] || 0) * f; }); });
                P.amp[c.id].lvl = L + 1;
            } else if (c.type === 'plasma') {
                st.plasma = this.clone(st0.plasma); A.RES.forEach(r => { st.plasma.pct[r] += A.PLASMA[r] / 100; }); st.plasma.lvl++;
            } else if (c.type === 'etech') {
                st.expe = Object.assign({}, st0.expe); st.etech = st0.etech.map(t => (t.p === c.p && t.id === c.id) ? this.clone(t) : t);
                const t = st.etech.find(x => x.p === c.p && x.id === c.id);
                st.expe.bR += t.per.er || 0; st.expe.bS += t.per.es || 0; t.cur.er = (t.cur.er || 0) + (t.per.er || 0); t.cur.es = (t.cur.es || 0) + (t.per.es || 0); t.lvl++;
            } else if (c.type === 'anom') {
                st.anom = Object.assign({}, st0.anom); st.anom[c.p] = Object.assign({}, st0.anom[c.p]); st.anom[c.p][c.id] = (st.anom[c.p][c.id] || 0) + 1;
            } else if (c.type === 'astro') {
                if (st0.expe) { st.expe = Object.assign({}, st0.expe); st.expe.slots += Math.floor(Math.sqrt(c.to)) - Math.floor(Math.sqrt(st.expe.astro || st.astro || 0)); st.expe.astro = c.to; }
                const tp = c.tmpl || this.tmplPlanet(st);
                if (tp && st.planets[tp]) {
                    st.newN = (st.newN || 0) + 1; const key = '[nowa ' + st.newN + ']', N = this.clone(st.planets[tp]);
                    N.name = 'nowa planeta (jak ' + tp + ')'; N.synthetic = true; N.ts = 0;
                    if (N.crawl) { N.crawl.n = 0; }
                    st.planets[key] = N;
                    st.tech = st0.tech.concat(st0.tech.filter(t => t.p === tp).map(t => Object.assign(this.clone(t), { p: key })));
                    st.etech = (st0.etech || []).concat((st0.etech || []).filter(t => t.p === tp).map(t => Object.assign(this.clone(t), { p: key })));
                    if (st.expe) st.etech.filter(t => t.p === key).forEach(e => { st.expe.bR += e.cur.er || 0; st.expe.bS += e.cur.es || 0; });
                }
                st.nPl = (st.nPl || 0) + 1 + (c.res || 0); st.maxPl = Math.max(st.maxPl || 0, st.nPl); st.astro = c.to;
                if (c.res) st.mobNew = false;   // planeta mobilna już zajęła swoje miejsce
            }
            return st;
        },
        //   Zmiana liczona tymi samymi przelicznikami co kroki rankingu. P.adj = lista zmian (do zakładki Dane).
        applyFresh: function(st, rs, lft, fresh, A) {
            const lftTs = (lft && lft.ts) || 0;
            Object.keys(st.planets).forEach(p => {
                const F = fresh[p], P = st.planets[p]; if (!F) return; P.adj = [];
                if (F.mines && (F.minesTs || 0) > (P.ts || 0)) Object.keys(A.MINES).forEach(id => {
                    const L0 = P.lvl[id] || 0, L1 = F.mines[id], m = A.MINES[id]; if (!(L1 > 0) || !(L0 > 0) || L1 === L0) return;
                    P.base[m.r] = (P.base[m.r] || 0) * this.g(L1) / this.g(L0);
                    P.efree -= Math.ceil(m.e * this.g(L1)) - Math.ceil(m.e * this.g(L0)); P.lvl[id] = L1; P.adj.push({ id: id, from: L0, to: L1 });
                    if (P.crawl && P.crawl.g > 0) P.crawl.max = Math.floor(8 * ((P.lvl['1'] || 0) + (P.lvl['2'] || 0) + (P.lvl['3'] || 0)) * P.crawl.g);
                });
                if (F.lfb && (F.lfbTs || 0) > (P.ts || 0)) {
                    if (F.lfb['12111'] != null && F.lfb['12111'] >= 0) P.mrc = +F.lfb['12111'];   // [v54.861] poziom CBM ze strony Budynków FŻ / Imperium
                    if (P.race === 2 && F.lfb['12108'] != null && F.lfb['12108'] >= 0) P.meg = +F.lfb['12108'];   // [v54.870] Megalit
                    if (P.race && F.lfb[A.RC[P.race]] != null && F.lfb[A.RC[P.race]] >= 0) P.rc = +F.lfb[A.RC[P.race]];   // [v54.871] centrum badań aktywnej rasy
                    Object.keys(P.lfb).forEach(id => {
                        const b = P.lfb[id], L1 = F.lfb[id]; if (L1 == null || L1 === b.lvl) return; const d = L1 - b.lvl;
                        A.RES.forEach(r => { if (b.per[r]) P.local[r] = Math.max(0, (P.local[r] || 0) + b.per[r] * d); });
                        P.adj.push({ id: id, from: b.lvl, to: L1 }); b.lvl = L1;
                    });
                    Object.keys(P.amp).forEach(id => {
                        const a = P.amp[id], L1 = F.lfb[id]; if (L1 == null || L1 === a.lvl) return;
                        if ((F.lfbTs || 0) > lftTs && a.a > 0) { const k = a.a / 100, f = (1 + k * L1) / (1 + k * a.lvl); st.tech.forEach(t => { if (t.p !== p) return; A.RES.forEach(r => { t.cur[r] = (t.cur[r] || 0) * f; t.per[r] = (t.per[r] || 0) * f; }); }); }
                        P.adj.push({ id: id, from: a.lvl, to: L1 }); a.lvl = L1;
                    });
                }
                if (F.crawl != null && (F.crawlTs || 0) > (P.ts || 0) && P.crawl && F.crawl !== P.crawl.n) { P.adj.push({ id: '217', from: P.crawl.n, to: F.crawl }); P.crawl.n = F.crawl; }
            });
            const upd = (t, isE) => {
                const F = fresh[t.p]; if (!F || !F.lft || !((F.lftTs || 0) > lftTs)) return; const L1 = F.lft[t.id]; if (!(L1 > 0) || L1 === t.lvl) return;
                const d = L1 - t.lvl, P = st.planets[t.p];
                Object.keys(t.per).forEach(r => { const dv = (t.per[r] || 0) * d; t.cur[r] = Math.max(0, (t.cur[r] || 0) + dv); if (isE && st.expe) { if (r === 'er') st.expe.bR += dv; if (r === 'es') st.expe.bS += dv; } });
                if (P && P.adj) P.adj.push({ id: t.id, from: t.lvl, to: L1 }); t.lvl = L1;
            };
            st.tech.forEach(t => upd(t, false)); (st.etech || []).forEach(t => upd(t, true));
            const ampF = P => Object.keys(P.amp || {}).reduce((f, id) => f * (1 + ((P.amp[id].a || 0) / 100) * (P.amp[id].lvl || 0)), 1);
            const meas = {}; st.tech.concat(st.etech || []).forEach(t => { if (t.lvl > 0 && st.planets[t.p] && !meas[t.id]) meas[t.id] = { per: t.per, f: ampF(st.planets[t.p]) }; });
            const lfLv = (A && A.lfLv) || {};
            Object.keys(st.planets).forEach(p => {
                const F = fresh[p], P = st.planets[p]; if (!F || !F.lft0) return;
                Object.keys(F.lft0).forEach(id => {
                    if ((F.lft && F.lft[id] > 0) || st.tech.some(t => t.p === p && t.id === id) || (st.etech || []).some(t => t.p === p && t.id === id)) return;
                    let per = null, approx = false; const m = meas[id];
                    if (m) { per = {}; Object.keys(m.per).forEach(r => { per[r] = (m.per[r] || 0) / m.f * ampF(P); }); }
                    else if (A && A.LFT_BASE && A.LFT_BASE[id]) { const lv = parseInt(lfLv[+id[1]], 10) || 0; per = {}; Object.keys(A.LFT_BASE[id]).forEach(r => { per[r] = A.LFT_BASE[id][r] / 100 * (1 + lv / 1000) * ampF(P); }); approx = true; }
                    if (!per) return;
                    const isE = (per.er || 0) > 0 || (per.es || 0) > 0, cur = {}; Object.keys(per).forEach(r => { cur[r] = 0; });
                    if (isE) { if (st.etech) st.etech.push({ p: p, id: id, lvl: 0, cur: cur, per: per, zero: true, approx: approx }); }
                    else st.tech.push({ p: p, id: id, lvl: 0, cur: cur, per: per, zero: true, approx: approx });
                });
            });
            st.tech = st.tech.slice(); if (st.etech) st.etech = st.etech.slice();   // nowa lista → świeża suma badań (pamięć techTotal)
        },
        tmplPlanet: function(st) {
            const ps = Object.keys(st.planets).filter(p => !st.planets[p].synthetic && p !== st.mobile);
            if (!ps.length) return null;
            const v = p => ['m', 'c', 'd'].reduce((s, r) => s + (st.planets[p].base[r] || 0) * this.K(st, p, r) * ({ m: 1, c: 1.5, d: 3 })[r], 0);
            ps.sort((a, b) => v(a) - v(b)); return ps[Math.floor((ps.length - 1) / 2)];
        },
        // Ranking: przyrost wartości/h po kroku vs koszt kroku. o = { val, costFn(c, st) → {m,c,d}, A }
        rank: function(st, o) {
            const gv = o.gainVal || o.val, base = this.prodValue(st, gv), A = o.A;
            return this.candidates(st, A).map(c0 => {
                const cost = o.costFn(c0, st) || { m: 0, c: 0, d: 0 };
                const c = cost.extra && cost.extra.length ? Object.assign({}, c0, { extra: cost.extra }) : c0;   // [v55.009] pakiet zniżek (jak OGT)
                const after = this.apply(st, c, A), gainH = this.prodValue(after, gv) - base;
                const costV = cost.m * o.val.m + cost.c * o.val.c + cost.d * o.val.d;
                const days = gainH > 0 ? costV / (gainH * 24) : Infinity;
                const flags = [];
                if (c.type === 'mine' && after.planets[c.p].efree < 0) flags.push('energy');
                return Object.assign({}, c, { gainH: gainH, cost: cost, costV: costV, days: days, flags: flags });
            }).sort((a, b) => a.days - b.days);
        },
        // Kolejne kroki: zachłannie najlepszy zwrot → zastosuj → przelicz.
        //   until(x) = zatrzymaj po kroku spełniającym warunek; budget = limit czasu liczenia (ms).
        steps: function(st, o, n, filter, until, budget, start) {
            let cur = st; const out = []; let cum = (start && start.cum) || 0, tD = (start && start.tD) || 0, pv = this.prodValue(st, o.val); const t0 = Date.now();
            for (let i = 0; i < n; i++) {
                if (budget && Date.now() - t0 > budget) { out.timeout = true; break; }
                const list = this.rank(cur, o).filter(x => isFinite(x.days) && (!filter || filter(x)));
                if (!list.length) break;
                const best = list[0]; cum += best.costV; tD += pv > 0 ? best.costV / (pv * 24) : Infinity;
                const before = cur; cur = this.apply(cur, best, o.A); pv = this.prodValue(cur, o.val);
                out.push(Object.assign({}, best, { cumCostV: cum, prodAfter: pv, tDays: tD }, best.type === 'astro' ? { st: before } : {}));
                if (until && until(best)) break;
            }
            out.last = cur; out.cum = cum; out.tD = tD;   // [v54.858] do kontynuacji (szukanie Astrofizyki dalej)
            return out;
        },
        // Jak krok c zmienia zwrot innych kroków (wpływy krzyżowe).
        deps: function(st, c, o) {
            const before = {}; this.rank(st, o).forEach(x => { before[x.key] = x; });
            const after = this.apply(st, c, o.A), res = [];
            this.rank(after, o).forEach(x => {
                const b = before[x.key]; if (!b || x.key === c.key) return;
                if (!isFinite(b.days) || !isFinite(x.days)) return;
                const d = x.days - b.days; if (Math.abs(d) < Math.max(0.0005, b.days * 0.0001)) return;   // ≥0,01% zmiany
                res.push({ key: x.key, type: x.type, p: x.p, id: x.id, from: x.from, to: x.to, before: b.days, after: x.days, delta: d });
            });
            return res.sort((a, b) => a.delta - b.delta);
        },
        // Budowa modelu ze zapisanych odczytów. rs = { coords: odczyt Ustawień surowców }, lft = odczyt Bonusów FŻ, ampCfg = { id: % }.
        // ex (opcjonalnie) = { res:{m,c,d}/dobę, ships:{m,c,d}/dobę (koszt statków × stawka złomu), n: ekspedycji/dobę, astro, slots }
        //   więc Bonusy FŻ nie dają go w wierszach surowców: poziom z Imperium / Badań FŻ, wartość = 0,2% × (1 + poziom FŻ Rock'talów / 1000) × wzmacniacze planety.
        //   B (łączny bonus FŻ do klasy Zbieracz) z Bonusów FŻ, bez odczytu — suma poziomów tego badania.
        colEnh: function(st, lft, fresh, A) {
            const E = A && A.COL_ENH; if (!E || !fresh || st.cls !== 'collector') return;
            const lfLv = A.lfLv || {}, lv = parseInt(lfLv[+E.id[1]], 10) || 0, ampF = P => Object.keys(P.amp || {}).reduce((f, id) => f * (1 + ((P.amp[id].a || 0) / 100) * (P.amp[id].lvl || 0)), 1);
            let sum = 0, any = false;
            Object.keys(st.planets).forEach(p => {
                const F = fresh[p], P = st.planets[p]; if (!F || P.synthetic || p === st.mobile) return;
                const L = parseInt(F.lft && F.lft[E.id], 10) || 0, open = L > 0 || !!(F.lft0 && F.lft0[E.id] != null); if (!open) return;
                if (st.tech.some(t => t.p === p && t.id === E.id)) return;
                const per = E.pct / 100 * (1 + lv / 1000) * ampF(P); sum += per * L; any = true;
                st.tech.push({ p: p, id: E.id, lvl: L, cur: { col: per * L }, per: { col: per }, approx: true, zero: L === 0 });
            });
            if (!any) return;
            const cl = lft && lft.cls && lft.cls.collector; st.colB = cl != null && cl >= 0 ? cl / 100 : sum;
            st.tech = st.tech.slice();
        },
        discEnh: function(st, fresh, A) {
            const E = A && A.DISC_ENH; if (!E || !fresh || st.cls !== 'discoverer' || !st.expe || !st.etech) return;
            const lfLv = A.lfLv || {}, lv = parseInt(lfLv[+E.id[1]], 10) || 0, ampF = P => Object.keys(P.amp || {}).reduce((f, id) => f * (1 + ((P.amp[id].a || 0) / 100) * (P.amp[id].lvl || 0)), 1);
            let any = false;
            Object.keys(st.planets).forEach(p => {
                const F = fresh[p], P = st.planets[p]; if (!F || P.synthetic || p === st.mobile) return;
                const L = parseInt(F.lft && F.lft[E.id], 10) || 0, open = L > 0 || !!(F.lft0 && F.lft0[E.id] != null); if (!open) return;
                if (st.etech.some(t => t.p === p && t.id === E.id)) return;
                const per = E.pct / 100 * (1 + lv / 1000) * ampF(P); any = true;
                st.etech.push({ p: p, id: E.id, lvl: L, cur: { er: per * L, es: per * L }, per: { er: per, es: per }, approx: true, zero: L === 0 });
            });
            if (any) st.etech = st.etech.slice();
        },
        build: function(rs, lft, ampCfg, A, ex, acct, fresh) {
            const st = { planets: {}, tech: [], etech: [], plasma: { lvl: 0, pct: { m: 0, c: 0, d: 0 } }, techObs: { m: 0, c: 0, d: 0 }, expe: null, warn: [] };
            let techObsSet = false; const clsVotes = {};
            Object.keys(rs || {}).forEach(p => {
                const s = rs[p]; if (!s || !s.mine || !(s.mine.m > 0 || s.mine.c > 0 || s.mine.d > 0)) return;
                const rows = s.rows || {}, base = { m: s.mine.m || 0, c: s.mine.c || 0, d: s.mine.d || 0 };
                let race = 0; Object.keys(rows).forEach(id => { const mm = /^1([1-4])1\d\d$/.exec(id); if (mm) race = +mm[1]; });
                const P = { name: s.name || '', race: race, base: base, lvl: Object.assign({}, s.lvl || {}), efree: s.efree || 0,
                            local: { m: 0, c: 0, d: 0 }, other: { m: 0, c: 0, d: 0 }, lfb: {}, amp: {},
                            rc: race && rows[A.RC[race]] ? (rows[A.RC[race]].lvl || 0) : 0, mrc: rows['12111'] ? (rows['12111'].lvl || 0) : 0,
                            meg: rows['12108'] ? (rows['12108'].lvl || 0) : 0, est: !!s.est, ts: s.ts || 0 };
                Object.keys(A.LF_PROD).forEach(id => {
                    const def = A.LF_PROD[id]; if (def.race !== race) return;
                    const row = rows[id] || { lvl: 0 }, lvl = row.lvl || 0, per = {}; let measured = false;
                    Object.keys(def.pct).forEach(r => {
                        if (!base[r]) return;
                        if (lvl > 0 && row[r] > 0) { per[r] = row[r] / base[r] / lvl; measured = true; P.local[r] += row[r] / base[r]; }
                        else per[r] = def.pct[r] / 100;
                    });
                    P.lfb[id] = { lvl: lvl, per: per, measured: measured, approx: !!def.approx && !measured };
                });
                Object.keys(A.LF_AMP).forEach(id => {
                    const def = A.LF_AMP[id]; if (def.race !== race) return;
                    const a = (ampCfg && ampCfg[id] != null && ampCfg[id] !== '') ? parseFloat(ampCfg[id]) : def.pct;
                    P.amp[id] = { lvl: rows[id] ? (rows[id].lvl || 0) : 0, a: (a > 0 ? a : 0) };
                });
                const pl = rows['122'], tf = rows['1006'], cr = rows['217'], clsRow = s.clsId ? rows[s.clsId] : null, itRow = rows['1000'];   // 1000 = „Przedmioty” (dopalacze)
                const ofRows = ['1001', '1002', '1003'].map(k => rows[k]).filter(Boolean);   // [55.010] geolog, mechanik, sztab dowodzenia
                P.item = { m: 0, c: 0, d: 0 }; P.offi = { m: 0, c: 0, d: 0 };
                const crN = s.crawl ? Math.min(s.crawl.n || 0, s.crawl.max > 0 ? s.crawl.max : (s.crawl.n || 0)) : 0, sumL = (P.lvl['1'] || 0) + (P.lvl['2'] || 0) + (P.lvl['3'] || 0);
                P.crawl = { n: s.crawl ? (s.crawl.n || 0) : 0, max: s.crawl ? (s.crawl.max || 0) : 0, pc: {}, g: 1 };
                if (P.crawl.max > 0 && sumL > 0) P.crawl.g = P.crawl.max / (8 * sumL);
                P.cls = { m: 0, c: 0, d: 0 }; if (s.cls) clsVotes[s.cls] = (clsVotes[s.cls] || 0) + 1;
                if (pl && pl.lvl > st.plasma.lvl) st.plasma.lvl = pl.lvl;
                A.RES.forEach(r => {
                    if (!base[r]) return;
                    let pos = 0; Object.keys(rows).forEach(id => { if (A.SKIP_ROWS[id]) return; const v = rows[id][r]; if (v > 0) pos += v; });
                    const kObs = pos / base[r], tObs = tf && tf[r] > 0 ? tf[r] / base[r] : 0, pObs = pl && pl[r] > 0 ? pl[r] / base[r] : 0;
                    if (!techObsSet && tObs > 0) st.techObs[r] = tObs;
                    const crNow = cr && cr[r] > 0 ? cr[r] / base[r] : 0;
                    P.crawl.pc[r] = crN > 0 && crNow > 0 ? crNow / crN : 0.0002 * (s.cls === 'collector' ? 1.5 : 1);
                    P.cls[r] = clsRow && clsRow[r] > 0 ? clsRow[r] / base[r] : (s.est && s.cls === 'collector' ? 0.25 : 0);   // [v54.952] szacunek: Zbieracz +25%
                    P.other[r] = Math.max(0, kObs - 1 - P.local[r] - tObs - pObs - crNow - P.cls[r]);
                    P.item[r] = itRow && itRow[r] > 0 ? Math.min(P.other[r], itRow[r] / base[r]) : 0;   // [55.010] część „Reszty” od przedmiotów
                    P.offi[r] = Math.min(Math.max(0, P.other[r] - P.item[r]), ofRows.reduce((a, x) => a + (x[r] > 0 ? x[r] : 0), 0) / base[r]);   // [55.010] część od oficerów
                });
                if (tf) techObsSet = true;
                st.planets[p] = P;
            });
            A.RES.forEach(r => { st.plasma.pct[r] = st.plasma.lvl * A.PLASMA[r] / 100; });
            st.cls = Object.keys(clsVotes).sort((a, b) => clsVotes[b] - clsVotes[a])[0] || ''; st.crawlMul = 1;
            st.astro = (acct && acct.astro > 0) ? acct.astro : ((ex && ex.astro) || 0);
            st.nPl = (acct && acct.nPl > 0) ? acct.nPl : Object.keys(st.planets).length;
            st.maxPl = (acct && acct.maxPl > 0) ? acct.maxPl : st.nPl;
            st.mobile = (acct && acct.mobile && acct.mobile !== 'new') ? acct.mobile : ''; st.mobNew = !!(acct && acct.mobile === 'new');
            const byPlanet = (lft && lft.byPlanet) || {};
            Object.keys(byPlanet).forEach(p => {
                Object.keys(byPlanet[p]).forEach(id => {
                    const t = byPlanet[p][id]; if (!t || !(t.lvl > 0)) return;
                    const cur = {}, per = {};
                    A.RES.forEach(r => { const v = (t.pct && t.pct[r]) || 0; cur[r] = v / 100; per[r] = v / 100 / t.lvl; });
                    if (cur.m > 0 || cur.c > 0 || cur.d > 0) st.tech.push({ p: p, id: String(id), lvl: t.lvl, cur: cur, per: per });
                    const er = ((t.pct && t.pct.er) || 0) / 100, es = ((t.pct && t.pct.es) || 0) / 100;
                    if (er > 0 || es > 0) st.etech.push({ p: p, id: String(id), lvl: t.lvl, cur: { er: er, es: es }, per: { er: er / t.lvl, es: es / t.lvl } });
                });
            });
            //   Wcześniej badania FŻ wypadały z modelu całkowicie — K bez nich, więc zwrot kopalń i plazmy był zawyżony (dłuższy),
            //   a badań FŻ nie było w rankingu. Po otwarciu Formy życia → Bonusy liczy się dokładnie jak dotąd.
            if (!st.tech.length && fresh && A && A.LFT_BASE) {
                const lfLv = A.lfLv || {}, ampF = P => Object.keys(P.amp || {}).reduce((f, id) => f * (1 + ((P.amp[id].a || 0) / 100) * (P.amp[id].lvl || 0)), 1);
                Object.keys(st.planets).forEach(p => {
                    const F = fresh[p], P = st.planets[p]; if (!F || !F.lft) return;
                    Object.keys(F.lft).forEach(id => {
                        const L = parseInt(F.lft[id], 10) || 0, b = A.LFT_BASE[id]; if (!(L > 0) || !b) return;
                        const lv = parseInt(lfLv[+String(id)[1]], 10) || 0, per = {}, cur = {};
                        Object.keys(b).forEach(r => { per[r] = b[r] / 100 * (1 + lv / 1000) * ampF(P); cur[r] = per[r] * L; });
                        st.tech.push({ p: p, id: String(id), lvl: L, cur: cur, per: per, approx: true });
                    });
                });
                if (st.tech.length) st.techApprox = true;
            }
            if (st.tech.length && !st.techApprox) A.RES.forEach(r => {
                const sum = this.techTotal(st, r), obs = st.techObs[r] || 0;
                if (obs > 0 && Math.abs(sum - obs) > 0.0015) st.warn.push('lft-stale');
            });
            if (ex && ex.n > 0) {
                const tot = (lft && lft.totals) || {};
                let bR = tot.er != null ? tot.er / 100 : 0, bS = tot.es != null ? tot.es / 100 : 0;
                if (tot.er == null) st.etech.forEach(t => { bR += t.cur.er; });
                if (tot.es == null) st.etech.forEach(t => { bS += t.cur.es; });
                const div = (o, k) => ({ m: (o.m || 0) / k, c: (o.c || 0) / k, d: (o.d || 0) / k });
                const slots0 = ex.slots > 0 ? ex.slots : Math.floor(Math.sqrt(ex.astro || 0)) + (st.cls === 'discoverer' ? 2 : 0);   // [v54.876] Odkrywca: +2 sloty ekspedycji
                st.expe = { n: ex.n, astro: ex.astro || 0, slots0: slots0, slots: slots0, bR: bR, bS: bS, bR0: bR, bS0: bS,
                            resBase: div(ex.res || {}, 1 + bR), shipBase: div(ex.ships || {}, 1 + bS), res: ex.res || {}, ships: ex.ships || {} };
            }
            if (fresh) this.applyFresh(st, rs, lft, fresh, A);   // po odczycie ekspedycji (bonusy badań ekspedycyjnych)
            try { this.colEnh(st, lft, fresh, A); } catch (_) { /* 12218 */ }
            try { this.discEnh(st, fresh, A); } catch (_) { /* 14218 */ }
            st.warn = st.warn.filter((w, i, a) => a.indexOf(w) === i);
            return st;
        }
    },

    // ── parsery DOM ─────────────────────────────────────────────────────────────────────────
    _num: function(t) {
        const s = String(t == null ? '' : t).replace(/ /g, ' ').trim();
        const m = s.match(/^(-?)([\d.\s]+)$/); if (!m) return 0;
        const n = parseInt(m[2].replace(/[^\d]/g, ''), 10); return isNaN(n) ? 0 : (m[1] ? -n : n);
    },
    // Procent w formacie PL: „7,28%”, „1.898%” (kropka = tysiące), „1.234,56%”, „-”. Zwraca liczbę albo null.
    _pct: function(t) {
        let s = String(t == null ? '' : t).replace(/[\s\u00a0%+]/g, '').replace(/^Maks\.?/i, '').replace(/^[^\d-]*:/, '');   // [v55.009] „Łącznie: 37,4%” (bonus klasy w Bonusach FŻ)
        if (!/\d/.test(s)) return null;
        s = s.indexOf(',') >= 0 ? s.replace(/\./g, '').replace(',', '.') : (/^-?\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
        const v = parseFloat(s); return isFinite(v) ? v : null;
    },
    //   w dymku (title / data-tooltip-title). Najpierw pełna liczba z dymku, potem tekst; skrót przeliczamy jako ostatnią deskę ratunku.
    _abbr: function(t) {
        const s = String(t == null ? '' : t).replace(/[\s ]/g, '');
        const m = s.match(/^(-?)(\d+(?:[.,]\d+)?)(k|tys\.?|m|mn|mln|mio|g|mld|bn|md)$/i); if (!m) return null;
        const mul = { k: 1e3, tys: 1e3, 'tys.': 1e3, m: 1e6, mn: 1e6, mln: 1e6, mio: 1e6, g: 1e9, mld: 1e9, bn: 1e9, md: 1e9 }[m[3].toLowerCase()];
        const v = parseFloat(m[2].replace(',', '.')) * mul; return m[1] ? -v : v;
    },
    _cellNum: function(td) {
        if (!td) return 0;
        const els = [td].concat(Array.prototype.slice.call(td.querySelectorAll('[title],[data-tooltip-title]')));
        for (const el of els) {
            const tt = String(el.getAttribute('data-tooltip-title') || el.getAttribute('title') || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;| /g, ' ').trim();
            // pełna liczba w dymku, także z częścią ułamkową po przecinku: „3.149.442,568”
            const mm = tt.match(/^(-?)(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d+))?$/);
            if (mm) { const v = parseInt(mm[2].replace(/[^\d]/g, ''), 10) + (mm[3] ? parseFloat('0.' + mm[3]) : 0); return mm[1] ? -v : v; }
        }
        const txt = String(td.textContent || '').replace(/ /g, ' ').trim();
        const n = this._num(txt); if (n || /^-?0+$/.test(txt.replace(/[\s.]/g, ''))) return n;
        const a = this._abbr(txt); if (a != null) { this._approxSeen = true; return Math.round(a); }
        return 0;
    },
    //   i Bonusy FŻ (badania FŻ, bonus klasy) — bez ręcznego wchodzenia na każdą planetę. Tylko odczyty starsze niż 1 h; po kolei co 0,4 s;
    //   na koniec wracamy na planetę, na której jesteś (GET z cp= zmienia „bieżącą planetę” w grze).
    RS_MAX_AGE: 3600000,
    refreshAllRs: async function(force) {
        if (this._rsBusy) return 0; this._rsBusy = true; let n = 0, switched = false, gone = false;
        const leave = () => { gone = true; }; window.addEventListener('pagehide', leave); window.addEventListener('beforeunload', leave);   // przejście na inną stronę → przerwij
        const base = location.origin + location.pathname.replace(/index\.php.*/, ''), get = async url => { const r = await fetch(base + url, { credentials: 'same-origin' }); if (!r.ok) throw new Error('HTTP ' + r.status); return new DOMParser().parseFromString(await r.text(), 'text/html'); };
        const sleep = ms => new Promise(r => setTimeout(r, ms)), cur = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content;
        try {
            const ids = App.Storage.get('ogc_planet_ids', {}) || {}, all = App.Storage.get(this.RS_KEY, {}) || {}, now = Date.now(), maxAge = force ? 0 : this.RS_MAX_AGE;
            const todo = Object.keys(ids).filter(c => /^\[\d+:\d+:\d+\]$/.test(c) && /^[0-9]+$/.test(String(ids[c])) && !(all[c] && now - (all[c].ts || 0) < maxAge));
            for (const c of todo) {
                if (gone) break;
                try {
                    switched = true; const doc = await get('index.php?page=ingame&component=resourcesettings&cp=' + encodeURIComponent(ids[c])), cp = this._curPlanet(doc);
                    if (!cp || cp.coords !== c || cp.moon) continue;
                    const r = this.parseResourceSettings(doc); if (!r) continue;
                    const a2 = App.Storage.get(this.RS_KEY, {}) || {}; r.ts = Date.now(); r.name = cp.name; a2[c] = r; App.Storage.set(this.RS_KEY, a2); n++;
                } catch (e1) { App.Logger.error('Amort.refreshAllRs.' + c, e1); }
                await sleep(400);
            }
            const lft = App.Storage.get(this.LFT_KEY, null);
            if (force || !lft || now - (lft.ts || 0) > maxAge) {
                try { const doc = await get('index.php?page=ingame&component=lfbonuses'), r = this.parseLfBonuses(doc), old = App.Storage.get(this.LFT_KEY, null) || {};
                    if (r && (this._lftComplete(r) || r.n >= (old.n || 0))) { r.ts = Date.now(); App.Storage.set(this.LFT_KEY, r); n++; } /* niepełny odczyt nie nadpisuje pełniejszego */ } catch (e2) { App.Logger.error('Amort.refreshAllRs.lfb', e2); }
            }
        } finally {
            window.removeEventListener('pagehide', leave); window.removeEventListener('beforeunload', leave);
            // powrót na planetę z chwili ⟳ — tylko gdy dalej jesteś na tej samej stronie i planecie (nie cofamy Twojej zmiany planety)
            const still = (document.querySelector('meta[name="ogame-planet-id"]') || {}).content === cur;
            if (switched && !gone && still && cur && /^[0-9]+$/.test(cur)) { try { await get('index.php?page=ingame&component=overview&cp=' + cur); } catch (_) { /* powrót na planetę */ } }
            this._rsBusy = false; if (n) { this._dirty = true; this._stepsCache = null; try { if (this.isOpen()) this.render(); } catch (_) { /* odśw. */ } }
        }
        return n;
    },
    _curPlanet: function(doc) {
        const c = doc.querySelector('meta[name="ogame-planet-coordinates"]'), t = doc.querySelector('meta[name="ogame-planet-type"]'), n = doc.querySelector('meta[name="ogame-planet-name"]');
        if (!c) return null;
        const moon = !!(t && /^(moon|3)$/.test(t.getAttribute('content') || ''));
        return { coords: '[' + (c.getAttribute('content') || '') + ']', moon: moon, name: n ? (n.getAttribute('content') || '') : '' };
    },
    // Ustawienia surowców → { lvl:{1,2,3}, mine:{m,c,d}, rows:{id:{lvl,m,c,d,e}}, hourly:{m,c,d}, efree }
    parseResourceSettings: function(doc) {
        const tbl = doc.querySelector('table.listOfResourceSettingsPerPlanet'); if (!tbl) return null;
        const out = { lvl: {}, mine: { m: 0, c: 0, d: 0 }, rows: {}, hourly: null, efree: 0 }; this._approxSeen = false;
        Array.prototype.forEach.call(tbl.querySelectorAll('tr'), tr => {
            const cls = (tr.className || '').split(/\s+/), cells = tr.children;
            if (cls.indexOf('summaryHourly') >= 0 && cells.length >= 5) {
                out.hourly = { m: this._cellNum(cells[1]), c: this._cellNum(cells[2]), d: this._cellNum(cells[3]) };
                const em = String(cells[4].textContent).replace(/\s/g, '').match(/^(-?[\d.]+)\//);
                if (em) out.efree = this._num(em[1]);
                return;
            }
            const id = cls.filter(x => /^\d+$/.test(x))[0]; if (!id || cells.length < 6) return;
            const name = cells[0].textContent || '';
            const lm = name.match(/\((?:Poziom|Level|Stufe|Niveau)\s*:?\s*(\d+)\)/i) || name.match(/:\s*(\d+)\s*(?:\/|\))/);
            const row = { lvl: lm ? parseInt(lm[1], 10) : 0, m: this._cellNum(cells[2]), c: this._cellNum(cells[3]), d: this._cellNum(cells[4]), e: this._cellNum(cells[5]) };
            out.rows[id] = row;
            if (id === '217') { const cm = name.match(/:\s*([\d.\s]+?)\s*\/\s*([\d.\s]+?)\s*\)/); if (cm) out.crawl = { n: this._num(cm[1]), max: this._num(cm[2]) }; }
            const nm = name.replace(/\s+/g, ' ').trim();
            if (!/Sojusz|Alliance|Allianz/i.test(nm)) {
                const k = /^(Zbieracz|Collector|Kollektor)\b/i.test(nm) ? 'collector' : /^(Odkrywca|Discoverer|Entdecker)\b/i.test(nm) ? 'discoverer' : /^(Generał|General)\b/i.test(nm) ? 'general' : '';
                if (k) { out.cls = k; out.clsId = id; }
            }
            if (id === '1') { out.lvl['1'] = row.lvl; out.mine.m = row.m; }
            if (id === '2') { out.lvl['2'] = row.lvl; out.mine.c = row.c; }
            if (id === '3') { out.lvl['3'] = row.lvl; out.mine.d = row.d; }
        });
        if (!(out.mine.m > 0 || out.mine.c > 0 || out.mine.d > 0)) return null;
        if (this._approxSeen) out.approx = true;   // część liczb tylko ze skrótu gry (bez dymku) — wynik przybliżony
        return out;
    },
    // Bonusy FŻ → { byPlanet: { coords: { techId: { lvl, slot, pct:{m,c,d} } } }, ids: { planetId: coords } }
    parseLfBonuses: function(doc) {
        const out = { byPlanet: {}, ids: {}, totals: {}, n: 0, ph: {}, rs: {}, rc: {} }; let any = false;   // ph = „Suma” planety z nagłówka, rs/rc = suma i liczba wierszy badań planety
        // ResultBooster = „Bonus przy znalezieniu surowców" (ekspedycje), ShipResultBooster = bonus do statków z ekspedycji.
        const CAT = { metal: 'm', crystal: 'c', deuterium: 'd', ResultBooster: 'er', ShipResultBooster: 'es' };
        Object.keys(CAT).forEach(cat => {
            const hd = doc.querySelector('inner-bonus-item-heading[data-toggable="' + cat + '"] .subCategoryBonus');
            if (hd) { const v = this._pct(hd.textContent); if (v != null) out.totals[CAT[cat]] = v; }   // „Suma” z gry, np. 3,3%
            const sec = doc.querySelector('bonus-item-content[data-toggable-target="' + cat + '"]'); if (!sec) return;
            Array.prototype.forEach.call(sec.querySelectorAll('inner-bonus-item-heading[data-toggable]'), h => {
                const pid = h.getAttribute('data-toggable'); if (!/^\d+$/.test(pid || '')) return;
                const ttl = h.querySelector('.subCategoryTitle'), cm = ttl ? (ttl.textContent || '').match(/\[(\d+:\d+:\d+)\]/) : null; if (!cm) return;
                const coords = '[' + cm[1] + ']'; out.ids[pid] = coords; const k = CAT[cat];
                const hv = this._pct((h.querySelector('.subCategoryBonus') || {}).textContent);
                (out.ph[k] = out.ph[k] || {})[coords] = hv == null ? 0 : hv; (out.rs[k] = out.rs[k] || {})[coords] = 0; (out.rc[k] = out.rc[k] || {})[coords] = 0;
                const body = sec.querySelector('bonus-item-content[data-toggable-target="' + pid + '"]'); if (!body) return;
                Array.prototype.forEach.call(body.querySelectorAll('space-object-technology'), row => {
                    const icon = row.querySelector('technology-icon'); if (!icon) return;
                    let tid = null; Array.prototype.forEach.call(icon.attributes, a => { const mm = /^lifeformtech(\d{5})$/i.exec(a.name); if (mm) tid = mm[1]; });
                    const it = row.children; if (!tid || it.length < 4) return;
                    const lvl = parseInt((it[1].textContent || '').replace(/[^\d]/g, ''), 10) || 0;
                    const pct = this._pct(it[it.length - 1].textContent) || 0;
                    const P = out.byPlanet[coords] = out.byPlanet[coords] || {};
                    const T = P[tid] = P[tid] || { lvl: lvl, slot: parseInt(it[0].textContent, 10) || 0, pct: { m: 0, c: 0, d: 0, er: 0, es: 0 } };
                    T.pct[k] = pct; T.lvl = Math.max(T.lvl, lvl); any = true; out.n++; out.rs[k][coords] += pct; out.rc[k][coords]++;
                });
            });
        });
        out.cls = {};
        Array.prototype.forEach.call(doc.querySelectorAll('inner-bonus-item-heading'), h => {
            const t = ((h.querySelector('.subCategoryTitle') || {}).textContent || '').trim(), id = h.getAttribute('data-toggable') || '';
            if (/\[\d+:\d+:\d+\]/.test(t)) return;
            const k = id === '601' || /^(Zbieracz|Collector)/i.test(t) ? 'collector' : id === '603' || /^(Odkrywca|Discoverer)/i.test(t) ? 'discoverer' : id === '602' || /^(Generał|General)/i.test(t) ? 'general' : '';
            if (k && out.cls[k] == null) { const v = this._pct((h.querySelector('.subCategoryBonus') || {}).textContent); if (v != null) out.cls[k] = v; }
        });
        return any ? out : null;
    },

    // ── zbieranie danych (tylko z otwartej strony) ──────────────────────────────────────────
    capture: function() {
        try {
            const href = location.href; App.Utils.captureGameNames(document);   // [v54.870] nazwy z gry
            if (this.RS_URL.test(href)) {
                const cp = this._curPlanet(document); if (!cp) { this._rsWhy = 'strona nie podała współrzędnych planety'; return false; } if (cp.moon) { this._rsWhy = 'moon'; return false; }
                const r = this.parseResourceSettings(document);
                if (!r) { const t = document.querySelector('table.listOfResourceSettingsPerPlanet'); this._rsWhy = !t ? 'nie znalazłem tabeli Ustawień surowców' : 'w tabeli nie ma produkcji kopalń (metal/kryształ/deuter = 0)'; return false; }
                const all = App.Storage.get(this.RS_KEY, {}) || {}; r.ts = Date.now(); r.name = cp.name; all[cp.coords] = r;
                try { App.Storage.set(this.RS_KEY, all); }
                catch (eS) { this._rsWhy = (eS && eS.name === 'QuotaExceededError') ? 'brak miejsca w pamięci przeglądarki (localStorage) — zapis się nie udał' : 'zapis się nie udał: ' + ((eS && eS.message) || eS); throw eS; }
                this._rsDone = cp.coords; return true;
            }
            if (/component=(supplies|lfbuildings|lfresearch|facilities)\b/i.test(href) || document.querySelector('[data-technology="4001"],[data-technology="4003"],[data-technology="4004"],[data-technology="4006"]')) return this._captureLevels(document);
            if (/component=lfbonuses/i.test(href)) {
                const r = this.parseLfBonuses(document); if (!r) return false;
                if (this._lftBest && r.n < this._lftBest) return false;
                this._lftBest = r.n; r.ts = Date.now(); App.Storage.set(this.LFT_KEY, r);   // [55.023] unieważnij pamięć kroków
                return this._lftComplete(r);
            }
        } catch (e) { App.Logger.error('Amort.capture', e); }
        return false;
    },

    //   (2) suma nagłówków planet zgadza się z „Suma” kategorii (tolerancja zaokrągleń gry: 0,01 pp na planetę).
    //   Nie porównujemy sumy WIERSZY z „Suma” kategorii: gra zaokrągla każdy wiersz do 0,01%, a przy wielu identycznych
    //   planetach błąd się kumuluje (np. 17 planet × kilka badań) — stąd fałszywy komunikat „niepełny” w v54.855.
    _lftCheck: function(r) {
        const NM = { m: 'metal', c: 'kryształ', d: 'deuter' };
        if (!r || !r.totals) return 'brak sum z gry';
        for (const k of ['m', 'c', 'd']) {
            const tot = r.totals[k]; if (tot == null) continue;
            const f2 = v => String(Math.round(v * 100) / 100).replace('.', ',') + '%';
            if (r.ph && r.ph[k]) {
                const ph = r.ph[k], cs = Object.keys(ph);
                const miss = cs.filter(cd => ph[cd] > 0 && !((r.rc[k] || {})[cd] > 0));
                if (miss.length) return NM[k] + ': brak wierszy badań dla ' + miss.length + ' z ' + cs.length + ' planet (' + miss.slice(0, 3).join(', ') + (miss.length > 3 ? '…' : '') + ')';
                let s = 0; cs.forEach(cd => { s += ph[cd]; });
                if (Math.abs(s - tot) > 0.05 + 0.01 * cs.length) return NM[k] + ': suma planet ' + f2(s) + ' ≠ „Suma” ' + f2(tot) + ' (odczytano ' + cs.length + ' planet)';
            } else {   // stary zapis (v54.855) — bez nagłówków planet: suma wierszy, tolerancja wg liczby wierszy
                let s = 0, n = 0; Object.keys(r.byPlanet).forEach(p => Object.keys(r.byPlanet[p]).forEach(id => { const v = r.byPlanet[p][id].pct[k] || 0; if (v) { s += v; n++; } }));
                if (Math.abs(s - tot) > 0.05 + 0.006 * Math.max(n, Object.keys(r.byPlanet).length)) return NM[k] + ': suma badań ' + f2(s) + ' ≠ „Suma” ' + f2(tot);
            }
        }
        return '';
    },
    _lftComplete: function(r) { return !this._lftCheck(r); },
    //   kopalnie 0→poziom (z redukcją), budynki FŻ produkcyjne i wzmacniacze 0→poziom, badania FŻ wzorca 0→poziom.
    //   Nie wliczamy: elektrowni/energii, budynków mieszkalnych i żywności FŻ, centrum badań, kosztu kolonizatora.
    //   Pozycje = dokładnie to, co wchodzi do kosztu i zysku kroku. Nie liczymy: elektrowni/energii, budynków mieszkalnych i żywności FŻ,
    //   centrum badań, kosztu kolonizatora ani badań FŻ bez wpływu na produkcję/ekspedycje.
    astroPlan: function(c, st) {
        const U = App.Utils, C = App.Config.costs, items = [], tp = c.tmpl, P = tp && st.planets[tp];
        const push = (kind, id, nm, from, to, cost) => items.push({ kind: kind, id: id, name: nm, from: from, to: to, cost: { m: Math.floor(cost.m || 0), c: Math.floor(cost.c || 0), d: Math.floor(cost.d || 0) } });
        if (c.to > c.from) push('astro', '124', 'Astrofizyka', c.from, c.to, U.calcRangeCost(C.astro, c.from, c.to));
        if (P) {
            Object.keys(this.MINES).forEach(id => { const L = P.lvl[id] || 0, red = this._mineRed(C[this.MINES[id].key], P); if (L > 0) { const x = U.calcRangeCost(this._noCr(C[this.MINES[id].key]), 0, L); push('mine', id, this.name({ type: 'mine', id: id }), 0, L, { m: x.m * red, c: x.c * red, d: x.d * red }); } });
            Object.keys(P.lfb || {}).forEach(id => { const L = P.lfb[id].lvl; if (L > 0 && C[id]) push('lfb', id, this.name({ type: 'lfb', id: id }), 0, L, U.calcRangeCost(C[id], 0, L)); });
            Object.keys(P.amp || {}).forEach(id => { const L = P.amp[id].lvl; if (L > 0 && C[id]) push('amp', id, this.name({ type: 'amp', id: id }), 0, L, U.calcRangeCost(C[id], 0, L)); });
            st.tech.concat(st.etech || []).filter(t => t.p === tp && t.lvl > 0).sort((a, b) => a.id.localeCompare(b.id)).forEach(t => {
                const sum = { m: 0, c: 0, d: 0 }; for (let k = 0; k < t.lvl; k++) { const x = this.cost({ type: 'tech', p: tp, id: t.id, from: k }, st); sum.m += x.m; sum.c += x.c; sum.d += x.d; }
                push((st.etech || []).indexOf(t) >= 0 ? 'etech' : 'tech', t.id, this.name({ type: 'tech', id: t.id }), 0, t.lvl, sum);
            });
        }
        const total = items.reduce((a, x) => ({ m: a.m + x.cost.m, c: a.c + x.cost.c, d: a.d + x.cost.d }), { m: 0, c: 0, d: 0 });
        return { items: items, total: total, tmpl: tp, tmplName: P ? (P.name || '') : '' };
    },
    astroCost: function(c, st) {
        const pl = this.astroPlan(c, st), a = pl.items.find(x => x.kind === 'astro'), astro = a ? a.cost : { m: 0, c: 0, d: 0 };
        return { astro: astro, dev: { m: pl.total.m - astro.m, c: pl.total.c - astro.c, d: pl.total.d - astro.d }, total: pl.total };
    },
    // Okienko z planem nowej planety (nad oknem Amortyzacji).
    showPlan: function(c, st) {
        const pl = this.astroPlan(c, st), v = this.val(), V = x => x.m * v.m + x.c * v.c + x.d * v.d, e = this._esc;
        const kindName = { astro: 'Badanie', mine: 'Kopalnia', lfb: 'Budynek FŻ', amp: 'Wzmacniacz', tech: 'Badanie FŻ', etech: 'Badanie ekspe.' };
        let box = this.el.querySelector('#am-plan'); if (box) box.remove();
        box = document.createElement('div'); box.id = 'am-plan';
        box.innerHTML = '<div class="am-plan-in"><div class="am-head"><span>🪐 Nowa planeta — co zbudować</span><small>wzorzec: ' + e((pl.tmpl || '') + ' ' + (pl.tmplName || '')) + '</small><button type="button" class="am-x am-plan-x" style="margin-left:auto">✕</button></div>'
            + '<div class="am-body"><table><tr><th>Typ</th><th>Element</th><th class="num">Poziom</th><th class="num">Metal</th><th class="num">Kryształ</th><th class="num">Deuter</th><th class="num">Wartość</th></tr>'
            + pl.items.map(x => '<tr><td><span class="am-kind" style="color:' + this.kind(x.kind === 'astro' ? 'astro' : x.kind)[1] + '">' + kindName[x.kind] + '</span></td><td style="color:#dce9f6">' + e(x.name) + '</td><td class="num">' + x.from + ' → ' + x.to + '</td><td class="num">' + this.fmt(x.cost.m) + '</td><td class="num">' + this.fmt(x.cost.c) + '</td><td class="num">' + this.fmt(x.cost.d) + '</td><td class="num">' + this.fmt(V(x.cost)) + '</td></tr>').join('')
            + '<tr><td></td><td style="color:#dce9f6"><b>Razem</b></td><td></td><td class="num"><b>' + this.fmt(pl.total.m) + '</b></td><td class="num"><b>' + this.fmt(pl.total.c) + '</b></td><td class="num"><b>' + this.fmt(pl.total.d) + '</b></td><td class="num"><b>' + this.fmt(V(pl.total)) + '</b></td></tr></table>'
            + '<div class="am-hint" style="margin-top:6px">Kolejność jak na liście: najpierw Astrofizyka i kolonizacja, potem kopalnie, budynki FŻ, wzmacniacze i badania FŻ do poziomu Twojej typowej planety. '
            + 'Nie ujęte: elektrownie/energia, budynki mieszkalne i żywność FŻ, centrum badań, kolonizator oraz badania FŻ bez wpływu na produkcję i ekspedycje — dobuduj je jak zwykle.</div></div></div>';
        this.el.appendChild(box);
        box.addEventListener('click', ev => { if (ev.target === box || ev.target.closest('.am-plan-x')) box.remove(); });
    },
    // ── koszty (z istniejących funkcji LM: redukcje FŻ, mnożnik poziomu FŻ) ─────────────────
    //   Bonusy FŻ (ogc_cost_reduction) pokazują tę samą zniżkę — dla jednej planety — więc liczone razem dawały ją podwójnie.
    //   Poziom CBM znany → tylko on; nieznany → zapasowo % z Bonusów FŻ.
    _noCr: function(cfg) { const o = Object.assign({}, cfg); delete o._key; return o; },
    _mineRed: function(cfg, P) {
        if (P && P.mrc > 0) return 1 - Math.min(0.5, 0.005 * P.mrc);
        const cr = App.Utils.getCostReductionPct(cfg) || 0; return 1 - Math.min(50, Math.max(0, cr)) / 100;
    },
    //   (koszt zniżki < oszczędność na pakiecie). Kopalnia: CBM (12111, −0,5%/poz.) i Megalit (12108, −1%/poz. budynków FŻ Rock'tal, także CBM);
    //   budynek FŻ Rock'tal: Megalit; badanie FŻ: centrum badań rasy (−0,25%/poz.) i Megalit (gdy to Technologikum Run).
    //   Wynik: koszt całego pakietu + extra = [{ id, key, from, to }] (apply ustawia poziomy).
    BUNDLE: { mrc: { id: '12111', max: 100 }, meg: { id: '12108', max: 50 }, rc: { id: null, max: 200 } },
    costB: function(c, st, val) {
        const base = this.cost(c, st), P = st.planets[c.p];
        if (!P || !P.race || !val || !(c.type === 'mine' || c.type === 'lfb' || c.type === 'amp' || c.type === 'tech' || c.type === 'etech')) return base;
        const keys = [];
        if (P.race === 2) { if (c.type === 'mine') keys.push('mrc'); keys.push('meg'); }
        if ((c.type === 'tech' || c.type === 'etech') && this.RC[P.race]) keys.push('rc');
        if (!keys.length) return base;
        const V = x => x.m * val.m + x.c * val.c + x.d * val.d;
        const idOf = k => k === 'rc' ? this.RC[P.race] : this.BUNDLE[k].id;
        const total = (Q, items) => { const s2 = Object.assign({}, st, { planets: Object.assign({}, st.planets) }); s2.planets[c.p] = Q;
            return items.reduce((a, it) => { const x = this.cost(it, s2); return { m: a.m + x.m, c: a.c + x.c, d: a.d + x.d }; }, { m: 0, c: 0, d: 0 }); };
        let Q = Object.assign({}, P), items = [c], cur = base, curV = V(base); const extra = {};
        for (let guard = 0; guard < 40; guard++) {
            let best = null;
            keys.forEach(k => {
                const L = Q[k] || 0; if (L >= this.BUNDLE[k].max || !App.Config.costs[idOf(k)]) return;
                if (k === 'meg' && !items.some(it => (it.type === 'lfb' || it.type === 'amp') && /^121/.test(String(it.id)))) return;   // Megalit obniża tylko budynki FŻ Rock'tal
                const Q2 = Object.assign({}, Q); Q2[k] = L + 1;
                const it2 = items.concat([{ type: 'lfb', p: c.p, id: idOf(k), from: L }]), t2 = total(Q2, it2), v2 = V(t2);
                if (v2 < curV && (!best || v2 < best.v)) best = { k: k, Q: Q2, items: it2, t: t2, v: v2 };
            });
            if (!best) break;
            Q = best.Q; items = best.items; cur = best.t; curV = best.v;
            if (!extra[best.k]) extra[best.k] = { id: idOf(best.k), key: best.k, from: P[best.k] || 0, to: 0 };
            extra[best.k].to = Q[best.k];
            if (best.k === 'mrc' && keys.indexOf('meg') < 0) keys.push('meg');
        }
        const ex = Object.keys(extra).map(k => extra[k]);
        return ex.length ? Object.assign({}, cur, { extra: ex }) : base;
    },
    cost: function(c, st) {
        const U = App.Utils, C = App.Config.costs, P = st.planets[c.p] || {};
        if (c.type === 'mine') {
            const x = U.calcLevelCost(this._noCr(C[this.MINES[c.id].key]), c.from + 1), red = this._mineRed(C[this.MINES[c.id].key], P);
            return { m: Math.floor(x.m * red), c: Math.floor(x.c * red), d: Math.floor(x.d * red) };
        }
        if (c.type === 'lfb' || c.type === 'amp') {
            const x = U.calcLevelCost(C[c.id], c.from + 1);
            if (/^121/.test(String(c.id)) && String(c.id) !== '12108' && P.meg > 0 && !(U.getCostReductionPct(C[c.id]) > 0)) { const red = 1 - Math.min(0.5, 0.01 * P.meg); return { m: Math.floor(x.m * red), c: Math.floor(x.c * red), d: Math.floor(x.d * red) }; }
            return x;
        }
        if (c.type === 'anom') { const b = this.ANOM[c.id], k = Math.pow(1.5, c.from); return b && b.m != null ? { m: Math.floor(b.m * k), c: Math.floor(b.c * k), d: Math.floor(b.d * k) } : { m: 0, c: 0, d: 0 }; }
        if (c.type === 'plasma') return U.calcLevelCost(C.plasma_tech, c.from + 1);
        if (c.type === 'astro') return this.astroCost(c, st).total;
        if (c.type === 'crawl') { const k = Math.max(0, (c.to || 0) - (c.from || 0)); return { m: 2000 * k, c: 2000 * k, d: 1000 * k }; }
        if (c.type === 'tech' || c.type === 'etech') {
            const cfg = C[c.id]; if (!cfg) return { m: 0, c: 0, d: 0 };
            return U.calcLevelCost(cfg,c.from+1,{race:P.race,labLevel:P.rc});
        }
        return { m: 0, c: 0, d: 0 };
    },
    parseRate: function(v) {
        const a = String(v || '').trim().replace(/,/g, '.').split(/[:/;\s]+/).map(Number);
        return a.length === 3 && a.every(x => isFinite(x) && x > 0) ? { m: a[0], c: a[1], d: a[2] } : null;
    },
    ownRate: function() { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; return this.parseRate(cfg.rate); },
    val: function() {
        const own = this.ownRate();
        if (own) return { m: 1, c: own.m / own.c, d: own.m / own.d, base: 'm', own: true };
        const r = App.Storage.get('ogc_trade_ratio', { m: 3, c: 2, d: 1 }) || {};
        const R = { m: r.m > 0 ? r.m : 3, c: r.c > 0 ? r.c : 2, d: r.d > 0 ? r.d : 1 };
        const b = App.Storage.getRaw('ogc_trade_base', 'm'), bv = R[b] || R.m;
        return { m: bv / R.m, c: bv / R.c, d: bv / R.d, base: (R[b] ? b : 'm') };
    },
    RATE_PRESETS: [['3:2:1', 'jak OGT (domyślny OGT)'], ['2:1:1', ''], ['2.5:1.5:1', ''], ['4:2:1', ''], ['3:2:2', ''], ['1:1:1', 'surowce równe']],
    _ratePresetHtml: function() {
        const cur = String((App.Storage.get(this.CFG_KEY, {}) || {}).rate || ''), norm = v => { const r = this.parseRate(v); return r ? [r.m, r.c, r.d].join(':') : ''; }, cn = norm(cur);
        const opt = (v, lab, sel) => '<option value="' + this._esc(v) + '"' + (sel ? ' selected' : '') + '>' + this._esc(lab) + '</option>';
        const known = this.RATE_PRESETS.some(p => norm(p[0]) === cn);
        return '<select id="am-rate-pre" title="Gotowe kursy (wartość 1 kryształu i 1 deuteru w metalu obok)" style="background:#0d1520;color:#dce9f6;border:1px solid #2a3b50;border-radius:3px;font-size:11px;padding:1px 2px">'
            + opt('', 'z Handlu', !cur) + this.RATE_PRESETS.map(p => { const r = this.parseRate(p[0]); return opt(p[0], p[0].replace(/[.]/g, ',') + ' — ' + this._rateEq({ m: 1, c: r.m / r.c, d: r.m / r.d }) + (p[1] ? ' · ' + p[1] : ''), norm(p[0]) === cn); }).join('')
            + (cur && !known ? opt('*', 'własny: ' + cur, true) : '') + '</select>';
    },
    _rateEq: function(v) { const f = x => String(Math.round(x * 100) / 100).replace('.', ','); return v && v.m > 0 ? '1 K = ' + f(v.c / v.m) + ' M · 1 D = ' + f(v.d / v.m) + ' M' : ''; },   // [55.011] podgląd kursu (jak „1 = 1,5” w OGT)
    _tradeRateTxt: function() { const r = App.Storage.get('ogc_trade_ratio', { m: 3, c: 2, d: 1 }) || {}; return [r.m || 3, r.c || 2, r.d || 1].join(':'); },
    model: function() {
        const cfg = App.Storage.get(this.CFG_KEY, {}) || {};
        this.lfLv = App.Storage.get('ogc_lf_levels', {}) || {};
        let rs = App.Storage.get(this.RS_KEY, {}) || {}; const ids = App.Storage.get('ogc_planet_ids', {}) || {};
        if (Object.keys(ids).some(k => !/m$/.test(k))) rs = Object.keys(rs).reduce((o, c) => { if (ids[c]) o[c] = rs[c]; return o; }, {});
        const fresh = App.Storage.get(this.FRESH_KEY, {}) || {}, speed = this.speed();
        if (cfg.est !== false) { try { rs = Object.assign(this.estimateRs(rs, ids, fresh, speed), rs); } catch (e) { App.Logger.error('Amort.estimateRs', e); } }
        const st = this.calc.build(rs, App.Storage.get(this.LFT_KEY, null), cfg.amp || {}, this, this.expeInput(cfg), this.acctInput(), fresh);
        //   [55.011] Domyślnie jak OGame Tracker: przedmioty i oficerowie LICZENI (OGT bierze aktywne dopalacze z planety) — przełączniki je wyłączają.
        const noIt = !!cfg.noItems, noOf = !!cfg.noOffi;
        if (noIt || noOf) { st.noItems = noIt; st.noOffi = noOf; Object.keys(st.planets).forEach(p => { const P = st.planets[p]; this.RES.forEach(r => { P.other[r] = Math.max(0, (P.other[r] || 0) - (noIt && P.item ? P.item[r] || 0 : 0) - (noOf && P.offi ? P.offi[r] || 0 : 0)); }); }); }
        st.speed = speed; st.anomCfg = (cfg.anom || null); st.anom = {};   // [v54.871] łup z dziennika misji
        st.anomLock = {}; Object.keys(fresh).forEach(c => { if (fresh[c] && fresh[c].anomLock) st.anomLock[c] = fresh[c].anomLock; });   // [55.052]
        Object.keys(fresh).forEach(c => { const a = fresh[c] && fresh[c].anom; if (a && Object.keys(a).length && (!Object.keys(ids).length || ids[c])) st.anom[c] = Object.assign({}, a); });
        try { return this._applyBuilding(st); } catch (e) { App.Logger.error('Amort.applyBuilding', e); return st; }
    },
    speed: function() {
        try { const m = document.querySelector('meta[name="ogame-universe-speed"]'), v = m ? parseInt(m.getAttribute('content'), 10) : 0;
              if (v > 0) { if (App.Storage.get('ogc_amort_speed', 0) !== v) App.Storage.set('ogc_amort_speed', v); return v; } } catch (e) { /* brak meta */ }
        return parseInt(App.Storage.get('ogc_amort_speed', 0), 10) || 1;
    },
    posFactor: function(coords) {
        const m = /^\[\d+:\d+:(\d+)\]$/.exec(String(coords)), pos = m ? +m[1] : 0;
        return { m: { 6: 1.17, 7: 1.23, 8: 1.35, 9: 1.23, 10: 1.17 }[pos] || 1, c: { 1: 1.4, 2: 1.3, 3: 1.2 }[pos] || 1, d: 1 };
    },
    //   baza kopalni = 30/20/10 · L · 1,1^L · prędkość (metal/kryształ × pozycja, deuter × (1,44 − 0,004 · Tmax)),
    //   poziomy kopalń i budynków FŻ z Imperium / stron budowy, budynki FŻ z domyślnym % na poziom. Energii nie liczymy.
    playerClass: function() {
        const el = document.querySelector('#characterclass .characterclass, .sprite.characterclass'), s = el ? String(el.className) : '';
        const k = /\bminer\b/.test(s) ? 'collector' : /\bwarrior\b/.test(s) ? 'general' : /\bexplorer\b/.test(s) ? 'discoverer' : '';
        if (k) { App.Storage.setRaw('ogc_player_class', k); return k; }
        return App.Storage.getRaw('ogc_player_class', '') || '';
    },
    estimateRs: function(rs, ids, fresh, speed) {
        const out = {}, pr = App.EmpireData.records(), tc = App.Storage.get('ogc_planet_temp_cache', {}) || {};
        const plasma = parseInt((App.Storage.get('ogc_research_levels', {}) || {}).plasma_tech, 10) || 0, cls = this.playerClass();
        Object.keys(ids || {}).forEach(c => {
            if (/m$/.test(c) || rs[c] || !/^\[\d+:\d+:\d+\]$/.test(c)) return;
            const F = fresh[c] || {}, R = pr[c] || {}, bld = R.bld || {}, L = {};
            ['1', '2', '3'].forEach(id => { const v = F.mines && F.mines[id] != null ? F.mines[id] : bld[id]; L[id] = parseInt(v, 10) || 0; });
            if (!(L['1'] || L['2'] || L['3'])) return;
            let T = R.temp != null ? Number(R.temp) : NaN; if (!isFinite(T)) { const t = tc[c]; T = Number(t && typeof t === 'object' ? (t.max != null ? t.max : t.temp) : t); }
            if (!isFinite(T)) T = 20;
            const pf = this.posFactor(c), g = l => l * Math.pow(1.1, l), sp = speed || 1;
            const mine = { m: 30 * g(L['1']) * sp * pf.m, c: 20 * g(L['2']) * sp * pf.c, d: Math.max(0, 10 * g(L['3']) * (1.44 - 0.004 * T) * sp) };
            const rows = {}, lfb = Object.assign({}, R.lfb || {}, F.lfb || {});
            Object.keys(lfb).forEach(id => { if (/^1[1-4]1\d\d$/.test(id)) rows[id] = { lvl: parseInt(lfb[id], 10) || 0 }; });
            if (plasma > 0) rows['122'] = { lvl: plasma };
            const nm = ((ids[c] && typeof ids[c] === 'object' && ids[c].name) || R.name || '');
            out[c] = { est: true, name: nm, lvl: L, mine: mine, rows: rows, hourly: null, efree: 1e15, ts: Math.max(F.minesTs || 0, F.lfbTs || 0, 1), cls: cls,
                       crawl: F.crawl != null ? { n: F.crawl, max: 8 * (L['1'] + L['2'] + L['3']) } : null };
        });
        return out;
    },
    //   a st.building[klucz kroku] = poziom docelowy budowy (znak ⏳ w tabeli). Surowce na to są już wydane, więc cel z tym poziomem jest osiągnięty.
    _ipType: function(it) {
        const id = String(it.id);
        if (it.component === 'supplies' && /^[123]$/.test(id)) return { types: ['mine'], p: it.coords };
        if (it.component === 'lfbuildings') return { types: ['lfb', 'amp'], p: it.coords };
        if (it.component === 'lfresearch') return { types: ['tech', 'etech'], p: it.coords };
        if (it.component === 'research' && id === '122') return { types: ['plasma'], p: '' };
        return null;
    },
    _applyBuilding: function(st0) {
        const ip = ((App.Storage.get('ogc_in_production_v1', null) || {}).items) || {}; let st = st0; const building = {};
        Object.keys(ip).forEach(k => {
            const it = ip[k]; if (!it || !(it.toLevel > 0)) return; const t = this._ipType(it); if (!t) return; const id = String(it.id);
            for (let guard = 0; guard < 6; guard++) {
                const c = this.calc.candidates(st, this).find(x => t.types.indexOf(x.type) >= 0 && String(x.id) === id && (x.type === 'plasma' || x.p === t.p));
                if (!c) break;
                building[c.key] = Math.max(building[c.key] || 0, it.toLevel);
                if (c.from >= it.toLevel) break;
                st = this.calc.apply(st, c, this);
            }
        });
        st.building = building; return st;
    },
    acctInput: function() {
        try {
            const el = document.querySelector('#countColonies'), m = el ? String(el.textContent || '').replace(/\s/g, '').match(/(\d+)\/(\d+)/) : null;
            if (m) App.Storage.set('ogc_amort_cols', { n: +m[1], max: +m[2], ts: Date.now() });
            const cols = App.Storage.get('ogc_amort_cols', null) || {};
            const astro = parseInt((App.Storage.get('ogc_research_levels', {}) || {}).astro, 10) || 0;
            let nPl = cols.n || 0;
            if (!nPl) { const ids = App.Storage.get('ogc_planet_ids', {}) || {}; nPl = Object.keys(ids).filter(k => !/m$/.test(k)).length; }
            const mob = ((App.Storage.get(this.CFG_KEY, {}) || {}).mobile) || '';
            return { astro: astro, nPl: nPl, maxPl: cols.max || 0, mobile: mob };
        } catch (e) { return null; }
    },
    // Średnie z historii ekspedycji (ten sam magazyn i to samo okno co moduł 🛰️ Ekspedycje). Statki liczone po stawce złomu z Celów (domyślnie 81%).
    expeInput: function(cfg) {
        try {
            if (cfg && cfg.expeOff) return null;
            const P = App.Features.Passive; if (!P || typeof P.expeStats !== 'function') return null;
            const w = String(App.Storage.getRaw('ogc_expe_income_win', '7')), win = /^\d+$/.test(w) ? parseInt(w, 10) : 0;
            const s = P.expeStats(win || null); if (!s || !s.n) return null;
            const dc = win ? Math.max(s.dayCount || 0, win) : (s.dayCount || 1);
            const rate = P.expeShipRate();
            const astro = parseInt((App.Storage.get('ogc_research_levels', {}) || {}).astro, 10) || 0;
            return { res: { m: s.m / dc, c: s.c / dc, d: s.d / dc }, ships: { m: s.fM * rate / dc, c: s.fC * rate / dc, d: (s.fD || 0) * rate / dc },
                     n: s.n / dc, astro: astro, slots: parseInt(cfg && cfg.slots, 10) || 0, win: win, days: dc, rate: rate };
        } catch (e) { App.Logger.error('Amort.expeInput', e); return null; }
    },
    opts: function() {
        const self = this, val = this.val(), t = ((App.Storage.get(this.CFG_KEY, {}) || {}).target) || 'all';
        const gainVal = t === 'all' ? val : { m: t === 'm' ? val.m : 0, c: t === 'c' ? val.c : 0, d: t === 'd' ? val.d : 0, base: val.base };      // [v54.870] zwrot w wybranym surowcu
        return { val: val, gainVal: gainVal, target: t, A: this, costFn: (c, st) => self.costB(c, st, val) };
    },

    // ── nazwy i formatowanie ────────────────────────────────────────────────────────────────
    name: function(c) {
        if (c.type === 'mine') return (App.Config.costs[this.MINES[c.id].key] || {}).name || c.id;
        if (c.type === 'plasma') return App.Utils.gameName('122') || (App.Config.costs.plasma_tech || {}).name || 'Technologia Plazmowa';
        if (c.type === 'crawl') return 'Pełzacze (do limitu)';
        if (c.type === 'anom') return App.Utils.gameName(c.id) || (this.ANOM[c.id] || {}).n || ('#' + c.id);
        if (c.type === 'astro') return c.free ? 'Nowa kolonia (wolne miejsce)' : 'Astrofizyka + nowa planeta';
        return (App.Config.lfNames && App.Config.lfNames[c.id]) || ((App.Config.costs[c.id] || {}).name || '').replace(/\s*\([LRMK]\)$/, '') || ('#' + c.id);
    },
    kind: function(t) { return { mine: ['Kopalnia', '#ff9f5a'], lfb: ['Budynek FŻ', '#3fd8ea'], tech: ['Badanie FŻ', '#f2c14e'], amp: ['Wzmacniacz', '#9fc4e8'], plasma: ['Badanie', '#a97bff'], etech: ['Badanie ekspe.', '#5b9dff'], astro: ['Nowa planeta', '#5b9dff'], crawl: ['Pełzacze', '#63e0a1'], anom: ['Anomalie', '#e879f9'] }[t] || [t, '#8298af']; },
    fmt: function(v) {
        if (!isFinite(v)) return '∞'; const a = Math.abs(v);
        if (a >= 1e9) return (v / 1e9).toFixed(2).replace('.', ',') + ' mld';
        if (a >= 1e6) return (v / 1e6).toFixed(2).replace('.', ',') + ' mln';
        if (a >= 1e4) return (v / 1e3).toFixed(1).replace('.', ',') + ' tys.';
        return Math.round(v).toLocaleString('pl-PL');
    },
    fmtDays: function(d) {
        if (!isFinite(d)) return '—';
        if (d < 1) return Math.max(1, Math.round(d * 24)) + ' h';
        return (d < 10 ? d.toFixed(1).replace('.', ',') : Math.round(d).toLocaleString('pl-PL')) + ' d';
    },
    dayColor: function(d) { return d <= 7 ? '#63e0a1' : d <= 30 ? '#3fd8ea' : d <= 90 ? '#f2c14e' : '#ff9f5a'; },
    explain: function(c) {
        switch (c.type) {
            case 'crawl': return 'Dobudowa pełzaczy na ' + c.p + ' do limitu (8 × suma poziomów kopalń). Klasa Zbieracz: większy bonus każdego pełzacza. Każdy poziom kopalni podnosi limit o 8. Pełzacze zużywają energię (nie liczymy).';
            case 'mine': return 'Podnosi bazę kopalni na ' + c.p + '. Od tej bazy liczą się WSZYSTKIE procentowe bonusy tej planety (budynki FŻ, plazma, badania FŻ, oficerowie, pełzacze), więc po tym kroku rośnie też zwrot plazmy, badań FŻ i budynków FŻ na tej planecie. Wymaga energii.';
            case 'lfb': return 'Bonus procentowy tylko dla planety ' + c.p + ' (liczony od bazy jej kopalń). Po tym kroku kopalnie tej planety zwracają się szybciej.';
            case 'tech': if (String(c.id) === '12218') return 'Kolektorowe Wzmocnienie Rock\'talów: +0,2% / poziom (× bonus poziomu FŻ i wzmacniacze planety) do bonusów klasy Zbieracz — +25% produkcji kopalń i +50% bonusu pełzaczy na WSZYSTKICH planetach. Liczone tylko dla klasy Zbieracz.';   // [v54.997]
                return (c.from === 0 ? 'Badanie odblokowane na tej planecie, jeszcze na poziomie 0 — bonus za poziom wzięty z tego samego badania na innej Twojej planecie (≈ = wartość domyślna, nigdzie go jeszcze nie masz). ' : '') + 'Bonus badania FŻ działa na produkcję WSZYSTKICH planet (od bazy ich kopalń). Po tym kroku szybciej zwracają się kopalnie na każdej planecie.';
            case 'amp': return 'Wzmacnia bonusy badań FŻ osadzonych na ' + c.p + ' — a te działają na wszystkie planety. Opłaca się tym bardziej, im wyższe badania produkcyjne są na tej planecie.';
            case 'plasma': return 'Badanie kontowe: +1% metalu, +0,66% kryształu, +0,33% deuteru z bazy kopalń wszystkich planet. Każdy poziom kopalni gdziekolwiek podnosi jego wartość.';
            case 'etech': if (String(c.id) === '14218') return 'Wzmocnienie Odkrywcy Kaeleshów: +0,2% / poziom (× bonus poziomu FŻ i wzmacniacze planety) do bonusów klasy Odkrywca — liczone jak +0,2% znalezisk surowców i statków z ekspedycji (jak w OGameNexus). Tylko dla klasy Odkrywca.';   // [v55.000]
                return 'Badanie FŻ zwiększające zysk z ekspedycji (surowce albo statki). Liczone od Twojej średniej z historii ekspedycji, bez bonusów FŻ. Działa na całe konto, niezależnie od kopalń.';
            case 'astro': return (c.res ? 'Lotnik: pierwsze wolne miejsce zajmie planeta mobilna (bez rozbudowy), więc liczymy dla następnej. ' : '') + (c.free ? 'Masz wolne miejsce na kolonię. ' : 'Astrofizyka do poziomu ' + c.to + ' daje ' + (c.res ? 'miejsce na planetę mobilną i nową planetę. ' : 'nową planetę. ')) + 'Zysk = produkcja nowej planety rozbudowanej jak Twoja typowa planeta (' + (c.tmpl || '') + '): kopalnie, budynki FŻ i badania FŻ na tym samym poziomie — badania FŻ działają na całe konto' + ' (+ slot ekspedycji, jeśli ten poziom go daje). Koszt = badanie + cała rozbudowa planety (bez elektrowni, budynków mieszkalnych FŻ i kolonizatora). Kolejny poziom Astrofizyki pojawi się dopiero po tym kroku.';
        }
        return '';
    },

    // ── UI ─────────────────────────────────────────────────────────────────────────────────
    _esc: function(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); },
    injectCss: function() {   // [55.114] + animacja pojawiania się nowych wierszy (am-new)
        if (document.getElementById('ogc-amort-css')) return;
        const st = document.createElement('style'); st.id = 'ogc-amort-css';
        st.textContent = `
/* ── [v54.855] Redesign paska: zakładki z etykietą (styl okna UI Cache Helper) ── */
#customOgamePanelFull .ogc-toolbar { display:grid !important; grid-auto-flow:column; grid-auto-columns:minmax(0, 1fr); container-type:inline-size; gap:0 !important; padding:0 !important; background:var(--bg1, #0b1524) !important; border-bottom:1px solid var(--sep2, rgba(70,210,235,0.34)) !important; }
#customOgamePanelFull .ogc-toolbar > button { display:flex !important; flex-direction:column; align-items:center; justify-content:center; gap:1px; min-width:0; padding:6px 2px 4px !important; margin:0 !important; font-size:13px !important; line-height:1.1 !important; border:none !important; border-bottom:2px solid transparent !important; border-radius:0 !important; background:transparent !important; opacity:0.55 !important; transition:opacity .12s, background .12s, border-color .12s; }
#customOgamePanelFull .ogc-toolbar > button:hover { opacity:0.95 !important; background:rgba(255,255,255,0.03) !important; }
#customOgamePanelFull .ogc-toolbar > button.is-on { opacity:1 !important; background:linear-gradient(180deg, transparent, color-mix(in srgb, var(--tab-c, #3fd8ea) 14%, transparent)) !important; border-bottom-color:var(--tab-c, #3fd8ea) !important; }
#customOgamePanelFull .ogc-toolbar > button[style*="display: none"], #customOgamePanelFull .ogc-toolbar > button[style*="display:none"] { display:none !important; }
#customOgamePanelFull .ogc-toolbar .ogc-tab-lbl { display:block; font-size:7.5px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; color:var(--t1, #8298af); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%; font-family:'Inter','Segoe UI',system-ui,sans-serif; }
#customOgamePanelFull .ogc-toolbar > button.is-on .ogc-tab-lbl { color:var(--t0, #dce9f6); }
/* wąski panel (widok MINI): jeden rząd, same ikony */
@container (max-width: 560px) { #customOgamePanelFull .ogc-toolbar .ogc-tab-lbl { display:none; } #customOgamePanelFull .ogc-toolbar > button { padding:7px 0 6px !important; font-size:12px !important; } }
/* ── okno Amortyzacji ── */
:is(#ogc-amort,#ogc-rem,#ogc-map) { --bg0:#060c16; --bg1:#0b1524; --bg2:#0f1c2e; --bg3:#13233a; --bg4:#1e3350; --sep:rgba(96,170,224,0.14); --sep2:rgba(70,210,235,0.34); --t0:#dce9f6; --t1:#8298af; --t2:#5d7188; --acc:#3fd8ea; --ok:#63e0a1; --warn:#ff9f5a; --lf:#a97bff; --gold:#f2c14e;
  position:fixed; z-index:1000001; width:min(760px, calc(100vw - 16px)); max-height:86vh; display:none; flex-direction:column; overflow:hidden;
  background:var(--bg0); border:1px solid rgba(70,210,235,0.30); border-radius:10px; box-shadow:inset 0 1px 0 rgba(130,225,245,0.08), 0 16px 48px rgba(0,0,0,.9), 0 4px 12px rgba(0,0,0,.6);
  font:11px/1.45 'Inter','Segoe UI',system-ui,sans-serif; color:var(--t1); }
:is(#ogc-amort,#ogc-rem,#ogc-map)::before { content:''; position:absolute; left:0; right:0; top:0; height:2px; background:linear-gradient(90deg, transparent, var(--acc) 28%, var(--lf) 62%, transparent); opacity:.85; pointer-events:none; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-head { display:flex; align-items:center; gap:8px; height:40px; padding:0 10px 0 12px; background:var(--bg2); border-bottom:1px solid rgba(70,210,235,0.30); color:var(--t0); font-weight:700; font-size:12px; cursor:move; user-select:none; flex-shrink:0; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-head small { color:var(--t2); font-weight:500; font-size:10px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-x { margin-left:auto; cursor:pointer; border:1px solid var(--sep2); background:rgba(255,255,255,.04); color:var(--t1); border-radius:5px; padding:2px 8px; font-size:12px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-x:hover { color:#fff; border-color:var(--acc); }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-tabs { display:grid; grid-auto-flow:column; grid-auto-columns:1fr; background:var(--bg1); border-bottom:1px solid var(--sep2); flex-shrink:0; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-tab { padding:9px 4px; text-align:center; cursor:pointer; color:var(--t2); font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.03em; border-bottom:2px solid transparent; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-tab:hover { color:var(--t1); background:rgba(255,255,255,.02); }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-tab.active { color:var(--t0); background:rgba(63,216,234,.08); border-bottom-color:var(--acc); }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-body { padding:10px; overflow:auto; min-height:120px; flex:1 1 auto; }
/* [v54.875] rozciąganie okna (uchwyt w prawym dolnym rogu — mysz i dotyk) i przypinanie */
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rsz { position:absolute; right:0; bottom:0; width:18px; height:18px; cursor:nwse-resize; touch-action:none; z-index:2;
  background:linear-gradient(135deg, transparent 50%, rgba(70,210,235,.55) 50%, rgba(70,210,235,.55) 60%, transparent 60%, transparent 70%, rgba(70,210,235,.55) 70%, rgba(70,210,235,.55) 80%, transparent 80%); }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-x.am-pin.on { color:#63e0a1; border-color:rgba(99,224,161,.55); background:rgba(99,224,161,.12); }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-sec { background:var(--bg1); border:1px solid var(--sep2); border-radius:7px; padding:10px; margin-bottom:10px; position:relative; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-sec-t { display:flex; align-items:center; gap:8px; margin:-10px -10px 8px; padding:8px 10px 7px 14px; border-bottom:1px solid var(--sep); color:var(--t0); font-weight:700; font-size:10px; text-transform:uppercase; letter-spacing:.07em; background:linear-gradient(90deg, rgba(255,255,255,.03), transparent 55%); border-radius:7px 7px 0 0; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-sec-t::before { content:''; position:absolute; left:0; top:7px; height:20px; width:3px; border-radius:0 3px 3px 0; background:var(--acc); box-shadow:0 0 6px rgba(63,216,234,.55); }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-next { border-left:3px solid var(--ok); background:rgba(99,224,161,.05); padding:8px 10px; border-radius:4px; color:var(--t0); font-size:11px; line-height:1.55; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-next b { color:var(--ok); }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-chips { display:flex; flex-wrap:wrap; gap:4px; margin-bottom:8px; align-items:center; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-chip { cursor:pointer; padding:2px 8px; border-radius:10px; font-size:9px; font-weight:700; border:1px solid var(--sep2); color:var(--t2); background:transparent; user-select:none; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-chip.on { color:var(--t0); background:rgba(63,216,234,.14); border-color:var(--acc); }
:is(#ogc-amort,#ogc-rem,#ogc-map) select, :is(#ogc-amort,#ogc-rem,#ogc-map) input[type=number], :is(#ogc-amort,#ogc-rem,#ogc-map) input[type=text] { background:var(--bg1); border:1px solid var(--sep2); color:var(--t0); padding:3px 5px; border-radius:4px; font:10px 'JetBrains Mono','Consolas',monospace; outline:none; }
:is(#ogc-amort,#ogc-rem,#ogc-map) table { width:100%; border-collapse:collapse; font-size:10px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) th { text-align:left; color:var(--t2); font-weight:700; font-size:9px; text-transform:uppercase; letter-spacing:.04em; padding:4px 5px; border-bottom:1px solid var(--sep2); position:sticky; top:0; background:var(--bg1); }
:is(#ogc-amort,#ogc-rem,#ogc-map) td { padding:4px 5px; border-bottom:1px dashed var(--sep); color:var(--t1); white-space:nowrap; }
:is(#ogc-amort,#ogc-rem,#ogc-map) td.num, :is(#ogc-amort,#ogc-rem,#ogc-map) th.num { text-align:right; font-family:'JetBrains Mono','Consolas',monospace; }
:is(#ogc-amort,#ogc-rem,#ogc-map) tr.am-row { cursor:pointer; } :is(#ogc-amort) tr.am-new { animation:amIn .4s ease-out; } @keyframes amIn { from { opacity:0; transform:translateY(-5px); } to { opacity:1; transform:none; } } @media (prefers-reduced-motion:reduce) { :is(#ogc-amort) tr.am-new { animation:none; } }
:is(#ogc-amort,#ogc-rem,#ogc-map) tr.am-row:hover td { background:rgba(63,216,234,.05); color:var(--t0); }
:is(#ogc-amort,#ogc-rem,#ogc-map) tr.am-row.sel td { background:rgba(169,123,255,.10); }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-kind { display:inline-block; padding:0 6px; border-radius:8px; font-size:8.5px; font-weight:700; border:1px solid currentColor; opacity:.9; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-hint { font-size:9.5px; color:var(--t2); line-height:1.5; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-warn { font-size:10px; color:var(--warn); border:1px solid rgba(255,159,90,.35); background:rgba(255,159,90,.06); padding:6px 8px; border-radius:4px; margin-bottom:8px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) a { color:var(--acc); text-decoration:none; }
:is(#ogc-amort,#ogc-rem,#ogc-map) a:hover { text-decoration:underline; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-up { color:var(--ok); } :is(#ogc-amort,#ogc-rem,#ogc-map) .am-down { color:var(--warn); }
:is(#ogc-amort,#ogc-rem,#ogc-map) #am-plan { position:absolute; inset:0; z-index:5; background:rgba(3,8,15,.72); display:flex; align-items:flex-start; justify-content:center; padding:44px 10px 10px; overflow:auto; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-plan-in { background:var(--bg0); border:1px solid var(--sep2); border-radius:9px; width:min(680px, 100%); box-shadow:0 12px 40px rgba(0,0,0,.8); overflow:hidden; }
:is(#ogc-amort,#ogc-rem,#ogc-map) a.am-plink { color:var(--acc); font-weight:700; text-decoration:none; border-bottom:1px dotted var(--acc); padding:0 2px; border-radius:3px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) a.am-plink:hover { color:#fff; background:rgba(63,216,234,.15); text-decoration:none; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-goalbtn { cursor:pointer; margin-left:6px; padding:1px 6px; border-radius:9px; border:1px solid var(--warn); color:var(--warn); background:rgba(255,159,90,.08); font-size:9px; font-weight:700; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-goalbtn.on { border-color:var(--ok); color:var(--ok); background:rgba(99,224,161,.08); cursor:pointer; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-planbtn { cursor:pointer; margin-left:6px; padding:1px 7px; border-radius:9px; border:1px solid var(--acc); color:var(--acc); background:rgba(63,216,234,.08); font-size:9px; font-weight:700; }
/* [v54.993] wygląd jak na makiecie: zakładki od lewej, wiersze jak karty (bez przerywanych linii), typ kolorowym tekstem, boczny panel w Rankingu */
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-head > span:first-child { color:var(--ok); font-size:13px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-tabs { display:flex; padding:0 6px; gap:2px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-tab { flex:0 0 auto; padding:10px 14px; font-size:10.5px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-sec { background:#081020; border-color:#13233a; }
:is(#ogc-amort,#ogc-rem,#ogc-map) table { border-collapse:separate; border-spacing:0 3px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) th { background:#081020; border-bottom:1px solid var(--sep); padding:5px 7px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) td { border-bottom:0; background:var(--bg1); padding:6px 7px; color:#cbdcf0; }
:is(#ogc-amort,#ogc-rem,#ogc-map) tr > td:first-child { border-radius:6px 0 0 6px; } :is(#ogc-amort,#ogc-rem,#ogc-map) tr > td:last-child { border-radius:0 6px 6px 0; }
:is(#ogc-amort,#ogc-rem,#ogc-map) tr.am-row:hover td { background:#10203a; color:#fff; }
:is(#ogc-amort,#ogc-rem,#ogc-map) tr.am-row.sel td { background:#13233a; box-shadow:inset 0 1px 0 #2f5684, inset 0 -1px 0 #2f5684; }
:is(#ogc-amort,#ogc-rem,#ogc-map) tr.am-row.sel td:first-child { box-shadow:inset 1px 1px 0 #2f5684, inset 0 -1px 0 #2f5684; } :is(#ogc-amort,#ogc-rem,#ogc-map) tr.am-row.sel td:last-child { box-shadow:inset -1px 1px 0 #2f5684, inset 0 -1px 0 #2f5684; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-kind { border:0; padding:0; border-radius:0; font-size:10px; opacity:1; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-chip { padding:3px 10px; font-size:10px; border-radius:12px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-chip.on { background:#13233a; border-color:#2f5684; color:#fff; }
:is(#ogc-amort,#ogc-rem,#ogc-map) td.am-actc { white-space:nowrap; padding-left:2px; padding-right:2px; } :is(#ogc-amort,#ogc-rem,#ogc-map) td.am-actc > span { margin-left:0; margin-right:3px; }   /* [v54.993] 🎯 cel / 🪐 plan między numerem a typem */
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk { display:flex; gap:10px; align-items:flex-start; flex-wrap:wrap; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-t { flex:999 1 460px; min-width:0; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-side { flex:1 1 230px; max-width:100%; background:#081020; border:1px solid #13233a; border-radius:8px; padding:10px 11px; color:#cbdcf0; font-size:11px; line-height:1.55; position:sticky; top:0; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-side .t { font-size:9px; color:var(--t2); text-transform:uppercase; letter-spacing:.05em; font-weight:700; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-side .n { display:block; margin-top:5px; color:#fff; font-weight:700; font-size:12px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-side .v { font-family:'JetBrains Mono','Consolas',monospace; font-weight:700; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-side .act { display:flex; flex-direction:column; gap:6px; margin-top:10px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-side .act > * { display:block; text-align:center; padding:8px 10px; border-radius:7px; border:1px solid #2a4a72; color:#9fc4e8; background:transparent; text-decoration:none; font-weight:700; cursor:pointer; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-side .act > .am-goalbtn { margin:0; border-color:rgba(255,159,90,.45); color:var(--warn); background:transparent; font-size:11px; }
:is(#ogc-amort,#ogc-rem,#ogc-map) .am-rk-side .act > .am-goalbtn.on { color:var(--ok); border-color:rgba(99,224,161,.45); }
`;
        document.head.appendChild(st);
    },
    // Etykiety pod ikonami paska + przycisk Amortyzacji.
    decorateToolbar: function() {
        const tb = document.querySelector('#customOgamePanelFull .ogc-toolbar'); if (!tb) return;
        const LBL = { 'ogc-checklist-btn': 'Start', 'ogc-fleet-toolbar-btn': 'Floty', 'ogc-news-toolbar-btn': 'Wydarz.', 'ogc-stats-btn-tb': 'Stan', 'ogc-goal-btn-tb': 'Cele',
                      'ogc-strat-open-btn': 'FŻ', 'ogc-trade-btn-tb': 'Handel', 'ogc-colo-btn-tb': 'Kolonie', 'ogc-moon-btn-tb': 'Księżyc', 'ogc-expe-btn-tb': 'Ekspe.',
                      'ogc-amort-btn-tb': 'Zwrot', 'ogc-rem-btn-tb': 'Przypom.', 'ogc-map-btn-tb': 'Mapa', 'ogc-settings-btn': 'Opcje' };
        if (!document.getElementById('ogc-amort-btn-tb')) {
            const b = document.createElement('button'); b.id = 'ogc-amort-btn-tb'; b.type = 'button'; b.title = 'Amortyzacja — zwrot kopalń, budynków i badań FŻ, plazmy';
            b.textContent = '📈'; b.style.cssText = 'cursor:pointer; position:relative; color:#63e0a1;';
            b.addEventListener('click', (e) => { e.stopPropagation(); this.toggle(); });
            const set = document.getElementById('ogc-settings-btn'); tb.insertBefore(b, set || null);
        }
        Object.keys(LBL).forEach(id => {
            const b = document.getElementById(id); if (!b || b.querySelector('.ogc-tab-lbl')) return;
            const s = document.createElement('span'); s.className = 'ogc-tab-lbl'; s.textContent = LBL[id]; b.appendChild(s);
        });
    },
    build: function() {
        if (this.el) return this.el;
        const el = document.createElement('div'); el.id = 'ogc-amort';
        el.innerHTML = '<div class="am-head"><span>📈 Zwrot</span><small id="am-sub"></small><button type="button" class="am-x am-rf" title="Odśwież poziomy wszystkich planet z Imperium (jak ⟳ w panelu)" style="margin-left:auto">⟳</button><button type="button" class="am-x" title="Zamknij (Esc)" style="margin-left:6px">✕</button></div>'
            + '<div class="am-tabs">' + [['rank', 'Ranking'], ['steps', 'Kolejne kroki'], ['plan', 'Plan'], ['deps', 'Zależności'], ['cls', 'Klasa'], ['data', 'Dane']].map(t => '<div class="am-tab" data-t="' + t[0] + '">' + t[1] + '</div>').join('') + '</div>'
            + '<div class="am-body" id="am-body"></div>';
        document.body.appendChild(el); this.el = el;
        el.querySelector('.am-x:not(.am-rf):not(.am-pin)').addEventListener('click', () => this.close());
        this._winSetup(el, 'amort');   // [v54.875] przypinanie + rozciąganie
        el.querySelector('.am-rf').addEventListener('click', (e) => { e.stopPropagation(); this.autoRefresh(true); });
        el.querySelector('.am-tabs').addEventListener('click', (e) => { const t = e.target.closest('.am-tab'); if (t) { this.tab = t.getAttribute('data-t'); App.Storage.setRaw('ogc_amort_tab', this.tab); this.render(); } });
        el.querySelector('#am-body').addEventListener('click', (e) => this.onClick(e));
        el.querySelector('#am-body').addEventListener('change', (e) => this.onChange(e));
        el.querySelector('#am-body').addEventListener('toggle', (e) => { const d = e.target; if (!d || !d.classList || !d.classList.contains('am-tx')) return; const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; if (!!cfg.txOpen !== d.open) { cfg.txOpen = d.open; App.Storage.set(this.CFG_KEY, cfg); } }, true);   // [55.024] zapamiętaj zwinięcie podsumowania wymiany
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen()) this.close(); }, true);
        if (!(App.Features.TabView && App.Features.TabView.isTabView())) { try { App.UI.makeDraggable(el, el.querySelector('.am-head'), { ignore: '.am-x', onEnd: () => this._winSave(el, 'amort') }); } catch (_) {} }   // [v54.881] położenie zawsze zapamiętane
        return el;
    },
    // Okno zmienia wysokość przy zmianie zakładki — pilnujemy, żeby dół nie uciekał poza ekran.
    _clamp: function() {
        const el = this.el; if (!el || el.style.display !== 'flex') return;
        try { const body = el.querySelector('#am-body'), over = body ? Math.max(0, ...Array.prototype.map.call(body.querySelectorAll('div[style*="overflow:auto"], .am-body'), d => d.scrollWidth - d.clientWidth)) : 0;
            if (over > 2) { const w = Math.min(window.innerWidth - 12, el.offsetWidth + over + 6); el.style.boxSizing = 'border-box'; el.style.width = Math.round(w) + 'px'; } } catch (_) { /* bez dopasowania */ }
        const r = el.getBoundingClientRect();
        if (r.bottom > window.innerHeight - 6) el.style.top = Math.max(6, Math.round(window.innerHeight - r.height - 6)) + 'px';
        if (r.right > window.innerWidth - 6) el.style.left = Math.max(6, Math.round(window.innerWidth - r.width - 6)) + 'px';
    },
    isOpen: function() { return !!(this.el && this.el.style.display === 'flex'); },
    // ── [v54.875] Okno: 📌 przypnij (pozycja i rozmiar zostają, okno wraca po odświeżeniu strony) + rozciąganie uchwytem w rogu (mysz i dotyk).
    //   Rozmiar pamiętany zawsze, pozycja tylko przy przypiętym oknie. k = 'amort' | 'anom' (klucze ogc_<k>_pinned / _pos / _size).
    _winSetup: function(el, k) {
        if (App.Features.TabView && App.Features.TabView.isTabView()) return;
        const self = this;
        const h = document.createElement('div'); h.className = 'am-rsz'; h.title = 'Przeciągnij, żeby zmienić rozmiar okna'; el.appendChild(h);
        let st = null;
        h.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const r = el.getBoundingClientRect(); el.style.transform = 'none'; el.style.left = r.left + 'px'; el.style.top = r.top + 'px';
            st = { x: e.clientX, y: e.clientY, w: r.width, h: r.height }; try { h.setPointerCapture(e.pointerId); } catch (_) { /* starsze przeglądarki */ } });
        h.addEventListener('pointermove', e => { if (!st) return;
            const w = Math.max(420, Math.min(window.innerWidth - el.offsetLeft - 4, st.w + e.clientX - st.x)), hh = Math.max(260, Math.min(window.innerHeight - el.offsetTop - 4, st.h + e.clientY - st.y));
            el.style.boxSizing = 'border-box'; el.style.width = Math.round(w) + 'px'; el.style.height = Math.round(hh) + 'px'; el.style.maxHeight = 'none'; });
        const end = () => { if (!st) return; st = null; App.Storage.set('ogc_' + k + '_size', { w: el.offsetWidth, h: el.offsetHeight }); self._winSave(el, k); };
        h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    },
    _winSave: function(el, k) { App.Storage.set('ogc_' + k + '_pos', { l: el.style.left, t: el.style.top }); },
    // Rozmiar i położenie z pamięci. true = położenie ustawione z pamięci. ogc_<k>_open = okno było otwarte (wraca po odświeżeniu).
    _winOpen: function(k, on) { if (!(App.Features.TabView && App.Features.TabView.isTabView())) App.Storage.setRaw('ogc_' + k + '_open', !!on); },
    _winRestore: function(el, k) {
        if (App.Features.TabView && App.Features.TabView.isTabView()) return false;
        const sz = App.Storage.get('ogc_' + k + '_size', null);
        if (sz && sz.w > 0 && sz.h > 0) { el.style.boxSizing = 'border-box'; el.style.width = Math.min(sz.w, window.innerWidth - 8) + 'px'; el.style.height = Math.min(sz.h, window.innerHeight - 8) + 'px'; el.style.maxHeight = 'none'; }
        { const ps = App.Storage.get('ogc_' + k + '_pos', null); if (ps && ps.l && ps.t) { el.style.transform = 'none'; el.style.left = Math.max(0, Math.min(parseInt(ps.l, 10) || 0, window.innerWidth - 80)) + 'px'; el.style.top = Math.max(0, Math.min(parseInt(ps.t, 10) || 0, window.innerHeight - 40)) + 'px'; return true; } }
        return false;
    },
    //   najwyżej co 10 min (force = przycisk ⟳ w oknie). Wyłączane w zakładce Dane. Po pobraniu model przelicza się sam.
    AUTO_MIN: 10,
    autoRefresh: function(force) {
        try {
            const cfg = App.Storage.get(this.CFG_KEY, {}) || {}, P = App.Features.Passive;
            if (!P || typeof P.fetchEmpireResources !== 'function' || this._refreshing) return;
            if (!force && cfg.autoRefresh === false) return;
            const last = App.Storage.get('ogc_last_empire_fetch', 0) || 0;
            if (!force && Date.now() - last < this.AUTO_MIN * 60000) return;
            this._refreshing = true; this._subNote();
            Promise.resolve(P.fetchEmpireResources(!!force)).catch(() => false).then(ok => {
                this._refreshing = false; this._refreshOk = ok !== false;
                if (this.isOpen()) this.render();
            });
        } catch (e) { this._refreshing = false; App.Logger.error('Amort.autoRefresh', e); }
    },
    _subNote: function() {
        const el = this.el && this.el.querySelector('#am-sub'); if (!el) return;
        const last = App.Storage.get('ogc_last_empire_fetch', 0) || 0, min = last ? Math.round((Date.now() - last) / 60000) : null;
        const base = el.getAttribute('data-base') || '';
        el.textContent = base + (this._refreshing ? ' · ⟳ pobieram poziomy z Imperium…' : (min != null ? ' · poziomy z Imperium: ' + (min < 1 ? 'przed chwilą' : min + ' min temu') : ''));
        const b = this.el.querySelector('.am-rf'); if (b) b.style.opacity = this._refreshing ? '.4' : '';
    },
    open: function() {
        if (App.Features.TabView && App.Features.TabView.redirect('amort')) return;   // [v54.857] tryb „nowa zakładka”
        this.injectCss(); this.build();
        this.tab = this.tab || App.Storage.getRaw('ogc_amort_tab', 'rank');
        const tw = document.getElementById('ogc-tabview-wait'); if (tw) tw.remove();
        setTimeout(() => this.autoRefresh(false), 0);   // [v54.858] poziomy z Imperium przy otwarciu
        if (App.Features.TabView && App.Features.TabView.isTabView()) { this.el.style.display = 'flex'; this.render(); return; }
        this.el.style.display = 'flex';
        this.render();   // najpierw treść, potem pozycja — inaczej okno liczone „puste” wychodziło dołem poza ekran
        this._winOpen('amort', true);
        if (this._winRestore(this.el, 'amort')) { this._clamp(); try { App.UI.syncToolbar(); } catch (_) {} return; }   // [v54.881] zapamiętane położenie i rozmiar
        const w = this.el.offsetWidth || 760, h = this.el.offsetHeight || 500;
        // Obok panelu MultiTool, jeśli jest miejsce (nie zasłania paska zakładek); inaczej na środku.
        const pn = document.getElementById('customOgamePanelFull'), pr = pn && pn.style.display !== 'none' ? pn.getBoundingClientRect() : null;
        if (pr && pr.width && pr.right + 12 + w <= window.innerWidth - 6) { this.el.style.left = Math.round(pr.right + 12) + 'px'; this.el.style.top = Math.max(6, Math.round(pr.top)) + 'px'; }
        else if (pr && pr.width && pr.left - 12 - w >= 6) { this.el.style.left = Math.round(pr.left - 12 - w) + 'px'; this.el.style.top = Math.max(6, Math.round(pr.top)) + 'px'; }
        else if (pr && pr.width && pr.left + pr.width / 2 < window.innerWidth / 2) { this.el.style.left = Math.max(6, Math.round(window.innerWidth - w - 6)) + 'px'; this.el.style.top = Math.max(6, Math.round(pr.top)) + 'px'; }   // panel po lewej → okno do prawej krawędzi
        else { this.el.style.left = Math.max(6, Math.round((window.innerWidth - w) / 2)) + 'px'; this.el.style.top = Math.max(6, Math.round((window.innerHeight - h) / 3)) + 'px'; }
        this._clamp();
        try { App.UI.syncToolbar(); } catch (_) {}
    },
    close: function() { if (App.Features.TabView && App.Features.TabView.isTabView()) { App.Features.TabView.closeTab(); return; } this._winOpen('amort', false); if (this.el) this.el.style.display = 'none'; try { App.UI.syncToolbar(); } catch (_) {} },
    toggle: function() { this.isOpen() ? this.close() : this.open(); },
    _filters: function() {
        const f = App.Storage.get('ogc_amort_filters', null) || { types: {}, planet: '' }; f.types = f.types || {};
        ['mine', 'lfb', 'tech', 'amp', 'plasma', 'etech', 'astro', 'crawl', 'anom'].forEach(t => { if (f.types[t] == null) f.types[t] = 1; });   // nowe typy domyślnie włączone
        return f;
    },
    _planetLink: function(coords, comp) {
        const ids = App.Storage.get('ogc_planet_ids', {}) || {}, cp = ids[coords];
        return 'index.php?page=ingame&component=' + comp + (cp ? '&cp=' + cp : '');
    },
    onClick: function(e) {
        const tc = e.target.closest && e.target.closest('[data-txcopy]');   // [55.024] kopiuj ilości wymiany
        if (tc) { e.preventDefault(); const v = tc.getAttribute('data-txcopy') || ''; try { navigator.clipboard.writeText(v); tc.textContent = '✔ skopiowane'; } catch (_) { /* brak schowka */ } return; }
        const pl = e.target.closest('a.am-plink');
        if (pl) { e.stopPropagation(); App.Storage.set('ogc_amort_focus', { id: pl.getAttribute('data-fid'), p: pl.getAttribute('data-fp') || '', ts: Date.now() }); return; }      // [v54.866] nawigacja jak zwykły link
        if (e.target.closest('[data-deep]')) { e.stopPropagation(); this._deepSearch(); return; }
        { const dd = e.target.closest('[data-plan-day]'); if (dd) { e.stopPropagation(); this._planDay = +dd.getAttribute('data-plan-day') || 0; this._planAll = false; this.render(); return; } }   // [v54.874] dzień planu
        if (e.target.closest('[data-plan-all]')) { e.preventDefault(); e.stopPropagation(); this._planAll = !this._planAll; this.render(); return; }   // [v54.872]
        const gOff = e.target.closest('[data-goal-off]'); if (gOff) { e.stopPropagation(); const x = (this._goalItems || [])[+gOff.getAttribute('data-goal-off')]; if (x) this.removeGoal(x); return; }
        const gb = e.target.closest('[data-goal]');
        if (gb) { e.stopPropagation(); const x = (this._goalItems || [])[+gb.getAttribute('data-goal')]; if (x) this.addGoal(x); return; }
        const pb = e.target.closest('[data-plan]');
        if (pb) { e.stopPropagation(); const p = (this._plans || [])[+pb.getAttribute('data-plan')]; if (p) this.showPlan(p.c, p.st); return; }
        const sn = e.target.closest('.am-chip[data-stepsn]');
        if (sn) { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.stepsN = +sn.getAttribute('data-stepsn'); App.Storage.set(this.CFG_KEY, cfg); this.render(); return; }
        const chip = e.target.closest('.am-chip[data-type]');
        if (chip) { const f = this._filters(); const t = chip.getAttribute('data-type'); f.types[t] = f.types[t] ? 0 : 1; App.Storage.set('ogc_amort_filters', f); this.render(); return; }
        const row = e.target.closest('tr.am-row[data-key]');
        const srow = e.target.closest('tr.am-row[data-si]'); if (srow && this.tab === 'steps') { this.stepSel = +srow.getAttribute('data-si') || 0; this.render(); return; }   // [v54.993] panel boczny kroków
        if (row && this.tab === 'rank') { this.selKey = row.getAttribute('data-key'); this.render(); return; }   // [v54.993] panel boczny
        if (row) { this.selKey = row.getAttribute('data-key'); this.tab = 'deps'; App.Storage.setRaw('ogc_amort_tab', 'deps'); this.render(); return; }
        const del = e.target.closest('[data-del]');
        if (del) { e.preventDefault(); const all = App.Storage.get(this.RS_KEY, {}) || {}; delete all[del.getAttribute('data-del')]; App.Storage.set(this.RS_KEY, all); this.render(); return; }
        const go = e.target.closest('[data-go]');
        if (go) { e.preventDefault(); this.tab = go.getAttribute('data-go'); App.Storage.setRaw('ogc_amort_tab', this.tab); this.render(); }
    },
    onChange: function(e) {
        const t = e.target;
        if (t.id === 'am-target') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.target = /^(m|c|d)$/.test(t.value) ? t.value : 'all'; App.Storage.set(this.CFG_KEY, cfg); this._stepsCache = null; this.render(); return; }
        if (t.id === 'am-rate-pre') { if (t.value === '*') return; const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; if (t.value) cfg.rate = t.value; else delete cfg.rate; App.Storage.set(this.CFG_KEY, cfg); this._stepsCache = null; this.render(); return; }
        if (t.id === 'am-rate') {   // [v55.009] własny przelicznik
            const cfg = App.Storage.get(this.CFG_KEY, {}) || {}, v = String(t.value || '').trim();
            if (v && !this.parseRate(v)) { t.style.borderColor = '#e05a5a'; t.title = 'Wpisz trzy liczby, np. 3:2:1'; return; }
            if (v) cfg.rate = v; else delete cfg.rate; App.Storage.set(this.CFG_KEY, cfg); this._stepsCache = null; this.render(); return;
        }
        if (t.id === 'am-ranknow') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.rankNow = !!t.checked; App.Storage.set(this.CFG_KEY, cfg); this.render(); return; }
        if (t.closest && t.closest('details.am-tx')) return;
        if (t.id === 'am-afftr') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.affTrade = !!t.checked; App.Storage.set(this.CFG_KEY, cfg); this.render(); return; }
        if (t.id === 'am-affrate') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}, v = String(t.value || '').trim();
            if (v && !this.parseRate(v)) { t.style.borderColor = '#e05a5a'; t.title = 'Wpisz trzy liczby, np. 3:2:1'; return; }
            if (v) cfg.affRate = v; else delete cfg.affRate; App.Storage.set(this.CFG_KEY, cfg); this.render(); return; }
        if (t.id === 'am-nooffi') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.noOffi = !!t.checked; App.Storage.set(this.CFG_KEY, cfg); this._stepsCache = null; this.render(); return; }
        if (t.id === 'am-noitems') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.noItems = !!t.checked; App.Storage.set(this.CFG_KEY, cfg); this._stepsCache = null; this.render(); return; }
        if (t.id === 'am-est') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.est = !!t.checked; App.Storage.set(this.CFG_KEY, cfg); this._stepsCache = null; this.render(); return; }
        if (t.id === 'am-planet') { const f = this._filters(); f.planet = t.value; App.Storage.set('ogc_amort_filters', f); this.render(); return; }
        if (/^am-cls-/.test(t.id)) {   // [v54.858] zakładka Klasa
            const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.cls = cfg.cls || {};
            if (t.id === 'am-cls-lf') { const v = parseFloat(String(t.value).replace(',', '.')); cfg.cls.lfCol = isFinite(v) && String(t.value).trim() !== '' ? v : null; }
            if (t.id === 'am-cls-ov') cfg.cls.ov = parseInt(t.value, 10) || 100;
            if (t.id === 'am-cls-noexpe') cfg.cls.noExpe = !!t.checked;
            App.Storage.set(this.CFG_KEY, cfg); this.render(); return;
        }
        if (t.id === 'am-plan-days' || t.id === 'am-plan-n' || t.id === 'am-plan-q') {   // [v54.872] Plan
            const c = this.planCfg(); if (t.id === 'am-plan-q') c.queues = !!t.checked; else c[t.id === 'am-plan-days' ? 'days' : 'n'] = parseInt(t.value, 10) || c[t.id === 'am-plan-days' ? 'days' : 'n'];
            App.Storage.set(this.PLAN_KEY, c); this.render(); return;
        }
        if (t.id === 'am-mobile') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.mobile = t.value || ''; App.Storage.set(this.CFG_KEY, cfg); this._stepsCache = null; this.render(); return; }
        if (t.id === 'am-goal-auto') { App.Storage.set('ogc_goal_autoremove', !!t.checked); try { App.UI.renderStats(); } catch (_) {} return; }
        if (t.id === 'am-page-badge') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.pageBadge = !!t.checked; App.Storage.set(this.CFG_KEY, cfg); this.pageBadges(); this.render(); return; }
        if (t.id === 'am-auto-rf') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.autoRefresh = !!t.checked; App.Storage.set(this.CFG_KEY, cfg); this.render(); return; }
        if (t.id === 'am-steps-astro') { const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.stepsToAstro = !!t.checked; App.Storage.set(this.CFG_KEY, cfg); this.render(); return; }
        if (t.id === 'am-slots' || t.id === 'am-expe-off') {
            const cfg = App.Storage.get(this.CFG_KEY, {}) || {};
            if (t.id === 'am-slots') { const n = parseInt(String(t.value).replace(/[^\d]/g, ''), 10); cfg.slots = n > 0 ? n : null; }
            else cfg.expeOff = !!t.checked;
            App.Storage.set(this.CFG_KEY, cfg); this.render(); return;
        }
        if (t.classList.contains('am-amp')) {
            const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; cfg.amp = cfg.amp || {};
            const v = parseFloat(String(t.value).replace(',', '.')); cfg.amp[t.getAttribute('data-id')] = (v > 0 ? v : null);
            App.Storage.set(this.CFG_KEY, cfg); this.render();
        }
    },
    PAGE_OF: { mine: 'supplies', lfb: 'lfbuildings', amp: 'lfbuildings', tech: 'lfresearch', etech: 'lfresearch', plasma: 'research', astro: 'research', crawl: 'shipyard', anom: 'facilities' },
    _pcell: function(x) {
        const comp = this.PAGE_OF[x.type], p = x.p && !/^\[nowa/.test(x.p) ? x.p : '';
        if (!comp || (!p && x.type !== 'plasma' && x.type !== 'astro') || (x.type === 'anom' && String(x.id) !== '45')) return this._esc(x.p || 'konto');   // [v54.870] centrum kontroli: karta gry nieznana
        const href = this._planetLink(p, comp), what = this._esc(this.name(x));
        return '<a class="am-plink" href="' + this._esc(href) + '" data-fid="' + this._esc(x.type === 'astro' ? '124' : x.type === 'crawl' ? '217' : x.id) + '" data-fp="' + this._esc(p) + '" title="Przejdź: ' + what + (p ? ' na ' + this._esc(p) : '') + '">' + this._esc(p || 'konto') + '</a>';
    },
    BLD_PAGE: { 1: 'supplies', 2: 'supplies', 3: 'supplies', 4: 'supplies', 12: 'supplies', 22: 'supplies', 23: 'supplies', 24: 'supplies', 14: 'facilities', 15: 'facilities', 21: 'facilities', 31: 'facilities', 33: 'facilities', 44: 'facilities', 34: 'facilities', 36: 'facilities', 41: 'facilities', 42: 'facilities', 43: 'facilities', 45: 'facilities' },
    goalTarget: function(g) {
        try {
            if (!g) return null;
            if (g.roi && this.PAGE_OF[g.roi.type]) return { comp: this.PAGE_OF[g.roi.type], p: g.roi.type === 'plasma' ? '' : (g.roi.p || ''), id: String(g.roi.id) };
            const k = String(g.preset || ''); if (!k || k === 'custom') return null;
            if (/^1[1-4]1\d\d$/.test(k)) return { comp: 'lfbuildings', p: '', id: k };
            if (/^1[1-4]2\d\d$/.test(k)) return { comp: 'lfresearch', p: '', id: k };
            const c = App.Config.costs[k]; if (/^\d+$/.test(k) && c) return { comp: c.type === 'defense' ? 'defenses' : 'shipyard', p: '', id: k };
            const map = (App.Features.Passive && App.Features.Passive._ipIdToKey) || {}, id = Object.keys(map).find(i => map[i] === k); if (!id) return null;
            if (/^400[1-7]$/.test(id)) return { comp: 'orion&tab=controlcenter', p: '', id: id };   // [55.067] Centrum kontrolne MSA
            return { comp: this.BLD_PAGE[id] || 'research', p: '', id: id };
        } catch (e) { return null; }
    },
    goTo: function(t) {
        if (!t || !t.comp) return false;
        App.Storage.set('ogc_amort_focus', { id: t.id, p: t.p || '', ts: Date.now() });
        const href = this._planetLink(t.p || '', t.comp), base = location.origin + location.pathname.replace(/index\.php.*/, '');
        location.href = base + href; return true;
    },
    // Po przejściu z linku: wyróżnij element na stronie gry (ramka na kilka sekund, bez migania) i przewiń do niego. Strony FŻ dorysowują się — próby do 10 s.
    focusOnPage: function() {
        try {
            const f = App.Storage.get('ogc_amort_focus', null); if (!f || Date.now() - (f.ts || 0) > 120000) return;
            const cp = this._curPlanet(document); if (f.p && (!cp || cp.coords !== f.p)) return;
            let n = 0; const tryIt = () => {
                const li = document.querySelector('li[data-technology="' + f.id + '"]');
                if (!li) { if (++n < 20) setTimeout(tryIt, 500); return; }
                App.Storage.set('ogc_amort_focus', null);
                try { li.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) { li.scrollIntoView(); }
                //   wspólny prostokąt <li> i wszystkich widocznych elementów w środku; warstwa nie przechwytuje kliknięć.
                li.classList.add('ogc-amort-focus');
                const frame = document.createElement('div'); frame.className = 'ogc-amort-focus-frame';
                frame.style.cssText = 'position:absolute; z-index:9999; pointer-events:none; border:3px solid #f2c14e; border-radius:6px; box-shadow:0 0 14px rgba(242,193,78,.75); box-sizing:border-box;';
                document.body.appendChild(frame);
                const place = () => { const els = [li].concat(Array.prototype.slice.call(li.querySelectorAll('*'))); let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
                    els.forEach(el => { const q = el.getBoundingClientRect(); if (q.width < 2 || q.height < 2) return; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || el.classList.contains('ogc-roi-badge')) return;
                        l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); });
                    if (!isFinite(l)) return; const pad = 3;
                    frame.style.left = (l + window.scrollX - pad) + 'px'; frame.style.top = (t + window.scrollY - pad) + 'px'; frame.style.width = (r - l + 2 * pad) + 'px'; frame.style.height = (b - t + 2 * pad) + 'px'; };
                place(); const iv = setInterval(place, 250);   // strona gry bywa jeszcze dorysowywana
                setTimeout(() => { clearInterval(iv); frame.remove(); li.classList.remove('ogc-amort-focus'); }, 8000);
            };
            tryIt();
        } catch (e) { App.Logger.error('Amort.focusOnPage', e); }
    },
    _kindChip: function(c) { const k = this.kind(c.type); return '<span class="am-kind" style="color:' + k[1] + '">' + k[0] + '</span>'; },
    _extraHtml: function(x) {   // [v55.009] „+ CBM 5→8” — poziomy zniżek liczone razem z krokiem
        if (!x || !x.extra || !x.extra.length) return '';
        const t = x.extra.map(a => this.name({ type: 'lfb', id: a.id }) + ' ' + a.from + '→' + a.to).join(', ');
        return ' <span class="am-extra" title="Koszt obejmuje też te poziomy — razem wychodzi taniej niż sam krok (jak w OGame Tracker)" style="color:#8fd18f;font-size:10px">+ ' + this._esc(t) + '</span>';
    },
    _row: function(x, i, sel) {
        const e = this._esc, fl = x.flags.indexOf('energy') >= 0 ? ' <span title="Za mało wolnej energii na ten poziom — koszt elektrowni/satelitów NIE jest wliczony w koszt i zwrot" style="color:#f2c14e">⚡</span>' : '';
        const tz = (x.type === 'tech' || x.type === 'etech') && this._st ? (this._st[x.type === 'tech' ? 'tech' : 'etech'] || []).find(t => t.p === x.p && t.id === x.id && t.zero) : null;
        const ap = ((x.type === 'lfb' && this._st && this._st.planets[x.p] && this._st.planets[x.p].lfb[x.id] && this._st.planets[x.p].lfb[x.id].approx) || (tz && tz.approx)) ? ' <span title="Wartość bonusu domyślna (poziom 0 — gra jeszcze go nie pokazuje)" style="color:#5d7188">≈</span>' : '';
        const es = this._st && this._st.planets[x.p] && this._st.planets[x.p].est ? ' <span title="Planeta bez odczytu Ustawień surowców — produkcja SZACOWANA ze wzorów gry (poziomy kopalń, temperatura, pozycja, prędkość uniwersum). Otwórz Ustawienia surowców na tej planecie, żeby policzyć dokładnie." style="color:#5d7188">≈</span>' : '';
        const bl = this._st && this._st.building && this._st.building[x.key] ? ' <span title="W budowie do poziomu ' + this._st.building[x.key] + ' — ranking liczy już od tego poziomu" style="color:#f2c14e">⏳</span>' : '';
        return '<tr class="am-row' + (sel ? ' sel' : '') + '" data-key="' + e(x.key) + '"><td class="num">' + (i + 1) + '</td><td class="am-actc">' + this._goalBtn(x) + '</td><td>' + this._kindChip(x) + '</td><td style="color:#dce9f6">' + this._affHtml(x) + e(this.name(x)) + ap + es + fl + bl + this._extraHtml(x) + '</td>'
            + '<td>' + this._pcell(x) + '</td><td class="num">' + x.from + '→' + (x.to || x.from + 1) + '</td><td class="num">' + this.fmt(x.costV) + '</td><td class="num">+' + this.fmt(x.gainH * 24) + '</td>'
            + '<td class="num" style="color:' + this.dayColor(x.days) + '; font-weight:700">' + this.fmtDays(x.days) + '</td></tr>';
    },
    //   seq (kolejka): po kolei, koszt każdego kroku odejmowany od zapasu; od pierwszego kroku, na który nie starczy — dalej bez znaczków.
    //   ✔ = surowce są na planecie kroku · 🚚 = starczy z całego konta (trzeba dowieźć) · ✖ = brakuje na koncie.
    _affordMap: function(list, seq) {
        const pr = App.Storage.get('ogc_planet_resources', {}) || {}, R = this.RES, M = new Map(), acc = { m: 0, c: 0, d: 0 }, pl = {}, f = v => this.fmt(v);
        Object.keys(pr).forEach(k => { if (!/^\[\d+:\d+:\d+\]m?$/.test(k)) return; const x = pr[k] || {}, v = { m: +x.m || 0, c: +x.c || 0, d: +x.d || 0 }; pl[k] = v; R.forEach(r => { acc[r] += v[r]; }); });
        if (!Object.keys(pl).length) return M;
        //   bez snapshotu — suma odczytów planet + w locie. Planety (✔ / 🚚) dalej z odczytów planet.
        try {
            const es = App.Storage.get('ogc_empire_split', null), PS = App.Features.Passive, fl = (PS && PS.sumFlightResources && PS.sumFlightResources()) || {};
            if (es && es.ts > 0 && es.planets) R.forEach(r => { acc[r] = (+es.planets[r] || 0) + (+(es.moons || {})[r] || 0); });
            R.forEach(r => { acc[r] += +fl[r] || 0; });
        } catch (_) { /* zostaje suma planet */ }
        const cfgA = App.Storage.get(this.CFG_KEY, {}) || {}, txR = this.parseRate(cfgA.affRate), vZ = this.val();
        const TX = cfgA.affTrade ? (txR ? { m: 1, c: txR.m / txR.c, d: txR.m / txR.d } : { m: 1, c: vZ.c / vZ.m, d: vZ.d / vZ.m }) : null;
        const TXs = txR ? String(cfgA.affRate) : 'jak Zwrot';
        const NM = { m: 'M', c: 'K', d: 'D' }, lst = o => R.filter(r => o[r] > 0).map(r => NM[r] + ' ' + f(o[r])).join(' · ');
        let stop = false;
        list.forEach(x => {
            if (stop || !x) return;
            const c = x.cost || {}, need = r => Math.max(0, +c[r] || 0), A = seq ? acc : Object.assign({}, acc);
            const P = x.p && pl[x.p] ? (seq ? pl[x.p] : Object.assign({}, pl[x.p])) : null;
            const miss = {}; R.forEach(r => { miss[r] = Math.max(0, need(r) - A[r]); });
            if (R.some(r => miss[r] > 0) && TX) {
                const sur = {}; R.forEach(r => { sur[r] = Math.max(0, A[r] - need(r)); });
                const needV = R.reduce((a, r) => a + miss[r] * TX[r], 0), haveV = R.reduce((a, r) => a + sur[r] * TX[r], 0);
                if (haveV >= needV) {
                    const give = { m: 0, c: 0, d: 0 }; let restV = needV;
                    R.slice().sort((a, b) => sur[b] * TX[b] - sur[a] * TX[a]).forEach(r => { if (restV <= 0) return; const v = Math.min(restV, sur[r] * TX[r]); give[r] = v / TX[r]; restV -= v; });
                    R.forEach(r => { A[r] = Math.max(0, A[r] - need(r) - give[r] + miss[r]); if (P) P[r] = Math.max(0, P[r] - need(r)); });
                    M.set(x, { s: 'tx', tip: 'Stać Cię z wymianą (kurs ' + TXs + '): wymień ' + lst(give) + ' → ' + lst(miss) + ' — w Imperium zostanie: ' + (lst(A) || '0'), give: Object.assign({}, give), got: Object.assign({}, miss), left: Object.assign({}, A), TX: TX, TXs: TXs });   // [55.024] dane do podsumowania wymiany
                    return;
                }
            }
            if (R.some(r => miss[r] > 0)) { M.set(x, { s: 'no', tip: 'Nie stać Cię' + (seq ? ' (po krokach wyżej)' : '') + ' — brakuje w Imperium: ' + lst(miss) }); if (seq) stop = true; return; }
            const here = P ? R.every(r => P[r] >= need(r)) : Object.keys(pl).some(k => R.every(r => pl[k][r] >= need(r)));
            const dow = {}; if (P) R.forEach(r => { dow[r] = Math.max(0, need(r) - P[r]); });
            R.forEach(r => { A[r] -= need(r); if (P) P[r] = Math.max(0, P[r] - need(r)); });
            M.set(x, here ? { s: 'ok', tip: 'Stać Cię — surowce są ' + (P ? 'na ' + x.p : 'na planecie') + (seq ? ' (licząc kroki wyżej)' : '') + ' — w Imperium zostanie: ' + (lst(A) || '0') }
                          : { s: 'tr', tip: 'Stać Cię z Imperium — dowieź' + (P ? ' na ' + x.p + ': ' + lst(dow) : '') + ' — w Imperium zostanie: ' + (lst(A) || '0') });
        });
        return M;
    },
    _txPairs: function(give, got, TX) {   // dopasowanie wartości: co oddajesz → co dostajesz
        const R = ['m', 'c', 'd'], g = Object.assign({}, give), out = [];
        R.forEach(t => { let needV = (got[t] || 0) * TX[t]; R.forEach(f => { if (needV <= 0 || f === t || !(g[f] > 0)) return; const v = Math.min(needV, g[f] * TX[f]); out.push({ f: f, a: v / TX[f], t: t, b: v / TX[t] }); g[f] -= v / TX[f]; needV -= v; }); });
        return out;
    },
    _txSummaryHtml: function(list) {
        if (!this._aff || !list || !list.length) return '';
        const steps = [], R = ['m', 'c', 'd'], NM = { m: 'M', c: 'K', d: 'D' }; let no = null, idx = 0;
        for (const x of list) { idx++; const a = this._aff.get(x); if (!a) break; if (a.s === 'no') { no = { x: x, a: a, i: idx }; break; } if (a.s === 'tx') steps.push({ x: x, a: a, i: idx }); }
        if (!steps.length) return '';
        const TX = steps[0].a.TX, pairs = {}, add = p => { const k = p.f + p.t; pairs[k] = pairs[k] || { f: p.f, t: p.t, a: 0, b: 0 }; pairs[k].a += p.a; pairs[k].b += p.b; };
        steps.forEach(s => { s.pairs = this._txPairs(s.a.give, s.a.got, TX); s.pairs.forEach(add); });
        const P = Object.keys(pairs).map(k => pairs[k]), f = v => this.fmt(v), pr = p => NM[p.f] + ' ' + f(p.a) + ' → ' + NM[p.t] + ' ' + f(p.b);
        const left = steps[steps.length - 1].a.left, lst = o => R.map(r => NM[r] + ' ' + f(o[r] || 0)).join(' · ');
        const ids = steps.map(s => s.i), parts = []; ids.forEach(n => { const l = parts[parts.length - 1]; if (l && n === l[1] + 1) l[1] = n; else parts.push([n, n]); });
        const rng = (steps.length === 1 ? 'krok ' : 'kroki ') + parts.map(p => p[0] === p[1] ? p[0] : p[0] + '–' + p[1]).join(', ');   // zakresy zamiast listy numerów
        const open = !!(App.Storage.get(this.CFG_KEY, {}) || {}).txOpen, copy = 'Wymiana (kurs ' + steps[0].a.TXs + '): ' + P.map(pr).join('; ');
        const base = location.origin + location.pathname.replace(/index\.php.*/, '');
        return '<details class="am-tx" data-txsum="1"' + (open ? ' open' : '') + ' style="margin-top:8px;border:1px solid rgba(201,167,255,.45);background:rgba(201,167,255,.07);border-radius:6px;padding:6px 10px;font-size:11px">'
            + '<summary style="cursor:pointer;color:#c9a7ff;font-weight:600;list-style-position:inside">⇄ Wymiana dla ' + this._esc(rng) + ' · kurs ' + this._esc(steps[0].a.TXs) + ' — <span style="color:#dce9f6">' + this._esc(P.map(pr).join(' · ')) + '</span></summary>'
            + '<div style="margin-top:6px;color:#dce9f6">Wymień: <b>' + this._esc(P.map(pr).join(' · ')) + '</b></div>'
            + '<div style="margin-top:3px;color:#8ea2b8">Po wymianie i budowie zostanie w Imperium: ' + this._esc(lst(left)) + '</div>'
            + '<div style="margin-top:3px;color:#8ea2b8">Na krok: ' + steps.slice(0, 10).map(s => this._esc(s.i + ' — ' + s.pairs.map(pr).join(', '))).join(' · ') + (steps.length > 10 ? ' · … (+' + (steps.length - 10) + ')' : '') + '</div>'
            + '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><a class="am-btn" href="' + this._esc(base + 'index.php?page=ingame&component=traderOverview') + '" style="color:#c9a7ff">Otwórz Handlarza</a><span class="am-btn" data-txcopy="' + this._esc(copy) + '" style="cursor:pointer;color:#c9a7ff">Kopiuj ilości</span></div>'
            + (no ? '<div style="margin-top:6px;color:#ff6b7a">✖ Krok ' + no.i + ': ' + this._esc(no.a.tip.replace(/^Nie stać Cię( \(po krokach wyżej\))? — /, '')) + ' — kolejne kroki bez znaczków.</div>' : '')
            + '</details>';
    },
    _affHtml: function(x) {
        const a = this._aff && this._aff.get(x); if (!a) return '';
        const ic = { ok: ['✔', '#63e0a1'], tr: ['🚚', '#f2c14e'], tx: ['⇄', '#c9a7ff'], no: ['✖', '#ff6b7a'] }[a.s];
        return '<span class="am-aff" data-aff="' + a.s + '" title="' + this._esc(a.tip) + '" style="display:inline-block;width:16px;margin-right:4px;text-align:center;color:' + ic[1] + ';font-weight:700;cursor:help">' + ic[0] + '</span>';
    },
    _thead: function() { return '<tr><th class="num">#</th><th></th><th>Typ</th><th>Element</th><th>Planeta</th><th class="num">Poziom</th><th class="num">Koszt</th><th class="num">+ / dobę</th><th class="num">Zwrot</th></tr>'; },
    render: function() {
        if (!this.el) return;
        try {
            const st = this._st = this.model(), o = this.opts(), body = this.el.querySelector('#am-body'), nP = Object.keys(st.planets).length;
            this._goalItems = [];
            const shownTab = nP ? this.tab : 'data';   // bez danych zawsze zakładka Dane (i ona podświetlona)
            this.el.querySelectorAll('.am-tab').forEach(t => t.classList.toggle('active', t.getAttribute('data-t') === shownTab));
            const unit = { m: 'jedn. metalu', c: 'jedn. kryształu', d: 'jedn. deuteru' }[o.val.base];
            this.el.querySelector('#am-sub').setAttribute('data-base', 'wartości w ' + unit + (st.noItems ? ' · bez przedmiotów' : '') + (st.noOffi ? ' · bez oficerów' : '') + (o.val.own ? ' (własny kurs ' + this._esc(String((App.Storage.get(this.CFG_KEY, {}) || {}).rate || '')) + ')' : ' (kurs z modułu Handel)')); this._subNote();
            if (this.tab === 'data' || !nP) { body.innerHTML = this.renderData(st); this._clamp(); return; }
            const nowMode = !!(App.Storage.get(this.CFG_KEY, {}) || {}).rankNow;
            const list = (this.tab === 'steps' || this.tab === 'plan' || this.tab === 'cls' || (this.tab === 'rank' && !nowMode)) ? [] : this.calc.rank(st, o);
            if (this.tab === 'rank') {
                //   Przełącznik „od stanu obecnego” = dawny ranking (każdy krok od dzisiejszego stanu konta).
                const now = !!(App.Storage.get(this.CFG_KEY, {}) || {}).rankNow;
                if (now) body.innerHTML = this.renderRank(st, o, list);
                else { const f = this._filters(), D = this._stepsData(st, o, 150, x => !!f.types[x.type] || x.type === 'astro');
                    body.innerHTML = D ? this.renderRank(st, o, D.long.filter(x => isFinite(x.days)), true, !!D.partial) : this.renderRank(st, o, [], true, true); }
            }
            else if (this.tab === 'steps') body.innerHTML = this.renderSteps(st, o);
            else if (this.tab === 'plan') body.innerHTML = this.renderPlan(st, o);   // [v54.872] Plan rozbudowy
            else if (this.tab === 'cls') body.innerHTML = this.renderClass(st, o);
            else body.innerHTML = this.renderDeps(st, o, list);
            this._clamp();
        } catch (err) {
            App.Logger.error('Amort.render', err);
            this.el.querySelector('#am-body').innerHTML = '<div class="am-warn">Błąd obliczeń: ' + this._esc(err && err.message) + '</div>';
        }
    },
    _warnHtml: function(st) {
        const w = [];
        const lftR = App.Storage.get(this.LFT_KEY, null);
        {
            const rsW = App.Storage.get(this.RS_KEY, {}) || {}, bad = [], apx = [];
            Object.keys(rsW).forEach(cd => { const r = rsW[cd]; if (!r || !r.lvl) return;
                if (['1', '2', '3'].some(id => (r.lvl[id] || 0) > 0 && !(r.mine[{ '1': 'm', '2': 'c', '3': 'd' }[id]] > 0))) bad.push(cd); else if (r.approx) apx.push(cd); });
            const lnk = cd => '<a href="' + this._planetLink(cd, 'resourcesettings') + '">' + cd + '</a>';
            if (bad.length) w.push('Zerowa baza kopalni w odczycie Ustawień surowców: ' + bad.map(lnk).join(', ') + ' — otwórz te planety jeszcze raz (gra skraca duże liczby, np. „2m”; od v54.858 odczytywane poprawnie).');
            if (apx.length) w.push('Przybliżona produkcja (gra pokazała tylko skrót liczby, bez dymku): ' + apx.map(lnk).join(', ') + '.');
        }
        const lftErr = lftR && lftR.totals ? this._lftCheck(lftR) : ''; if (lftErr) w.push('Odczyt Bonusów FŻ jest niepełny (' + lftErr + ') — <a href="index.php?page=ingame&component=lfbonuses">otwórz Bonusy FŻ</a> jeszcze raz i poczekaj, aż strona się doczyta.');
        if (!st.tech.length) w.push('Brak listy badań FŻ — <a href="index.php?page=ingame&component=lfbonuses">otwórz Formy życia → Bonusy</a> (badania FŻ nie trafią do rankingu).');
        else if (st.techApprox) w.push('≈ Badania FŻ z poziomów w Imperium × domyślny % na poziom (bez odczytu Bonusów FŻ). Dokładnie: <a href="index.php?page=ingame&component=lfbonuses">otwórz Formy życia → Bonusy</a>.');
        const ids = App.Storage.get('ogc_planet_ids', {}) || {}, miss = Object.keys(ids).filter(c => !/m$/.test(c) && !st.planets[c]);   // księżyce (klucz z „m”) nie mają kopalń
        const est = Object.keys(st.planets).filter(c => st.planets[c].est).sort();
        if (est.length) w.push('≈ Szacunek ze wzorów gry dla ' + est.length + ' planet(y) bez odczytu Ustawień surowców (bez bonusów klasy, przedmiotów i badań FŻ tej planety). Dokładnie: otwórz Surowce → Ustawienia surowców na: '
            + est.map(c => '<a href="' + this._planetLink(c, 'resourcesettings') + '">' + c + '</a>').join(', ') + '.');
        if (miss.length) w.push('Brak rozkładu produkcji dla ' + miss.length + ' planet(y) — zwrot plazmy i badań FŻ jest przez to ZANIŻONY. Otwórz raz Surowce → Ustawienia surowców na każdej z nich (odczyt zapamiętuje się sam): '
            + miss.sort().map(c => '<a href="' + this._planetLink(c, 'resourcesettings') + '">' + c + '</a>').join(', ') + '.');
        return w.map(x => '<div class="am-warn">' + x + '</div>').join('');
    },
    renderRank: function(st, o, list, seq, busy) {
        const f = this._filters(), types = ['mine', 'lfb', 'tech', 'amp', 'plasma', 'etech', 'astro'].concat(st.cls === 'collector' ? ['crawl'] : []).concat(st.anomCfg && st.anomCfg.on ? ['anom'] : []);
        this._aff = this._affordMap(list.filter(x => f.types[x.type]), !!seq);   // [55.013] stać Cię?
        const shown = list.filter(x => f.types[x.type] && (!f.planet || x.p === f.planet || x.type === 'plasma' || x.type === 'astro'));
        const best = list.filter(x => isFinite(x.days) && f.types[x.type])[0];
        let h = this._warnHtml(st);
        if (best) h += '<div class="am-sec"><div class="am-sec-t">Kolejny krok</div><div class="am-next"><b>' + this._esc(this.name(best)) + ' ' + best.from + '→' + (best.to || best.from + 1) + '</b> · ' + this._esc(best.p || 'konto')
            + ' — koszt ' + this.fmt(best.costV) + ', +' + this.fmt(best.gainH * 24) + ' / dobę, zwrot <b>' + this.fmtDays(best.days) + '</b>.<div class="am-hint" style="margin-top:4px">' + this._esc(this.explain(best)) + '</div></div></div>';
        const pls = Object.keys(st.planets).sort();
        const modeSw = '<label title="Kolejka (jak OGame Tracker): każdy krok liczony po zbudowaniu poprzednich. Zaznacz, aby każdy krok liczyć od dzisiejszego stanu konta." style="display:inline-flex;align-items:center;gap:3px;margin-left:10px;font-weight:500;text-transform:none;letter-spacing:0;font-size:11px;color:#8ea2b8"><input type="checkbox" id="am-ranknow"' + (seq ? '' : ' checked') + '>od stanu obecnego</label>';
        h += '<div class="am-sec"><div class="am-sec-t">' + (seq ? 'Kolejka zwrotu <span style="font-weight:500;text-transform:none;letter-spacing:0;color:#8ea2b8">— jak OGT: po zbudowaniu poprzednich</span>' : 'Ranking zwrotu') + modeSw + ' <span style="margin-left:auto; font-weight:500; text-transform:none; letter-spacing:0; color:#5d7188">' + (busy ? '⏳ liczę kolejkę…' : shown.length + ' z ' + list.length) + '</span></div>'
           + '<div class="am-chips">' + types.map(t => '<span class="am-chip' + (f.types[t] ? ' on' : '') + '" data-type="' + t + '">' + this.kind(t)[0] + '</span>').join('')
           + '<span style="margin-left:auto"></span><label class="am-rate" title="Przelicznik M:K:D do Zwrotu, np. 3:2:1. Puste = kurs z modułu Handel." style="display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#8ea2b8">Kurs <input id="am-rate" type="text" inputmode="decimal" placeholder="' + this._esc(this._tradeRateTxt()) + '" value="' + this._esc(String((App.Storage.get(this.CFG_KEY, {}) || {}).rate || '')) + '" style="width:72px;background:#0d1520;color:#dce9f6;border:1px solid #2a3b50;border-radius:3px;padding:2px 4px;font-size:11px">' + this._ratePresetHtml() + '<span class="am-rate-eq" title="Tak liczy Zwrot: wartość 1 kryształu i 1 deuteru w metalu (w OGame Tracker: „1 = …”)" style="color:#f2c14e;white-space:nowrap">' + this._esc(this._rateEq(o.val)) + '</span></label><label title="Zwrot bez aktywnych przedmiotów (dopalacze metalu/kryształu/deuteru) — mogą wygasnąć. Odejmuje wiersz „Przedmioty” z Ustawień surowców każdej planety." style="display:inline-flex;align-items:center;gap:3px;font-size:11px;color:#8ea2b8;white-space:nowrap"><input type="checkbox" id="am-noitems"' + ((App.Storage.get(this.CFG_KEY, {}) || {}).noItems ? ' checked' : '') + '>bez przedmiotów</label><label title="Zwrot bez bonusu oficerów (geolog, sztab dowodzenia) — gdy nie będziesz ich przedłużać. Odejmuje ich wiersze z Ustawień surowców." style="display:inline-flex;align-items:center;gap:3px;font-size:11px;color:#8ea2b8;white-space:nowrap"><input type="checkbox" id="am-nooffi"' + ((App.Storage.get(this.CFG_KEY, {}) || {}).noOffi ? ' checked' : '') + '>bez oficerów</label><label title="„Stać Cię?” z wymianą: nadwyżka jednego surowca pokrywa brak innego po kursie wymiany (⇄). Puste pole kursu = kurs Zwrotu." style="display:inline-flex;align-items:center;gap:3px;font-size:11px;color:#8ea2b8;white-space:nowrap"><input type="checkbox" id="am-afftr"' + ((App.Storage.get(this.CFG_KEY, {}) || {}).affTrade ? ' checked' : '') + '>stać z wymianą ⇄<input id="am-affrate" type="text" inputmode="decimal" placeholder="jak Zwrot" value="' + this._esc(String((App.Storage.get(this.CFG_KEY, {}) || {}).affRate || '')) + '" title="Kurs wymiany M:K:D, np. 3:2:1 (zapis jak w Handlu). Puste = kurs Zwrotu." style="width:62px;background:#0d1520;color:#dce9f6;border:1px solid #2a3b50;border-radius:3px;padding:1px 4px;font-size:11px"></label><select id="am-target" title="Zwrot liczony z przyrostu tylko w wybranym surowcu (koszt zawsze całkowity, po kursie Handlu)">'
           + [['all', 'Zwrot: wszystko po kursie'], ['m', 'Zwrot w metalu'], ['c', 'Zwrot w krysztale'], ['d', 'Zwrot w deuterze']].map(a => '<option value="' + a[0] + '"' + ((o && o.target) === a[0] ? ' selected' : '') + '>' + a[1] + '</option>').join('') + '</select>'
           + '<select id="am-planet"><option value="">Wszystkie planety</option>' + pls.map(p => '<option value="' + this._esc(p) + '"' + (f.planet === p ? ' selected' : '') + '>' + this._esc(p + ' ' + (st.planets[p].name || '')) + '</option>').join('') + '</select></div>'
           + '<div class="am-rk"><div class="am-rk-t"><div style="max-height:52vh; overflow:auto"><table>' + this._thead() + (() => { const K = this.selKey || (best && best.key); let one = false; return shown.map((x, i) => { const sel = !one && x.key === K; if (sel) one = true; return this._row(x, i, sel); }).join(''); })() + '</table></div>' + this._txSummaryHtml(shown) + '</div>' + this._sideHtml(st, o, list, best, seq) + '</div>'
           + '<div class="am-hint" style="margin-top:6px">Kliknij wiersz, żeby zobaczyć, jak ten krok wpływa na resztę. „+ / dobę” = przyrost wartości produkcji całego konta po tym jednym poziomie (z uwzględnieniem wszystkich bonusów). Koszt obejmuje redukcje kosztów z FŻ. Nie liczymy energii ani czasu budowy — ⚡ oznacza, że zabraknie energii.</div></div>';
        return h;
    },
    _sideHtml: function(st, o, list, best, seq) {
        const sel = list.find(x => x.key === this.selKey) || best; if (!sel) return '';
        let eff = '';
        if (seq) eff = this._stepEff(st, o, list, list.indexOf(sel));   // [55.012] kolejka: wpływ od stanu po poprzednich krokach
        else try { const deps = this.calc.deps(st, sel, o), better = deps.filter(d => d.delta < 0).slice(0, 2), worse = deps.filter(d => d.delta > 0).slice(-1);
            const one = (d, dir) => this._esc(this.name(d)) + (d.p ? ' ' + this._esc(d.p) : '') + ' ' + (dir < 0 ? 'szybciej' : 'wolniej') + ': ' + this.fmtDays(d.before) + ' → ' + this.fmtDays(d.after);
            const lines = better.map(d => one(d, -1)).concat(worse.map(d => one(d, 1)));
            eff = lines.length ? 'Po tym kroku: ' + lines.join(' · ') + '.' : 'Po tym kroku pozostałe zwroty bez zmian.'; } catch (_) { eff = ''; }
        const link = this._pcell(sel), go = /<a /.test(link) ? link.replace(/>[^<]*<\/a>$/, '>Przejdź do budynku na planecie</a>') : '';
        this._goalItems = this._goalItems || []; const gb = this._goalBtn(sel).replace('🎯 cel', 'Dodaj do Celów').replace('✔ cel', '✔ W Celach');
        return '<div class="am-rk-side"><span class="t">Wpływ wybranego kroku</span><span class="n">' + this._esc(this.name(sel)) + ' ' + sel.from + ' → ' + (sel.to || sel.from + 1) + '</span>'
            + '<span style="color:#9fc4e8">' + this._esc(sel.p || 'konto') + '</span>'
            + '<div style="margin-top:8px">Koszt <span class="v">' + this.fmt(sel.costV) + '</span><br>Przyrost <span class="v" style="color:var(--ok)">+' + this.fmt(sel.gainH * 24) + ' / dobę</span><br>Zwrot <span class="v" style="color:' + this.dayColor(sel.days) + '">' + this.fmtDays(sel.days) + '</span></div>'
            + (eff ? '<div class="am-hint" style="margin-top:8px">' + eff + '</div>' : '')
            + '<div class="act">' + go + gb + '<span data-go="deps">Pełna analiza (Zależności) →</span></div></div>';
    },
    //   Pokazuje, które kroki po nim zwracają się szybciej / wolniej i jak zmienia się kolejny krok kolejki.
    _stepEff: function(st, o, steps, i) {
        const x = steps[i]; if (!x) return '';
        const key = (this._stepsCache && this._stepsCache.sig) + '#' + i; this._effC = this._effC || {}; if (this._effC[key] != null) return this._effC[key];
        let h = '';
        try {
            let cur = st; for (let j = 0; j < i; j++) cur = this.calc.apply(cur, steps[j], o.A);
            const deps = this.calc.deps(cur, x, o), better = deps.filter(d => d.delta < 0).slice(0, 3), worse = deps.filter(d => d.delta > 0).slice(-2);
            const one = (d, dir) => '<div style="margin-top:3px">' + (dir < 0 ? '<span style="color:var(--ok)">▲</span> ' : '<span style="color:#ff9f5a">▼</span> ') + this._esc(this.name(d)) + (d.p ? ' <span style="color:#9fc4e8">' + this._esc(d.p) + '</span>' : '') + ': ' + this.fmtDays(d.before) + ' → <b>' + this.fmtDays(d.after) + '</b></div>';
            h = '<div style="margin-top:8px"><span class="t" style="display:block">Wpływ na dalsze kroki</span>' + (better.length || worse.length ? better.map(d => one(d, -1)).concat(worse.map(d => one(d, 1))).join('') : '<div class="am-hint">pozostałe zwroty bez zmian</div>');
            const nx = steps[i + 1]; if (nx) h += '<div style="margin-top:6px;color:#8ea2b8">Następny w kolejce: <b style="color:#dce9f6">' + this._esc(this.name(nx)) + ' ' + nx.from + '→' + (nx.to || nx.from + 1) + '</b>' + (nx.p ? ' ' + this._esc(nx.p) : '') + ' · ' + this.fmtDays(nx.days) + '</div>';
            h += '</div>';
        } catch (e) { h = ''; }
        if (Object.keys(this._effC).length > 300) this._effC = {};   // [55.023] limit pamięci podręcznej
        this._effC[key] = h; return h;
    },
    _stepSideHtml: function(x, i, p0, eff) {
        if (!x) return '';
        const link = this._pcell(x), go = /<a /.test(link) ? link.replace(/>[^<]*<\/a>$/, '>Przejdź do budynku na planecie</a>') : '';
        const gb = this._goalBtn(x).replace('🎯 cel', 'Dodaj do Celów').replace('✔ cel', '✔ W Celach');
        return '<div class="am-rk-side"><span class="t">Krok ' + (i + 1) + '</span><span class="n">' + this._esc(this.name(x)) + ' ' + x.from + ' → ' + (x.to || x.from + 1) + '</span>'
            + '<span style="color:#9fc4e8">' + this._esc(x.p || 'konto') + '</span>'
            + '<div style="margin-top:8px">Koszt <span class="v">' + this.fmt(x.costV) + '</span><br>Przyrost <span class="v" style="color:var(--ok)">+' + this.fmt(x.gainH * 24) + ' / dobę</span><br>Zwrot <span class="v" style="color:' + this.dayColor(x.days) + '">' + this.fmtDays(x.days) + '</span></div>'
            + '<div style="margin-top:8px">Suma kosztów do tego kroku <span class="v">' + this.fmt(x.cumCostV) + '</span><br>Czas (produkcji konta) <span class="v">' + this.fmtDays(x.tDays) + '</span><br>Produkcja po kroku <span class="v">' + this.fmt(x.prodAfter * 24) + ' / dobę</span> <span class="am-up">(+' + ((x.prodAfter / p0 - 1) * 100).toFixed(2).replace('.', ',') + '%)</span></div>'
            + (eff || '') + '<div class="act">' + go + gb + '</div></div>';
    },
    _prodSplitHtml: function(st, val, p0) {
        const C = this.calc, d = { m: C.prod(st, 'm') * 24, c: C.prod(st, 'c') * 24, d: C.prod(st, 'd') * 24 };
        const mv = d.m * val.m + d.c * val.c + d.d * val.d, ev = C.expeValue(st, val);
        let g = { m: 0, c: 0, d: 0 }, n = 0; const rs = App.Storage.get(this.RS_KEY, {}) || {};
        Object.keys(st.planets).forEach(p => { const r = rs[p]; if (r && r.hourly) { g.m += r.hourly.m || 0; g.c += r.hourly.c || 0; g.d += r.hourly.d || 0; n++; } });
        const sh = v => this.fmt(v).replace(/ (mld|mln|tys\.)$/, m => ({ ' mld': 'G', ' mln': 'M', ' tys.': 'k' })[m]);
        return 'Produkcja startowa: <b style="color:#dce9f6">' + this.fmt(p0 * 24) + '</b> / dobę = kopalnie <b style="color:#dce9f6">' + this.fmt(mv) + '</b>'
             + ' (M ' + sh(d.m) + ' · K ' + sh(d.c) + ' · D ' + sh(d.d) + ' surowca / dobę)'
             + (ev > 0 ? ' + ekspedycje <b style="color:#dce9f6">' + this.fmt(ev) + '</b>' : '')
             + '. Gra (Godzinne wydobycie × 24, ' + n + ' planet z odczytem): M ' + sh(g.m * 24) + ' · K ' + sh(g.c * 24) + ' · D ' + sh(g.d * 24) + '.';
    },
    // ── [v54.858] Zmiana klasy: porównanie scenariuszy + osobne rankingi „co budować / badać” ─────────
    _clsCfg: function() {
        const c = ((App.Storage.get(this.CFG_KEY, {}) || {}).cls) || {}, lft = App.Storage.get(this.LFT_KEY, null);
        const lfAuto = lft && lft.cls && lft.cls.collector != null ? lft.cls.collector : null;
        return { lfCol: c.lfCol != null ? c.lfCol : (lfAuto != null ? lfAuto : 0), lfAuto: lfAuto, lfManual: c.lfCol != null, ov: c.ov || 100, noExpe: c.noExpe !== false };
    },
    _sum: function(st, val) {
        const C = this.calc, d = { m: C.prod(st, 'm') * 24, c: C.prod(st, 'c') * 24, d: C.prod(st, 'd') * 24 };
        const mv = d.m * val.m + d.c * val.c + d.d * val.d, ev = C.expeValue(st, val);
        let cn = 0, cm = 0; Object.keys(st.planets).forEach(p => { const P = st.planets[p]; if (P.crawl) { cn += P.crawl.n || 0; cm += P.crawl.max || 0; } });
        return { d: d, mv: mv, ev: ev, tot: mv + ev, cn: cn, cm: cm };
    },
    _stepsTable: function(steps) {
        if (!steps.length) return '<div class="am-hint">Brak kroków do policzenia.</div>';
        return '<table><tr><th class="num">#</th><th>Typ</th><th>Element</th><th>Planeta</th><th class="num">Poziom</th><th class="num">Koszt</th><th class="num">+ / dobę</th><th class="num">Zwrot</th></tr>'
            + steps.map((x, i) => '<tr><td class="num">' + (i + 1) + '</td><td>' + this._kindChip(x) + '</td><td style="color:#dce9f6">' + this._esc(this.name(x)) + '</td><td>' + this._pcell(x) + '</td><td class="num">' + x.from + '→' + (x.to || x.from + 1)
                + '</td><td class="num">' + this.fmt(x.costV) + '</td><td class="num">+' + this.fmt(x.gainH * 24) + '</td><td class="num" style="color:' + this.dayColor(x.days) + '">' + this.fmtDays(x.days) + '</td></tr>').join('') + '</table>';
    },
    renderClass: function(st, o) {
        const NM = { collector: 'Zbieracz', discoverer: 'Odkrywca', general: 'Generał', '': 'nieznana' };
        const cfg = this._clsCfg(), cur = st.cls || '', target = cur === 'collector' ? 'discoverer' : 'collector';
        const alt = this.calc.scenario(st, target, cfg), a = this._sum(st, o.val), b = this._sum(alt, o.val), f = this._filters();
        const flt = x => x.type === 'crawl' || !!f.types[x.type];
        const sA = this.calc.steps(st, o, 10, flt), sB = this.calc.steps(alt, o, 10, flt);
        const sh = v => this.fmt(v).replace(/ (mld|mln|tys\.)$/, m => ({ ' mld': 'G', ' mln': 'M', ' tys.': 'k' })[m]);
        const diff = (x, y) => { const v = y - x; return '<span class="' + (v >= 0 ? 'am-up' : 'am-down') + '">' + (v >= 0 ? '+' : '−') + this.fmt(Math.abs(v)) + '</span>'; };
        const ttl = (s, n) => NM[n] + (n === 'collector' ? (cfg.noExpe && s !== st ? ', bez ekspedycji' : '') : (s.expe ? ', z ekspedycjami' : ''));
        let h = this._warnHtml(st);
        if (!cur) h += '<div class="am-warn">Nie rozpoznano klasy postaci z Ustawień surowców — liczę jak dla klasy innej niż Zbieracz. Wejdź w Surowce → Ustawienia surowców, żeby odświeżyć odczyt.</div>';
        if (target === 'discoverer' && !alt.expe) h += '<div class="am-warn">Brak historii ekspedycji — scenariusz Odkrywcy nie ma czego doliczyć. Wyślij kilka ekspedycji i otwórz ich raporty (moduł 🛰️ zbierze je sam).</div>';
        const crawlFill = Object.keys(alt.planets).reduce((s, p) => { const P = alt.planets[p]; return s + (P.crawl && P.crawl.max > P.crawl.n ? P.crawl.max - P.crawl.n : 0); }, 0);
        h += '<div class="am-sec"><div class="am-sec-t">Porównanie: ' + NM[cur] + ' → ' + NM[target] + '</div><table>'
           + '<tr><th></th><th class="num">Teraz (' + this._esc(ttl(st, cur)) + ')</th><th class="num">Po zmianie (' + this._esc(ttl(alt, target)) + ')</th><th class="num">Różnica</th></tr>'
           + '<tr><td>Kopalnie: metal / dobę</td><td class="num">' + sh(a.d.m) + '</td><td class="num">' + sh(b.d.m) + '</td><td class="num">' + diff(a.d.m, b.d.m) + '</td></tr>'
           + '<tr><td>Kopalnie: kryształ / dobę</td><td class="num">' + sh(a.d.c) + '</td><td class="num">' + sh(b.d.c) + '</td><td class="num">' + diff(a.d.c, b.d.c) + '</td></tr>'
           + '<tr><td>Kopalnie: deuter / dobę</td><td class="num">' + sh(a.d.d) + '</td><td class="num">' + sh(b.d.d) + '</td><td class="num">' + diff(a.d.d, b.d.d) + '</td></tr>'
           + '<tr><td>Kopalnie (wartość)</td><td class="num">' + this.fmt(a.mv) + '</td><td class="num">' + this.fmt(b.mv) + '</td><td class="num">' + diff(a.mv, b.mv) + '</td></tr>'
           + '<tr><td>Ekspedycje (wartość)</td><td class="num">' + this.fmt(a.ev) + '</td><td class="num">' + this.fmt(b.ev) + '</td><td class="num">' + diff(a.ev, b.ev) + '</td></tr>'
           + '<tr><td style="color:#dce9f6"><b>Razem / dobę</b></td><td class="num" style="color:#dce9f6"><b>' + this.fmt(a.tot) + '</b></td><td class="num" style="color:#dce9f6"><b>' + this.fmt(b.tot) + '</b></td><td class="num"><b>' + diff(a.tot, b.tot) + '</b></td></tr>'
           + '<tr><td>Pełzacze (posiadane / limit)</td><td class="num">' + a.cn.toLocaleString('pl-PL') + ' / ' + a.cm.toLocaleString('pl-PL') + '</td><td class="num">' + (crawlFill > 0 ? '+' + crawlFill.toLocaleString('pl-PL') + ' do dobudowy' : 'pełny limit') + '</td><td></td></tr>'
           + '</table>';
        const gain = b.tot - a.tot;
        h += '<div class="am-next" style="margin-top:8px">' + (gain > 0 ? 'Zmiana na <b>' + NM[target] + '</b> daje <b>+' + this.fmt(gain) + ' / dobę</b> od razu (przed dobudową pełzaczy).'
                : 'Zmiana na <b>' + NM[target] + '</b> to <b style="color:var(--warn)">−' + this.fmt(-gain) + ' / dobę</b> od razu — ' + (target === 'collector' ? 'ekspedycje dają więcej niż bonus Zbieracza.' : 'bonus Zbieracza daje więcej niż ekspedycje.'))
           + (crawlFill > 0 ? ' Pełzacze do limitu: koszt ' + this.fmt(crawlFill * (2000 * o.val.m + 2000 * o.val.c + 1000 * o.val.d)) + ' — są w rankingu „po zmianie” poniżej jako krok.' : '') + ' Koszt samej zmiany klasy (Antymateria) nie jest wliczony.</div></div>';
        h += '<div class="am-sec"><div class="am-sec-t">Ustawienia scenariusza</div><table>'
           + '<tr><td>Bonus FŻ do klasy Zbieracz (%)</td><td class="num"><input type="text" id="am-cls-lf" style="width:70px; text-align:right" value="' + (cfg.lfManual ? String(cfg.lfCol).replace('.', ',') : '') + '" placeholder="' + (cfg.lfAuto != null ? String(cfg.lfAuto).replace('.', ',') : '0') + '"></td><td class="am-hint">puste = z Bonusów FŻ' + (cfg.lfAuto != null ? ' (' + String(cfg.lfAuto).replace('.', ',') + '%)' : ' (brak odczytu → 0%)') + '. Zwiększa +25% kopalń i +50% pełzaczy.</td></tr>'
           + '<tr><td>Przeciążenie pełzaczy (Zbieracz)</td><td class="num"><select id="am-cls-ov">' + [100, 110, 120, 130, 140, 150].map(v => '<option value="' + v + '"' + (cfg.ov === v ? ' selected' : '') + '>' + v + '%</option>').join('') + '</select></td><td class="am-hint">ustawienie produkcji pełzaczy; więcej = więcej energii.</td></tr>'
           + (target === 'collector' ? '<tr><td colspan="3"><label style="display:flex; gap:6px; align-items:center; cursor:pointer"><input type="checkbox" id="am-cls-noexpe"' + (cfg.noExpe ? ' checked' : '') + '> Zbieracz bez wysyłania ekspedycji</label></td></tr>' : '')
           + '</table></div>';
        h += '<div class="am-sec"><div class="am-sec-t">Co budować / badać — zostajesz: ' + NM[cur] + '</div>' + this._stepsTable(sA) + '</div>'
           + '<div class="am-sec"><div class="am-sec-t">Co budować / badać — po zmianie: ' + NM[target] + '</div>' + this._stepsTable(sB) + '</div>'
           + '<div class="am-hint">Oba rankingi: 10 kolejnych kroków, zawsze najkrótszy zwrot, po każdym przeliczenie (jak w „Kolejne kroki”). Zbieracz: +25% produkcji kopalń i +50% bonusu pełzaczy, oba × (1 + bonus FŻ do klasy); limit pełzaczy = 8 × suma poziomów kopalń (z geologiem więcej — liczony z gry). '
           + 'Ekspedycje: historia jest z obecnej klasy; przy zmianie na / z Odkrywcy znaleziska surowców × / ÷ ' + String(this.calc.DISC_RES * (st.speed || 1)).replace('.', ',') + ' (1,5 × prędkość ekonomii ' + (st.speed || 1) + '×) i sloty ± 2 (statki bez zmian). '
           + 'Nie liczymy: energii (+10% Zbieracza), czasu budowy, −25% czasu badań Odkrywcy, ładowności i prędkości transporterów Zbieracza, mniejszych strat Odkrywcy na ekspedycjach ani bonusu FŻ do klasy Odkrywca.</div>';
        return h;
    },
    STEP_NS: [10, 50, 100, 200],
    _strHash: function(s) { s = String(s); let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '.' + s.length; },
    //   i kolejka liczyła się w nieskończoność od nowa. Do podpisu bierzemy łup zaokrąglony do 2 cyfr znaczących (dryf < 0,01 % nie zmienia podpisu).
    _sigRep: function(k, v) { if (k === 'loot' && v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(x => { o[x] = typeof v[x] === 'number' ? +v[x].toPrecision(2) : v[x]; }); return o; } return v; },
    _stepsData: function(st, o, N, flt) {
        if (this._dirty) { this._stepsCache = null; this._dirty = false; }
        const sig = JSON.stringify([Math.max(N, 150), this._filters().types, o.val, o.gainVal, o.target]) + '|' + this._strHash(JSON.stringify(st, this._sigRep)) + '|' + this._strHash(JSON.stringify([App.Storage.get('ogc_cost_reduction', null), Object.assign({}, App.Storage.get(this.CFG_KEY, {}) || {}, { stepsN: 0, pageBadge: 0, autoRefresh: 0, rankNow: 0, affTrade: 0, affRate: 0, stepsToAstro: 0, txOpen: 0 })]));   // [55.023] bez ustawień tylko-widoku (stepsN itp.)
        const c = this._stepsCache;
        if (c && c.sig === sig) return c.data;
        if (this._stepsBusy === sig) { const P = this._stepsPart; return P && P.sig === sig && P.data.long.length ? P.data : null; }   // [55.113] w trakcie liczenia — pokazujemy to, co już policzone
        const arr = [], t0 = Date.now(), NT = Math.max(N, 150); let cur = st, cum = 0, tD = 0, lastR = 0;
        const mob = (() => { try { return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 700; } catch (_) { return false; } })(), slice = mob ? 14 : 30, gap = mob ? 40 : 12;   // telefon: krótsze porcje i dłuższe przerwy (płynność, bateria)
        this._stepsBusy = sig; this._stepsPart = { sig: sig, data: { long: arr, ai: -1, partial: true } };
        const view = () => this.isOpen() && (this.tab === 'steps' || (this.tab === 'rank' && !(App.Storage.get(this.CFG_KEY, {}) || {}).rankNow));
        const tick = () => {
            if (this._stepsBusy !== sig) return;   // przerwane: zmiana ustawień / nowe dane
            if (document.hidden) { setTimeout(tick, 1000); return; }   // karta w tle — czekamy, nie grzejemy procesora
            const tc = Date.now(), part = this.calc.steps(cur, o, NT - arr.length, flt, null, slice, { cum: cum, tD: tD }), took = Date.now() - tc;
            part.forEach(x => arr.push(x)); cur = part.last; cum = part.cum; tD = part.tD;
            const fin = !part.timeout || arr.length >= NT || Date.now() - t0 > 25000;
            if (fin) {
                arr.last = cur; arr.cum = cum; arr.tD = tD; if (!part.timeout ? false : arr.length < NT) arr.timeout = true;
                const data = { long: arr, ai: arr.findIndex(x => x.type === 'astro') };
                this._stepsCache = { sig: sig, data: data }; this._stepsBusy = null; this._stepsPart = null;
                this._effC = {}; this._deep = null;
                if (view()) this._renderKeep();
                return;
            }
            this._stepsPart.data.ai = arr.findIndex(x => x.type === 'astro');
            if (view() && arr.length && !this._appendRows(arr) && Date.now() - lastR > 250) { lastR = Date.now(); this._renderKeep(); }   // lista rośnie wiersz po wierszu (płynnie); pełny render tylko gdy tabeli jeszcze nie ma
            setTimeout(tick, Math.max(gap, took));   // przerwa ≥ czas porcji: ~50 % obciążenia zamiast ~90 % przy ciężkim koncie
        };
        setTimeout(tick, 0); return null;
    },
    //   bez przerysowywania całej karty. Zwraca false, gdy trzeba zrobić pełny render.
    _appendRows: function(arr) {
        try {
            const b = this.el && this.el.querySelector('#am-body'), tb = b && b.querySelector('.am-rk-t table'); if (!tb) return false;
            const have = tb.querySelectorAll('tr.am-row').length; if (!have) return false;
            const st = this._st, o = this.opts(), f = this._filters(), cfg = App.Storage.get(this.CFG_KEY, {}) || {}; let html = '';
            if (this.tab === 'rank') {
                const list = arr.filter(x => isFinite(x.days)), shown = list.filter(x => f.types[x.type] && (!f.planet || x.p === f.planet || x.type === 'plasma' || x.type === 'astro'));
                if (shown.length <= have) return true;
                this._aff = this._affordMap(list.filter(x => f.types[x.type]), true);
                html = shown.slice(have).map((x, k) => this._row(x, have + k, false)).join('');
            } else if (this.tab === 'steps') {
                if (cfg.stepsToAstro) return false;
                const N = this.STEP_NS.indexOf(cfg.stepsN) >= 0 ? cfg.stepsN : 10, steps = arr.slice(0, N); if (steps.length <= have) return true;
                this._aff = this._affordMap(steps, true); const p0 = this.calc.prodValue(st, o.val), si = Math.min(this.stepSel || 0, steps.length - 1);
                const planBtn = x => { if (x.type !== 'astro' || !x.st) return ''; this._plans.push({ c: x, st: x.st }); return '<span class="am-planbtn" data-plan="' + (this._plans.length - 1) + '" title="Co zbudować na nowej planecie">🪐 plan</span>'; };
                html = steps.slice(have).map((x, k) => this._stepRowHtml(x, have + k, si, p0, planBtn)).join('');
            } else return false;
            if (html) tb.insertAdjacentHTML('beforeend', html.split('<tr class="am-row').join('<tr class="am-row am-new'));
            return true;
        } catch (e) { return false; }
    },
    _renderKeep: function() {
        const b = this.el && this.el.querySelector('#am-body'); if (!b) return;
        if (document.activeElement && b.contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)) return;
        const sc = [b.scrollTop].concat(Array.from(b.querySelectorAll('div')).filter(d => d.scrollHeight > d.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(d).overflowY)).map(d => d.scrollTop)), n = sc.length;
        this.render(); const b2 = this.el.querySelector('#am-body'); if (!b2) return; b2.scrollTop = sc[0];
        Array.from(b2.querySelectorAll('div')).filter(d => d.scrollHeight > d.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(d).overflowY)).forEach((d, i) => { if (i + 1 < n) d.scrollTop = sc[i + 1]; });
    },
    _astroLater: function(st, o, long) {
        const a = this.calc.rank(st, o).find(x => x.type === 'astro'); if (!a) return 'Brak kroku Astrofizyki do policzenia.';
        this._plans = this._plans || []; this._plans.push({ c: a, st: st }); const pi = this._plans.length - 1;
        const worst = long.reduce((m, x) => Math.max(m, isFinite(x.days) ? x.days : 0), 0);
        const D = this._deep && this._deep.sig === (this._stepsCache && this._stepsCache.sig) ? this._deep : null;
        let h = 'W pierwszych ' + long.length + ' krokach' + (long.timeout ? ' (limit czasu liczenia)' : '') + ' Astrofizyka się nie opłaca — inne kroki mają krótszy zwrot (najdłuższy na liście: ' + this.fmtDays(worst) + ').'
            + '<br>Gdyby zrobić ją <b>teraz</b>: <b>' + this._esc(this.name(a)) + ' ' + a.from + '→' + a.to + '</b> — koszt ' + this.fmt(a.costV) + ', +' + this.fmt(a.gainH * 24) + ' / dobę, zwrot <b style="color:' + this.dayColor(a.days) + '">' + this.fmtDays(a.days) + '</b>.'
            + '<span class="am-planbtn" data-plan="' + pi + '" title="Co zbudować na nowej planecie">🪐 plan</span>';
        if (D && D.found) h += '<br>➜ Wejdzie jako <b>krok nr ' + D.found.n + '</b> — po wydaniu <b>' + this.fmt(D.found.cumCostV) + '</b>, czyli ok. <b>' + this.fmtDays(D.found.tDays) + '</b> całej produkcji konta; wtedy: koszt ' + this.fmt(D.found.costV) + ', zwrot ' + this.fmtDays(D.found.days) + '.'
            + (D.found.st ? (this._plans.push({ c: D.found, st: D.found.st }), '<span class="am-planbtn" data-plan="' + (this._plans.length - 1) + '">🪐 plan wtedy</span>') : '');
        else if (D && D.done) h += '<br>Nie pojawiła się także w ' + D.n + ' krokach' + (D.timeout ? ' (limit czasu)' : '') + '.';
        else if (D && D.running) h += '<br><span id="am-deep-st">⏳ szukam dalej… krok ' + D.n + '</span>';
        else h += '<br><span class="am-planbtn" data-deep="1" style="margin-left:0" title="Liczy dalsze kroki w tle (do 1000 kroków / 90 s), aż Astrofizyka będzie najlepsza">🔍 kiedy? szukaj dalej (do 1000 kroków)</span>';
        return h;
    },
    _deepSearch: function() {
        const C = this._stepsCache; if (!C || !C.data || !C.data.long || !C.data.long.last) return;
        const o = this.opts(), f = this._filters(), flt = x => !!f.types[x.type] || x.type === 'astro', L = C.data.long;
        const D = this._deep = { sig: C.sig, running: true, n: L.length, cur: L.last, cum: L.cum, tD: L.tD, t0: Date.now() };
        const tick = () => {
            if (this._deep !== D || !this.isOpen()) return;
            const part = this.calc.steps(D.cur, o, 1000, flt, x => x.type === 'astro', 200, { cum: D.cum, tD: D.tD });
            D.cur = part.last; D.cum = part.cum; D.tD = part.tD;
            const ai = part.findIndex(x => x.type === 'astro');
            if (ai >= 0) { D.found = Object.assign({}, part[ai], { n: D.n + ai + 1 }); D.n += ai + 1; D.running = false; D.done = true; this.render(); return; }
            D.n += part.length;
            if (!part.length || D.n >= 1000 || Date.now() - D.t0 > 90000) { D.running = false; D.done = true; D.timeout = Date.now() - D.t0 > 90000; this.render(); return; }
            const el = this.el && this.el.querySelector('#am-deep-st'); if (el) el.textContent = '⏳ szukam dalej… krok ' + D.n;
            setTimeout(tick, 20);
        };
        this.render(); setTimeout(tick, 30);
    },
    _stepRowHtml: function(x, i, si, p0, planBtn) {
        return '<tr class="am-row' + (i === si ? ' sel' : '') + '" data-si="' + i + '" data-key="' + this._esc(x.key) + '"><td class="num">' + (i + 1) + '</td><td class="am-actc">' + planBtn(x) + this._goalBtn(x) + '</td><td>' + this._kindChip(x) + '</td><td style="color:#dce9f6">' + this._affHtml(x) + this._esc(this.name(x)) + (x.flags.indexOf('energy') >= 0 ? ' ⚡' : '') + '</td><td>' + this._pcell(x) + '</td><td class="num">' + x.from + '→' + (x.to || x.from + 1) + '</td><td class="num">' + this.fmt(x.costV) + '</td><td class="num" style="color:' + this.dayColor(x.days) + '">' + this.fmtDays(x.days) + '</td><td class="num">' + this.fmt(x.cumCostV) + '</td><td class="num">' + this.fmtDays(x.tDays) + '</td><td class="num">' + this.fmt(x.prodAfter * 24) + ' <span class="am-up">(+' + ((x.prodAfter / p0 - 1) * 100).toFixed(2).replace('.', ',') + '%)</span></td></tr>';
    },
    renderSteps: function(st, o) {
        const cfg = App.Storage.get(this.CFG_KEY, {}) || {}, f = this._filters(), toAstro = !!cfg.stepsToAstro, N = this.STEP_NS.indexOf(cfg.stepsN) >= 0 ? cfg.stepsN : 10;
        const flt = x => !!f.types[x.type] || x.type === 'astro';
        const chips = '<span class="am-chips" style="margin:0 0 0 auto">' + this.STEP_NS.map(k => '<span class="am-chip' + (k === N ? ' on' : '') + '" data-stepsn="' + k + '">' + k + '</span>').join('') + '</span>';
        const D = this._stepsData(st, o, N, flt);
        if (!D) return this._warnHtml(st) + '<div class="am-sec"><div class="am-sec-t">Kolejne kroki' + chips + '</div><div class="am-hint">⏳ liczę ' + N + ' kroków (każdy krok = pełne przeliczenie konta)…</div></div>';
        const long = D.long, ai = D.ai;
        const steps = toAstro && ai >= 0 ? long.slice(0, Math.max(ai + 1, Math.min(N, long.length))) : long.slice(0, N);
        this._aff = this._affordMap(steps, true);   // [55.013] stać Cię? (kolejka)
        const p0 = this.calc.prodValue(st, o.val);
        this._plans = [];
        const planBtn = x => { if (x.type !== 'astro' || !x.st) return ''; this._plans.push({ c: x, st: x.st }); return '<span class="am-planbtn" data-plan="' + (this._plans.length - 1) + '" title="Co zbudować na nowej planecie">🪐 plan</span>'; };
        let h = this._warnHtml(st);
        {
            const a = ai >= 0 ? long[ai] : null;
            h += '<div class="am-sec"><div class="am-sec-t">Kiedy Astrofizyka (nowa planeta)</div><div class="am-next">'
               + (a ? '<b>' + this._esc(this.name(a)) + ' ' + a.from + '→' + a.to + '</b> wejdzie jako <b>krok nr ' + (ai + 1) + '</b> — po wydaniu <b>' + this.fmt(a.cumCostV) + '</b> (łącznie z nią), czyli ok. <b>' + this.fmtDays(a.tDays) + '</b> całej produkcji konta'
                    + ' (kopalnie' + (st.expe ? ' + ekspedycje' : '') + ', rosnącej po każdym kroku). Sam krok: koszt ' + this.fmt(a.costV) + ', +' + this.fmt(a.gainH * 24) + ' / dobę, zwrot ' + this.fmtDays(a.days) + '.' + planBtn(a)
                  : (D.partial ? '⏳ liczę kolejne kroki — Astrofizyka jeszcze się nie pojawiła…' : st.astro > 0 ? this._astroLater(st, o, long) : 'Brak poziomu Astrofizyki w pamięci — otwórz stronę Badania, żeby skrypt go odczytał.'))
               + '</div><label style="display:flex; gap:6px; align-items:center; margin-top:6px; cursor:pointer"><input type="checkbox" id="am-steps-astro"' + (toAstro ? ' checked' : '') + (a ? '' : ' disabled') + '> pokaż listę kroków co najmniej do Astrofizyki' + (a ? ' (' + (ai + 1) + ')' : ' — dostępne, gdy Astrofizyka jest w liście; dalej szukaj przyciskiem 🔍 powyżej') + '</label></div>';
        }
        h += '<div class="am-sec"><div class="am-sec-t">' + steps.length + ' kolejnych kroków' + (D.partial ? ' <span style="font-weight:500;text-transform:none;letter-spacing:0;color:#5d7188">⏳ liczę dalej…</span>' : '') + (steps.length > N ? ' — aż do Astrofizyki' : '') + chips + '</div>';
        if (!steps.length) return h + '<div class="am-hint">Brak kroków do policzenia.</div></div>';
        const si = Math.min(this.stepSel || 0, steps.length - 1);   // [v54.993] wybrany krok → panel boczny
        h += '<div class="am-rk"><div class="am-rk-t"><div style="max-height:' + (steps.length > 12 ? '52vh' : 'none') + '; overflow:auto"><table><tr><th class="num">#</th><th></th><th>Typ</th><th>Element</th><th>Planeta</th><th class="num">Poziom</th><th class="num">Koszt</th><th class="num">Zwrot</th><th class="num">Suma kosztów</th><th class="num">Czas (dni)</th><th class="num">Produkcja / dobę</th></tr>'
           + steps.map((x, i) => this._stepRowHtml(x, i, si, p0, planBtn)).join('')
           + '</table></div>' + this._txSummaryHtml(steps) + '</div>' + this._stepSideHtml(steps[si], si, p0, this._stepEff(st, o, steps, si)) + '</div><div class="am-hint" style="margin-top:6px">' + this._prodSplitHtml(st, o.val, p0) + ' „Czas” = ile dni całej produkcji konta trzeba odłożyć na kroki 1…n. Ten sam element może pojawić się kilka razy (kolejne poziomy). Po Astrofizyce kolejne kroki mogą dotyczyć „[nowa 1]” — to nowa planeta. Filtry typów z zakładki Ranking obowiązują też tutaj.</div></div>';
        return h;
    },
    renderDeps: function(st, o, list) {
        const sel = list.find(x => x.key === this.selKey) || list.filter(x => isFinite(x.days))[0];
        if (!sel) return '<div class="am-hint">Wybierz wiersz w Rankingu.</div>';
        this.selKey = sel.key;
        const deps = this.calc.deps(st, sel, o), better = deps.filter(d => d.delta < 0).slice(0, 10), worse = deps.filter(d => d.delta > 0).slice(-5).reverse();
        const P = st.planets[sel.p], K = (r) => P ? this.calc.K(st, sel.p, r) : 0;
        const pct = v => (v * 100).toFixed(2).replace('.', ',') + '%';
        let h = '<div class="am-sec"><div class="am-sec-t">' + this._kindChip(sel) + ' ' + this._esc(this.name(sel)) + ' ' + sel.from + '→' + (sel.to || sel.from + 1) + ' · ' + this._esc(sel.p || 'konto') + '</div>'
            + '<div class="am-next">Koszt <b>' + this.fmt(sel.costV) + '</b> (M ' + this.fmt(sel.cost.m) + ' · K ' + this.fmt(sel.cost.c) + ' · D ' + this.fmt(sel.cost.d) + '), przyrost <b>+' + this.fmt(sel.gainH * 24) + '</b> / dobę, zwrot <b>' + this.fmtDays(sel.days) + '</b>.<div class="am-hint" style="margin-top:4px">' + this._esc(this.explain(sel)) + '</div></div>';
        if (P) h += '<table style="margin-top:8px"><tr><th>Planeta ' + this._esc(sel.p) + '</th><th class="num">Metal</th><th class="num">Kryształ</th><th class="num">Deuter</th></tr>'
            + '<tr><td>Baza kopalń / h</td>' + this.RES.map(r => '<td class="num">' + this.fmt(P.base[r]) + '</td>').join('') + '</tr>'
            + '<tr><td>Budynki FŻ (lokalnie)</td>' + this.RES.map(r => '<td class="num">' + pct(P.local[r]) + '</td>').join('') + '</tr>'
            + '<tr><td>Badania FŻ (konto)</td>' + this.RES.map(r => '<td class="num">' + pct(this.calc.techTotal(st, r)) + '</td>').join('') + '</tr>'
            + '<tr><td>Plazma (konto)</td>' + this.RES.map(r => '<td class="num">' + pct(st.plasma.pct[r]) + '</td>').join('') + '</tr>'
            + '<tr><td>Reszta (oficerowie, klasa, pełzacze, przedmioty)</td>' + this.RES.map(r => '<td class="num">' + pct(P.other[r]) + '</td>').join('') + '</tr>'
            + (P.item && (P.item.m || P.item.c || P.item.d) ? '<tr><td>&nbsp;&nbsp;w tym przedmioty' + (st.noItems ? ' (pominięte)' : '') + '</td>' + this.RES.map(r => '<td class="num">' + pct(P.item[r]) + '</td>').join('') + '</tr>' : '')
            + (P.offi && (P.offi.m || P.offi.c || P.offi.d) ? '<tr><td>&nbsp;&nbsp;w tym oficerowie' + (st.noOffi ? ' (pominięci)' : '') + '</td>' + this.RES.map(r => '<td class="num">' + pct(P.offi[r]) + '</td>').join('') + '</tr>' : '')
            + '<tr><td style="color:#dce9f6">Mnożnik K</td>' + this.RES.map(r => '<td class="num" style="color:#dce9f6">×' + K(r).toFixed(3).replace('.', ',') + '</td>').join('') + '</tr></table>';
        if (st.expe && (sel.type === 'etech' || sel.type === 'astro')) {
            const E = st.expe, pc = v => (v * 100).toFixed(2).replace('.', ',') + '%', val = o.val;
            h += '<table style="margin-top:8px"><tr><th>Ekspedycje</th><th class="num">Teraz</th></tr>'
               + '<tr><td>Ekspedycji / dobę · sloty</td><td class="num">' + E.n.toFixed(1).replace('.', ',') + ' · ' + E.slots0 + '</td></tr>'
               + '<tr><td>Bonus FŻ za surowce · statki</td><td class="num">' + pc(E.bR) + ' · ' + pc(E.bS) + '</td></tr>'
               + '<tr><td>Wartość / dobę (z bonusami)</td><td class="num" style="color:#dce9f6">' + this.fmt(this.calc.expeValue(st, val)) + '</td></tr></table>';
        }
        h += '</div>';
        const dRow = d => '<tr class="am-row" data-key="' + this._esc(d.key) + '"><td>' + this._kindChip(d) + '</td><td style="color:#dce9f6">' + this._esc(this.name(d)) + '</td><td>' + this._esc(d.p || 'konto') + '</td><td class="num">' + d.from + '→' + (d.to || d.from + 1) + '</td><td class="num">' + this.fmtDays(d.before) + '</td><td class="num">' + this.fmtDays(d.after) + '</td><td class="num ' + (d.delta < 0 ? 'am-up' : 'am-down') + '">' + (d.delta < 0 ? '−' : '+') + this.fmtDays(Math.abs(d.delta)) + ' <span style="opacity:.7">(' + (d.delta < 0 ? '−' : '+') + (Math.abs(d.delta) / d.before * 100).toFixed(1).replace('.', ',') + '%)</span></td></tr>';
        const th = '<tr><th>Typ</th><th>Element</th><th>Planeta</th><th class="num">Poziom</th><th class="num">Zwrot teraz</th><th class="num">Po kroku</th><th class="num">Zmiana</th></tr>';
        h += '<div class="am-sec"><div class="am-sec-t">Po tym kroku szybciej zwrócą się</div>' + (better.length ? '<table>' + th + better.map(dRow).join('') + '</table>' : '<div class="am-hint">Ten krok nie przyspiesza zwrotu innych.</div>') + '</div>';
        if (worse.length) h += '<div class="am-sec"><div class="am-sec-t">…a wolniej (konkurencja o ten sam bonus)</div><table>' + th + worse.map(dRow).join('') + '</table></div>';
        return h;
    },
    renderData: function(st) {
        const cfg0 = App.Storage.get(this.CFG_KEY, {}) || {};
        const rs = App.Storage.get(this.RS_KEY, {}) || {}, lft = App.Storage.get(this.LFT_KEY, null), ids = App.Storage.get('ogc_planet_ids', {}) || {};
        const all = Object.keys(Object.assign({}, ids, rs)).filter(c => !/m$/.test(c)).sort();
        const age = ts => { if (!ts) return '<span style="color:#ff9f5a">brak</span>'; const h = (Date.now() - ts) / 3600000; return h < 1 ? 'przed chwilą' : h < 48 ? Math.round(h) + ' h temu' : Math.round(h / 24) + ' d temu'; };
        let h = '<div class="am-sec"><div class="am-sec-t">Skąd brane są dane</div><div class="am-hint">Moduł czyta strony, które sam otwierasz, a przy otwarciu okna (najwyżej co 10 min, do wyłączenia niżej) pobiera poziomy planet z Imperium — to samo co ⟳ w panelu. Źródła: <b>Surowce → Ustawienia surowców</b> (dokładny rozkład produkcji każdej planety — trzeba wejść raz na każdą planetę) i <b>Formy życia → Bonusy</b> (poziomy i bonusy badań FŻ wszystkich planet — jedno wejście). Po rozbudowie wejdź ponownie, żeby odświeżyć.</div></div>';
        h += '<div class="am-sec"><div class="am-sec-t">Planety</div><table><tr><th>Planeta</th><th>Rozkład produkcji</th><th class="num">Kopalnie M/K/D</th><th class="num">Produkcja / h (gra) M · K · D</th><th>Rasa</th><th></th></tr>'
           + all.map(c => { const s = rs[c], P = st.planets[c]; const race = P ? ['—', 'Ludzie', "Rock'tal", 'Mechy', 'Kaelesh'][P.race] || '—' : '';
                const gone = Object.keys(ids).length && !ids[c] && s;   // lista planet bez księżyców jest w tym samym słowniku (klucze z „m”) — nie przeszkadza   // [v54.855] odczyt planety, której nie ma już na liście (porzucona/przeniesiona)
                return '<tr><td style="color:#dce9f6">' + this._esc(c + ' ' + ((s && s.name) || '')) + (gone ? ' <span style="color:#ff9f5a">· brak na liście planet</span>' : '') + '</td><td>' + age(s && s.ts) + '</td><td class="num">' + (s ? (s.lvl['1'] || 0) + ' / ' + (s.lvl['2'] || 0) + ' / ' + (s.lvl['3'] || 0) : '') + '</td><td class="num">' + (s && s.hourly ? this.fmt(s.hourly.m) + ' · ' + this.fmt(s.hourly.c) + ' · ' + this.fmt(s.hourly.d) : '') + '</td><td>' + race + '</td><td>'
                    + (gone ? '<a href="#" data-del="' + this._esc(c) + '">usuń</a>' : '<a href="' + this._esc(this._planetLink(c, 'resourcesettings')) + '">otwórz ↗</a>') + '</td></tr>'; }).join('')
           + '</table></div>';
        {   // [v54.858] Lotnik: planeta mobilna
            const mob = cfg0.mobile || '', pls = Object.keys(st.planets).filter(p => !st.planets[p].synthetic).sort();
            h += '<div class="am-sec"><div class="am-sec-t">Gra flotą (lotnik) — planeta mobilna</div><select id="am-mobile" style="width:100%">'
               + '<option value=""' + (mob === '' ? ' selected' : '') + '>brak — każda planeta jest rozbudowywana</option>'
               + '<option value="new"' + (mob === 'new' ? ' selected' : '') + '>kolejna nowa planeta będzie mobilna (Astrofizyka liczona dla następnej)</option>'
               + pls.map(p => '<option value="' + this._esc(p) + '"' + (mob === p ? ' selected' : '') + '>istniejąca: ' + this._esc(p + ' ' + (st.planets[p].name || '')) + ' (bez kroków rozbudowy)</option>').join('')
               + '</select><div class="am-hint" style="margin-top:4px">Planeta mobilna (do przenoszenia z flotą) nie jest rozbudowywana: nie dostaje kroków w rankingu i nie jest wzorcem nowej planety. Przy „kolejna nowa” pierwsze wolne miejsce z Astrofizyki zajmie planeta mobilna, a krok Astrofizyki (i plan 🪐) dotyczy planety po niej.</div></div>';
        }
        h += '<div class="am-sec"><div class="am-sec-t">Odświeżanie poziomów</div><label style="display:flex; gap:6px; align-items:center; cursor:pointer"><input type="checkbox" id="am-auto-rf"' + (cfg0.autoRefresh !== false ? ' checked' : '') + '> przy otwarciu Amortyzacji pobieraj poziomy wszystkich planet z Imperium (najwyżej co ' + this.AUTO_MIN + ' min)</label>'
           + '<div class="am-hint" style="margin-top:4px">To samo co ⟳ w panelu (eksport konta + strona Imperium) — kopalnie, budynki i badania FŻ każdej planety, bez wchodzenia na nie po kolei. Przycisk ⟳ w nagłówku okna wymusza pobranie od razu. Dokładny rozkład produkcji (oficerowie, przedmioty) nadal z Ustawień surowców.</div></div>';
        h += '<div class="am-sec"><div class="am-sec-t">Cele</div><label style="display:flex; gap:6px; align-items:center; cursor:pointer"><input type="checkbox" id="am-goal-auto"' + (App.Storage.get('ogc_goal_autoremove', true) !== false ? ' checked' : '') + '> usuwaj osiągnięte cele samodzielnie (także gdy budowa / badanie właśnie ruszyło)</label>'
           + '<div class="am-hint" style="margin-top:4px">Wyłączone: osiągnięty cel zostaje na liście z ✅ i przyciskiem „usuń”.</div></div>';
        h += '<div class="am-sec"><div class="am-sec-t">Znaczki zwrotu na stronach gry</div><label style="display:flex; gap:6px; align-items:center; cursor:pointer"><input type="checkbox" id="am-page-badge"' + (cfg0.pageBadge !== false ? ' checked' : '') + '> pokazuj 🏆 1, 2, 3… — co najlepiej podnieść na otwartej planecie i karcie</label>'
           + '<div class="am-hint" style="margin-top:4px">Na stronach Surowce (kopalnie), Budynki FŻ, Badania FŻ i Badania (plazma) — kolejność zwrotu tylko wśród elementów tej planety na tej karcie, do 5 miejsc; w dymku zwrot i miejsce w całym koncie. Sam napis na kafelku, nic nie klika.</div></div>';
        {   // [v54.858] poziomy dociągnięte z innych stron
            const adj = Object.keys(st.planets).filter(p => st.planets[p].adj && st.planets[p].adj.length);
            if (adj.length) h += '<div class="am-sec"><div class="am-sec-t">Poziomy zaktualizowane bez Ustawień surowców</div><div class="am-hint">Nowsze poziomy z Imperium / stron budynków i badań (rozbudowa po ostatnim odczycie): '
                + adj.map(p => this._esc(p) + ': ' + st.planets[p].adj.map(a => this._esc(this.name({ type: a.id === '217' ? 'crawl' : (/^[123]$/.test(a.id) ? 'mine' : (/^1[1-4]2/.test(a.id) ? 'tech' : 'lfb')), id: a.id })) + ' ' + a.from + '→' + a.to).join(', ')).join(' · ')
                + '. Produkcja przeliczona tymi samymi przelicznikami co ranking; dokładny rozkład odświeży wejście w Ustawienia surowców.</div></div>';
        }
        h += '<div class="am-sec"><div class="am-sec-t">Badania FŻ</div><div class="am-hint">Odczyt: ' + age(lft && lft.ts) + ' · badań produkcyjnych: ' + st.tech.length + ' · <a href="index.php?page=ingame&component=lfbonuses">otwórz Bonusy FŻ ↗</a></div></div>';
        const cfg = App.Storage.get(this.CFG_KEY, {}) || {}, amp = cfg.amp || {};
        {   // [v54.855] Ekspedycje
            const ex = this.expeInput(Object.assign({}, cfg, { expeOff: false })), E = st.expe, v = this.val();
            const pct = x => (x * 100).toFixed(2).replace('.', ',') + '%';
            h += '<div class="am-sec"><div class="am-sec-t">Ekspedycje</div>';
            if (!ex) h += '<div class="am-hint">Brak historii ekspedycji — otwórz Wiadomości → Ekspedycje (moduł 🛰️ zbiera raporty sam). Bez niej badania ekspedycyjne i Astrofizyka nie trafią do rankingu.</div>';
            else {
                const resV = ex.res.m * v.m + ex.res.c * v.c + ex.res.d * v.d, shpV = ex.ships.m * v.m + ex.ships.c * v.c + ex.ships.d * v.d;
                h += '<table><tr><td>Okno średniej</td><td class="num">' + (ex.win ? ex.win + ' dni' : 'cała historia (' + ex.days + ' d)') + ' · ' + ex.n.toFixed(1).replace('.', ',') + ' ekspedycji / dobę</td></tr>'
                   + '<tr><td>Surowce / dobę</td><td class="num">M ' + this.fmt(ex.res.m) + ' · K ' + this.fmt(ex.res.c) + ' · D ' + this.fmt(ex.res.d) + ' = <b style="color:#dce9f6">' + this.fmt(resV) + '</b></td></tr>'
                   + '<tr><td>Statki / dobę (złom ' + Math.round(ex.rate * 100) + '%)</td><td class="num">' + this.fmt(shpV) + '</td></tr>'
                   + (E ? '<tr><td>Bonus FŻ: surowce · statki</td><td class="num">' + pct(E.bR) + ' · ' + pct(E.bS) + '</td></tr><tr><td>Badania ekspedycyjne w rankingu</td><td class="num">' + st.etech.length + '</td></tr>' : '')
                   + '<tr><td>Astrofizyka · sloty ekspedycji teraz</td><td class="num">' + ex.astro + ' · <input type="text" inputmode="numeric" id="am-slots" value="' + (cfg.slots || '') + '" placeholder="' + Math.floor(Math.sqrt(ex.astro)) + '" style="width:44px; text-align:right"></td></tr></table>'
                   + '<div class="am-hint" style="margin-top:6px">Sloty: puste = √Astrofizyki. Jeśli masz więcej (klasa Odkrywca, Admirał, przedmioty), wpisz rzeczywistą liczbę — od niej zależy zysk z jednego slotu. Okno średniej ustawiasz w module 🛰️ Ekspedycje.</div>'
                   + '<label style="display:flex; gap:6px; align-items:center; margin-top:6px; cursor:pointer"><input type="checkbox" id="am-expe-off"' + (cfg.expeOff ? ' checked' : '') + '> nie uwzględniaj ekspedycji w rankingu</label>';
            }
            h += '</div>';
        }
        {   // [v54.870] Szacunek planet bez odczytu + Anomalie (Projekt Orion)
            const an = Object.assign({ on: false }, cfg.anom || {}), sp = st.speed || 1;
            h += '<div class="am-sec"><div class="am-sec-t">Planety bez odczytu</div><label style="display:flex; gap:6px; align-items:center; cursor:pointer"><input type="checkbox" id="am-est"' + (cfg.est !== false ? ' checked' : '') + '> szacuj produkcję ze wzorów gry (≈) dla planet bez Ustawień surowców</label>'
               + '<div class="am-hint">Prędkość ekonomii uniwersum: ' + sp + '×. Kopalnie: 30/20/10 · poziom · 1,1^poziom · prędkość, metal i kryształ × bonus pozycji, deuter × (1,44 − 0,004 · Tmax).</div></div>';
            h += '<div class="am-sec"><div class="am-sec-t">Anomalie (Projekt Orion)</div><div class="am-hint">Skaner anomalii, lit i budynki centrum kontroli mają własny moduł — przycisk 🌀 Anomalie na belce panelu. '
               + (an.on ? 'Ich kroki są w rankingu (typ „Anomalie”).' : 'W rankingu są wyłączone (włączysz w module).') + '</div></div>';
        }
        const ampHave = Object.keys(this.LF_AMP).filter(id => Object.keys(st.planets).some(p => { const a = st.planets[p].amp && st.planets[p].amp[id]; return a && a.lvl > 0; }));
        h += '<div class="am-sec"><div class="am-sec-t">Wzmacniacze badań FŻ (% na poziom)</div>' + (ampHave.length ? '<table><tr><th>Budynek</th><th class="num">%/poziom</th><th></th></tr>'
           + ampHave.map(id => { const d = this.LF_AMP[id], v = amp[id] != null ? amp[id] : d.pct; return '<tr><td style="color:#dce9f6">' + this._esc(this.name({ type: 'amp', id: id })) + '</td><td class="num"><input type="text" inputmode="decimal" class="am-amp" data-id="' + id + '" value="' + (v != null ? String(v).replace('.', ',') : '') + '" placeholder="?" style="width:70px; text-align:right"></td><td class="am-hint">' + (d.pct != null ? 'domyślnie ' + String(d.pct).replace('.', ',') + '%' : 'wpisz wartość z opisu budynku w grze — bez niej budynek nie trafi do rankingu') + '</td></tr>'; }).join('')
           + '</table>' : '<div class="am-hint">Nie masz żadnego budynku wzmacniającego badania FŻ (Metropolis, Wysokowydajnościowy Transformator, Masowa Produkcja Chipów, Klonoratorium) — nic tu nie trzeba wpisywać.</div>') + '</div>';
        return h;
    },
    setup: function() {
        try {
            this.injectCss(); this.decorateToolbar();
            // Strony Bonusów FŻ i Ustawień surowców bywają dorysowywane po załadowaniu — patrzymy na DOM do skutku (max 20 s).
            const isRs = this.RS_URL.test(location.href);
            if (isRs) setTimeout(() => this._rsToast(), 6000);
            setTimeout(() => App.Utils.captureGameNames(document), 2000);
            if ((isRs || /component=(lfbonuses|supplies|lfbuildings|lfresearch|facilities)\b/i.test(location.href)) && !this.capture()) {   // lfbonuses: capture() = true dopiero przy odczycie kompletnym
                const mo = new MutationObserver(App.Utils.debounce(() => { if (this.capture()) { mo.disconnect(); if (this.isOpen()) this.render(); } }, 400));
                mo.observe(document.body, { childList: true, subtree: true });
                setTimeout(() => mo.disconnect(), 20000);
            }
            if (/component=orion/i.test(location.href)) { const mo2 = new MutationObserver(App.Utils.debounce(() => { if (document.querySelector('li[data-technology^="40"]')) { this.capture(); } }, 900)); mo2.observe(document.body, { childList: true, subtree: true }); setTimeout(() => this.capture(), 1500); }
            setTimeout(() => this.pageBadges(), 2500); setTimeout(() => this.focusOnPage(), 900); setTimeout(() => { if (!document.querySelector('.ogc-roi-badge')) this.pageBadges(); }, 7000);
        } catch (e) { App.Logger.error('Amort.setup', e); }
    },
    toast: function(text, ok, ms) {      // [v54.869] krótki komunikat na dole ekranu
        try { const el = document.createElement('div'); el.className = 'ogc-rs-toast ogc-toast ' + (ok ? 'ok' : 'bad'); el.textContent = text;
            el.style.cssText = 'position:fixed; left:50%; bottom:18px; transform:translateX(-50%); z-index:var(--ogc-layer-notice,1000002); max-width:min(720px, calc(100vw - 24px));';
            document.body.appendChild(el); setTimeout(() => el.remove(), ms || 6000); } catch (e) { /* komunikat to dodatek */ }
    },
    _rsToast: function() {
        try {
            if (this._rsWhy === 'moon' && !this._rsDone) return;
            const ids = App.Storage.get('ogc_planet_ids', {}) || {}, rs = App.Storage.get(this.RS_KEY, {}) || {};
            const pl = Object.keys(ids).filter(c => !/m$/.test(c)), have = pl.filter(c => rs[c] && rs[c].mine && (rs[c].mine.m > 0 || rs[c].mine.c > 0 || rs[c].mine.d > 0)).length;
            const ok = !!this._rsDone, el = document.createElement('div');
            el.className = 'ogc-rs-toast';
            el.textContent = ok ? '✔ Zwrot: zapisano rozkład produkcji ' + this._rsDone + (!pl.length ? '' : ' — masz ' + have + ' z ' + pl.length + ' planet') + (!pl.length ? '' : have < pl.length ? ' (brakuje: ' + pl.filter(c => !(rs[c] && rs[c].mine)).sort().join(', ') + ')' : ' ✓')
                                : '✖ Zwrot: nie zapisano rozkładu produkcji tej planety — ' + (this._rsWhy || 'tabela nie doczytała się w 6 s') + '.';
            el.style.cssText = 'position:fixed; left:50%; bottom:18px; transform:translateX(-50%); z-index:var(--ogc-layer-notice,1000002); max-width:min(720px, calc(100vw - 24px)); padding:8px 14px; border-radius:8px; font:600 12px/1.4 Arial,sans-serif; box-shadow:0 6px 24px rgba(0,0,0,.7); background:#0b1524; border:1px solid ' + (ok ? '#63e0a1' : '#ff6b7a') + '; color:' + (ok ? '#63e0a1' : '#ff9fa8') + ';';
            document.body.appendChild(el); setTimeout(() => el.remove(), ok ? 6000 : 15000);
        } catch (e) { App.Logger.error('Amort._rsToast', e); }
    },
    // ── [v54.860] 🎯 do celu: krok z rankingu → cel w module Cele (koszt następnego poziomu, z redukcjami jak w rankingu) ──────────
    GOAL_TYPES: { mine: 1, lfb: 1, amp: 1, tech: 1, etech: 1, plasma: 1 },
    _goalKey: function(c) { return c.type + '|' + (c.p || '') + '|' + c.id + '|' + (c.from + 1); },
    _goalHas: function(c) { const k = this._goalKey(c); return (App.Storage.get('ogc_goals', []) || []).some(g => g && g.roi && g.roi.key === k); },
    _goalBtn: function(x) {
        if (!this.GOAL_TYPES[x.type] || (x.to && x.to !== x.from + 1)) return '';
        this._goalItems = this._goalItems || []; this._goalItems.push(x);
        if (this._goalHas(x)) return '<span class="am-goalbtn on" data-goal-off="' + (this._goalItems.length - 1) + '" title="Ten poziom jest w Celach — kliknij, aby go usunąć">✔ cel</span>';   // [55.332] ponowne kliknięcie usuwa cel
        return '<span class="am-goalbtn" data-goal="' + (this._goalItems.length - 1) + '" title="Dodaj ten poziom do Celów (koszt z redukcjami, jak w rankingu)">🎯 cel</span>';
    },
    removeGoal: function(x) {   // [55.332] odwrotność addGoal: usuwa cel dodany z rankingu (po kluczu roi), odświeża listę z zachowaniem przewinięcia
        try { const k = this._goalKey(x), goals = App.Storage.get('ogc_goals', []) || [], rest = goals.filter(g => !(g && g.roi && g.roi.key === k)); if (rest.length === goals.length) return false;
            App.Storage.set('ogc_goals', rest); try { App.UI.renderStats(); } catch (_) { /* panel */ } if (this.isOpen()) this._renderKeep(); return true;
        } catch (e) { App.Logger.error('Amort.removeGoal', e); return false; }
    },
    addGoal: function(x) {
        try {
            if (!this.GOAL_TYPES[x.type] || this._goalHas(x)) return false;
            const cost = x.cost || this.cost(x, this._st || this.model()), to = x.from + 1;
            const preset = x.type === 'mine' ? this.MINES[x.id].key : x.type === 'plasma' ? 'plasma_tech' : String(x.id);
            let goals = App.Storage.get('ogc_goals', []) || [];
            try { const GP = App.GoalPlus; if (GP && GP.supersede) { const r = GP.supersede(goals, { id: x.id, p: x.p || '', lF: x.from, lT: to }); if (r.skip) { GP._toast('Ten poziom jest już objęty większym celem tej pozycji.'); return false; } goals = r.goals; } } catch (_) { /* bez ochrony */ }
            goals.push({ m: Math.round(cost.m || 0), c: Math.round(cost.c || 0), d: Math.round(cost.d || 0), preset: App.Config.costs[preset] ? preset : 'custom', lF: x.from, lT: to, multiplier: 1,
                name: this.name(x) + ' (Poz. ' + x.from + '→' + to + ')' + (x.p ? ' ' + x.p : ''), roi: { key: this._goalKey(x), type: x.type, p: x.p || '', id: String(x.id), to: to } });
            App.Storage.set('ogc_goals', goals);
            try { App.UI.renderStats(); } catch (_) {}
            if (this.isOpen()) this._renderKeep();   // [55.332] zostaje pozycja przewinięcia listy (wcześniej render przewijał na górę i nie dało się szybko zaznaczyć wielu celów)
            return true;
        } catch (e) { App.Logger.error('Amort.addGoal', e); return false; }
    },
    // ── [v54.860] Cel sam się odhacza: obecny poziom (model Zwrotu: Imperium, strony budynków/badań, Ustawienia surowców) ≥ docelowy ──
    RESEARCH_PRESETS: { energy_tech: 1, laser_tech: 1, ion_tech: 1, hyper_tech: 1, plasma_tech: 1, comb_drive: 1, imp_drive: 1, hyper_drive: 1, espionage: 1, computer: 1, armor: 1, weapons: 1, shields: 1, irn: 1, astro: 1, expedition: 1, gravity: 1 },
    _levelOf: function(st, r, rl) {
        const P = st.planets && st.planets[r.p], num = v => (v != null && isFinite(v) ? +v : null);
        if (r.type === 'plasma') { const a = num(st.plasma && st.plasma.lvl), b = num(parseInt(rl.plasma_tech, 10)); return a == null ? b : (b == null ? a : Math.max(a, b)); }
        if (r.type === 'mine') return P && P.lvl ? num(P.lvl[r.id]) : null;
        if (r.type === 'lfb' || r.type === 'amp') { const o = P && ((P.lfb && P.lfb[r.id]) || (P.amp && P.amp[r.id])); return o ? num(o.lvl) : null; }
        if (r.type === 'tech' || r.type === 'etech') { const t = (st[r.type === 'tech' ? 'tech' : 'etech'] || []).find(t => t.p === r.p && String(t.id) === r.id); return t ? num(t.lvl) : null; }
        return null;
    },
    goalLevel: function(g) {      // → obecny poziom albo null (nie wiadomo)
        try {
            if (!g) return null;
            const now = Date.now(); if (!this._gdc || now - this._gdc.t > 20000) this._gdc = { t: now, st: null, rl: App.Storage.get('ogc_research_levels', {}) || {} };
            const C = this._gdc;
            if (g.roi && g.roi.to) { if (!C.st) { try { C.st = this.model(); } catch (_) { C.st = { planets: {} }; } } return this._levelOf(C.st, g.roi, C.rl); }
            // Account snapshot fallback for ordinary, planet-bound level goals (OGLight-style identity).
            if (!g.units && (!g.multiplier || g.multiplier===1) && g.preset!=='custom' && g.lT>(g.lF||0)) {
                const t=this.goalTarget(g), p=App.GoalPlus?.planetOf(g)||g.tile?.p;
                if(t && p && /^(supplies|facilities|lfbuildings|lfresearch)$/.test(t.comp)) {
                    const r=(App.Storage.get('ogc_planet_resources',{})||{})[p];
                    const map=t.comp==='lfbuildings'?r?.acInventory?.speciesBuildings:t.comp==='lfresearch'?r?.acInventory?.speciesResearches:r?.acBuildings;
                    const v=map?.[t.id]; if(v!==null&&v!==undefined&&v!==''&&Number.isInteger(Number(v))&&Number(v)>=0)return Number(v);
                }
            }
            if (this.RESEARCH_PRESETS[g.preset] && g.lT > (g.lF || 0)) {
                let L = parseInt(C.rl[g.preset], 10); const P = App.Features.Passive, ip = ((App.Storage.get('ogc_in_production_v1', null) || {}).items) || {};
                Object.keys(ip).forEach(k => { const it = ip[k]; if (it && it.component === 'research' && it.toLevel > 0 && P && P._ipResolveKey && P._ipResolveKey(it.id) === g.preset) L = Math.max(isFinite(L) ? L : 0, it.toLevel); });      // [v54.869] badanie w toku = surowce wydane
                return isFinite(L) ? L : null;
            }
        } catch (e) { App.Logger.error('Amort.goalLevel', e); }
        return null;
    },
    sweepGoals: function() {
        try {
            if (App.Storage.get('ogc_goal_autoremove', true) === false) return 0;
            let goals = App.Storage.get('ogc_goals', []); if (!Array.isArray(goals) || !goals.length) return 0;
            this._gdc = null;
            const done = goals.filter(g => App.GoalPlus.confirmedDone(g)); if (!done.length) return 0;
            goals = goals.filter(g => !done.includes(g)); App.Storage.set('ogc_goals',goals);
            this.toast('🎯 Cele ukończone: ' + done.map(g => String(g.name || 'cel').replace(/\s*\(Poz\.\s*\d+\s*→\s*\d+\)/,'')).join(', '), true);
            return done.length;
        } catch (e) { App.Logger.error('Amort.sweepGoals', e); return 0; }
    },
    goalDone: function(g) {
 const L = this.goalLevel(g); return L != null && L >= ((g.roi && g.roi.to) || g.lT); },
    // ── [v54.860] Znaczki zwrotu na stronach gry: czołowa 10 rankingu przy kafelkach otwartej planety (sam napis, bez akcji) ──
    //   Surowce → kopalnie, Budynki FŻ → budynki FŻ i wzmacniacze, Badania FŻ → badania FŻ (także ekspedycyjne), Badania → plazma (konto).
    PAGE_TYPES: { supplies: ['mine'], lfbuildings: ['lfb', 'amp'], lfresearch: ['tech', 'etech'], research: ['plasma'] },
    BADGE_MAX: 5,
    pageBadges: function() {
        try {
            document.querySelectorAll('.ogc-roi-badge').forEach(el => el.remove());
            const cfg = App.Storage.get(this.CFG_KEY, {}) || {}; if (cfg.pageBadge === false) return 0;
            const m = /component=(supplies|research|lfbuildings|lfresearch)\b/i.exec(location.href); if (!m) return 0;
            const types = this.PAGE_TYPES[m[1].toLowerCase()];
            const cp = this._curPlanet(document); if (!cp || cp.moon) return 0;
            const st = this.model(); if (!Object.keys(st.planets).length) return 0;
            const all = this.calc.rank(st, this.opts()).filter(x => isFinite(x.days) && this.GOAL_TYPES[x.type]);
            const here = all.filter(x => types.indexOf(x.type) >= 0 && (x.type === 'plasma' || x.p === cp.coords)).slice(0, this.BADGE_MAX);
            let n = 0;
            here.forEach((x, i) => {
                const li = document.querySelector('li[data-technology="' + x.id + '"]'); if (!li) return;
                if (getComputedStyle(li).position === 'static') li.style.position = 'relative';
                const g = all.indexOf(x) + 1, b = document.createElement('span'); b.className = 'ogc-roi-badge';
                b.textContent = i === 0 ? '🏆 1' : String(i + 1);
                b.title = (x.type === 'plasma' ? 'Na koncie' : 'Na tej planecie') + ': miejsce ' + (i + 1) + ' do podniesienia (poz. ' + x.from + '→' + (x.from + 1) + ') · zwrot ' + this.fmtDays(x.days) + ' · w całym koncie: miejsce ' + g + ' (Multitool → Zwrot)';
                const col = i === 0 ? '#f2c14e' : '#63e0a1';
                b.style.cssText = 'position:absolute; top:1px; right:1px; z-index:5; min-width:14px; text-align:center; padding:0 4px; border-radius:6px; font:700 10px/14px Arial,sans-serif; background:rgba(6,12,22,.85); border:1px solid ' + col + '; color:' + col + ';';
                li.appendChild(b); n++;
            });
            return n;
        } catch (e) { App.Logger.error('Amort.pageBadges', e); return 0; }
    }
};

