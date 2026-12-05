App.Features.Diagnostics = {
    KEY: 'ogc_diag_v1', MAX_BYTES: 1400000, MAX_LOG: 700, MAX_NET: 300, MAX_VARIANTS: 3, MAX_SKELETON: 260,
    _s: null, _on: false, _started: false, _snapThisLoad: false, _usedCache: null, _fmo: null, _fmoTimer: null, _lastFleet: null, _saveTimer: null, _lastCap: {}, _lastQ: null, _lastQn: 0, _obs: null, _mo: null, _moTimer: null, _handlers: null,
    _clean: function(s) {
        return String(s || '')
            .replace(/<script[\s\S]*?<\/script>/gi, '<script>…</script>')
            .replace(/data-tooltip-title="[^"]*"/g, 'data-tooltip-title="…"')
            .replace(/(token=)[0-9a-f]+/gi, '$1X').replace(/\b[0-9a-f]{32,}\b/gi, 'HEX')
            .replace(/\s+/g, ' ').trim();
    },
    // Końcowe czyszczenie CAŁEGO pliku: tokeny, długie ciągi hex (np. identyfikatory przedmiotów), adresy e-mail, nazwa gracza.
    _scrub: function(s) {
        s = String(s).replace(/(token=)[0-9a-f]+/gi, '$1X').replace(/\b[0-9a-f]{32,}\b/gi, 'HEX').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<EMAIL>');
        try {
            const pn = (document.querySelector('meta[name="ogame-player-name"]') || {}).content;
            if (pn && pn.length > 2) s = s.split(pn).join('<GRACZ>');
        } catch (_) {}
        return s;
    },
    //   (u użytkownika historia ekspedycji sama zajmuje ~3,5 mln). Bufor nagrywania ma więc limit dopasowany do wolnego miejsca,
    //   żeby nie doprowadzić do przekroczenia limitu (wtedy przestałyby się zapisywać WSZYSTKIE dane skryptu).
    QUOTA: 5000000,
    _usedOthers: function() {
        const now = Date.now(); if (this._usedCache && now - this._usedCache.t < 30000) return this._usedCache.v;
        let used = 0, biggest = { k: '', n: 0 };
        try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === this.KEY) continue; const n = k.length + (localStorage.getItem(k) || '').length; used += n; if (n > biggest.n) biggest = { k: k, n: n }; } } catch (_) {}
        this._usedCache = { t: now, v: used, biggest: biggest }; return used;
    },
    _cap: function() { const free = this.QUOTA - this._usedOthers() - 400000; return Math.max(200000, Math.min(this.MAX_BYTES, free)); },
    isOn: function() { return App.Storage.getBool('ogc_diag_rec', false); },
    _load: function() {
        if (this._s) return this._s;
        try { const raw = localStorage.getItem(this.KEY); if (raw) { const o = JSON.parse(raw); if (o && o.v === 1) { this._s = o; return o; } } } catch (_) {}
        this._s = { v: 1, since: new Date().toISOString(), log: [], pages: {}, net: [], gameReq: [], samples: {} };
        return this._s;
    },
    _dirty: function() { if (this._saveTimer) return; this._saveTimer = setTimeout(() => { this._saveTimer = null; this._save(); }, 3000); },
    _size: function() { try { return JSON.stringify(this._s).length; } catch (_) { return 0; } },
    _trim: function(json, max) {
        // Twardy limit rozmiaru — idzie DO SKUTKU (szacujemy rozmiar usuwanych kawałków zamiast serializować od nowa):
        //   1) najstarsze wpisy osi czasu i sieci, 2) starsze warianty stron (zostaje najnowszy każdej), 3) całe najstarsze strony.
        const s = this._s, MAX = max || this.MAX_BYTES; let total = json.length;
        const szOf = (o) => { try { return JSON.stringify(o).length + 1; } catch (_) { return 0; } };
        const cut = (arr, keep) => { while (total > MAX && arr.length > keep) { const removed = arr.splice(0, Math.max(1, Math.ceil(arr.length * 0.25))); total -= szOf(removed); } };
        cut(s.log, 150); cut(s.net, 60); cut(s.gameReq, 60);
        while (total > MAX) {
            let victim = null;
            Object.keys(s.pages).forEach(k => { const p = s.pages[k]; if (p.variants.length > 1 && (victim === null || p.variants[0].t < s.pages[victim].variants[0].t)) victim = k; });
            if (victim === null) break;
            total -= szOf(s.pages[victim].variants.shift());
        }
        while (total > MAX) {
            let oldest = null;
            Object.keys(s.pages).forEach(k => { const v = s.pages[k].variants[0]; if (v && (oldest === null || v.t < s.pages[oldest].variants[0].t)) oldest = k; });
            if (oldest === null) break;
            total -= szOf(s.pages[oldest]); delete s.pages[oldest];
        }
        if (total > MAX) { s.samples = {}; cut(s.log, 20); cut(s.net, 10); cut(s.gameReq, 10); }
        let out = JSON.stringify(s);
        if (out.length > MAX && !this._trimmingAgain) { this._trimmingAgain = true; try { out = this._trim(out, Math.floor(MAX * 0.8)); } finally { this._trimmingAgain = false; } }   // szacunek był zaniżony — dociśnij
        return out;
    },
    _save: function() {
        if (!this._s) return;
        let json;
        try {
            json = JSON.stringify(this._s);
            const cap = this._cap();
            if (json.length > cap) json = this._trim(json, cap);
            this._s.lastSave = Date.now();
            localStorage.setItem(this.KEY, json);
        } catch (e) {
            // Przekroczony limit przeglądarki mimo przycięcia: awaryjnie zmniejsz bufor o połowę i spróbuj ponownie.
            try { json = this._trim(JSON.stringify(this._s), Math.floor(this.MAX_BYTES / 2)); localStorage.setItem(this.KEY, json); } catch (e2) { try { App.Logger.warn('Diagnostics._save', e2); } catch (_) {} }
        }
    },
    log: function(k, d) {
        if (!this._on) return;
        try {
            const s = this._load();
            let dd = d; if (typeof dd === 'string') dd = dd.slice(0, 300); else if (dd && typeof dd === 'object') { try { dd = JSON.parse(this._scrub(JSON.stringify(dd).slice(0, 800))); } catch (_) { dd = String(dd).slice(0, 300); } }
            s.log.push({ t: new Date().toISOString(), k: k, d: dd });
            if (s.log.length > this.MAX_LOG) s.log.splice(0, s.log.length - this.MAX_LOG);
            this._dirty();
        } catch (_) {}
    },
    net: function(o) {
        if (!this._on) return;
        try { const s = this._load(); s.net.push(Object.assign({ t: new Date().toISOString() }, o)); if (s.net.length > this.MAX_NET) s.net.splice(0, s.net.length - this.MAX_NET); this._dirty(); } catch (_) {}
    },
    _path: function(u) { try { const x = new URL(u, location.href); return this._scrub(x.origin === location.origin ? (x.pathname.replace(/^.*\//, '') + x.search) : (x.origin + x.pathname)).slice(0, 220); } catch (_) { return String(u).slice(0, 160); } },
    // Owijka fetch: przy wyłączonym nagrywaniu zachowuje się DOKŁADNIE jak zwykły fetch.
    fetch: function(label, url, opts) {
        if (!this._on) return fetch(url, opts);
        const t0 = performance.now(), self = this;
        return fetch(url, opts).then(r => { self.net({ k: 'fetch', l: label, u: self._path(url), st: r.status, ok: r.ok, ms: Math.round(performance.now() - t0) }); return r; },
            e => { self.net({ k: 'fetch', l: label, u: self._path(url), err: String((e && e.message) || e).slice(0, 120), ms: Math.round(performance.now() - t0) }); throw e; });
    },
    gm: function(label, details) {
        if (!this._on) return GM_xmlhttpRequest(details);
        const t0 = performance.now(), self = this, onload = details.onload, onerror = details.onerror;
        return GM_xmlhttpRequest(Object.assign({}, details, {
            onload: function(r) { self.net({ k: 'gm', l: label, u: self._path(details.url), st: r && r.status, bytes: r && r.responseText ? r.responseText.length : 0, ms: Math.round(performance.now() - t0) }); if (onload) onload.apply(this, arguments); },
            onerror: function(e) { self.net({ k: 'gm', l: label, u: self._path(details.url), err: 'onerror', ms: Math.round(performance.now() - t0) }); if (onerror) onerror.apply(this, arguments); }
        }));
    },
    // ---------- zrzut struktury strony ----------
    _skeleton: function(root) {
        const lines = []; const SKIP = { SCRIPT: 1, STYLE: 1, LINK: 1, META: 1, NOSCRIPT: 1, SVG: 1, PATH: 1, IMG: 1, BR: 1 };
        const q = [{ el: root, d: 0 }]; let h = 5381;
        while (q.length && lines.length < this.MAX_SKELETON) {
            const { el, d } = q.shift();
            const kids = Array.from(el.children).filter(c => !SKIP[c.tagName.toUpperCase()]);
            const cls = (el.getAttribute && el.getAttribute('class') || '').split(/\s+/).filter(c => c && !/^\d/.test(c)).slice(0, 3).join('.');
            const line = '  '.repeat(d) + el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (cls ? '.' + cls : '') + '[' + kids.length + ']';
            lines.push(line); for (let i = 0; i < line.length; i++) h = ((h << 5) + h + line.charCodeAt(i)) | 0;
            if (d < 6) kids.slice(0, 12).forEach(c => q.push({ el: c, d: d + 1 }));
        }
        return { lines: lines, hash: (h >>> 0).toString(16) };
    },
    //   klasa przycisku „Wyślij flotę" oraz proste wartości z fleetDispatcher (obiekt gry). Tylko ODCZYT; służy do zaprojektowania
    //   zapisu zużycia paliwa ekspedycji w chwili wysłania floty (dziś ta strona w nagraniach kończyła się na kroku 1).
    _fleetState: function() {
        try {
            const txt = (id) => { const e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) : null; };
            const val = (id) => { const e = document.getElementById(id); return e ? (e.value !== undefined ? String(e.value).slice(0, 20) : null) : null; };
            const step = ['fleet1', 'fleet2', 'fleet3'].find(id => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none'; }) || null;
            const m = document.querySelector('input[name="mission"]');
            const fd = (typeof unsafeWindow !== 'undefined' ? unsafeWindow : window).fleetDispatcher; const prim = {};
            if (fd && typeof fd === 'object') { let n = 0; Object.keys(fd).forEach(k => { const v = fd[k]; if (n < 14 && (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length < 40))) { prim[k] = v; n++; } });
                if (Array.isArray(fd.shipsToSend)) prim._wysylane = fd.shipsToSend.length + ' typow'; }
            return { krok: step, misja: m ? m.value : null, nazwa: txt('missionName'), zuzycie: txt('consumption'), czas: txt('duration'), ladownosc: txt('storage'), predkosc: val('speed'), ekspedycja: val('expeditiontime'),
                wyslij: (document.getElementById('sendFleet') || {}).className || null, fd: fd ? prim : null };
        } catch (e) { return { blad: String((e && e.message) || e).slice(0, 80) }; }
    },
    _fleetProbe: function(reason, extra) {
        try {
            if (!this._on || !document.getElementById('fleetdispatchcomponent')) return;
            const st = this._fleetState(); const key = JSON.stringify(st);
            if (reason !== 'click' && key === this._lastFleet) return;     // zmiany bez nowych informacji pomijamy
            this._lastFleet = key; this.log(reason === 'click' ? 'fleet-click' : 'fleet', Object.assign({ why: reason }, extra || {}, st));
        } catch (_) {}
    },
    capture: function(reason, store) {
        const clean = this._clean.bind(this);
        const q = new URLSearchParams(location.search), comp = q.get('component') || '', page = q.get('page') || '';
        const meta = (n) => (document.querySelector('meta[name="' + n + '"]') || {}).content || null;
        const root = document.getElementById('middle') || document.getElementById('contentWrapper') || document.body;
        const sk = this._skeleton(root);
        const num = (el, sel, attr) => { const e = el.querySelector(sel); return e ? (e.getAttribute(attr || 'data-value') || (e.textContent || '').trim()) : null; };
        const techList = Array.from(document.querySelectorAll('li[data-technology]')).slice(0, 120).map(li => ({
            id: li.getAttribute('data-technology'), st: li.getAttribute('data-status'), lv: num(li, '.level'), tg: num(li, '.targetlevel'), am: num(li, '.amount'), ta: num(li, '.targetamount'),
            s: li.getAttribute('data-start'), e: li.getAttribute('data-end'), tot: li.getAttribute('data-total'), sh: li.getAttribute('data-shipyard') }));
        const resources = {}; ['metal', 'crystal', 'deuterium', 'energy', 'darkmatter', 'population', 'food'].forEach(n => { const e = document.getElementById('resources_' + n); if (e) resources[n] = e.getAttribute('data-raw') || (e.textContent || '').trim(); });
        const planets = Array.from(document.querySelectorAll('.smallplanet')).slice(0, 40).map(p => ({ id: p.id, k: ((p.querySelector('.planet-koords') || {}).textContent || '').trim() }));
        const vars = {}; Array.from(document.scripts).filter(s => !s.src).forEach(s => { const t = s.textContent || ''; if (t.length > 300000 || t.indexOf('App.Features.Diagnostics') >= 0) return;   /* pomiń własny kod skryptu (część menedżerów wstrzykuje go jako <script>) */ ['shipsOnPlanet', 'currentPlanet'].forEach(n => { const i = t.search(new RegExp('var\\s+' + n + '\\s*=')); if (i >= 0 && !vars[n]) vars[n] = clean(t.slice(i, i + 2500)); }); });
        const special = {};
        if (comp === 'empire' || document.getElementById('empire')) special.imperiumWToku = Array.from(document.querySelectorAll('#empire div, #empire span')).filter(e => e.children.length < 6 && (/^\s*\d+\s*\(\s*\d+\s*\)/.test(e.textContent) || e.classList.contains('active'))).map(e => ({ klasa: e.className, tekst: clean(e.textContent).slice(0, 40), html: clean(e.outerHTML).slice(0, 300) })).slice(0, 40);
        if (document.querySelector('.messagesHolder, .msg, .mainTabs')) {   // [v54.848] zakładki i znaczniki .rawMessageData (czytnik ekspedycji)
            const raws = Array.from(document.querySelectorAll('.rawMessageData')), types = {};
            raws.forEach(r => { const t = r.getAttribute('data-raw-messagetype') || '?'; types[t] = (types[t] || 0) + 1; });
            const firstRaw = raws[0];
            special.wiadomosci = {
                tabs: Array.from(document.querySelectorAll('.mainTabs > *, .innerTabItem, [data-subtab-id]')).slice(0, 40).map(e => clean((e.id ? '#' + e.id : '') + ' ' + (e.className && e.className.baseVal === undefined ? e.className : '') + ' sub=' + (e.getAttribute('data-subtab-id') || '') + ' ' + (e.textContent || '')).slice(0, 110)),
                liczba: document.querySelectorAll('.msg').length, rawTypy: types,
                probka: clean((document.querySelector('.msg') || { outerHTML: '' }).outerHTML).slice(0, 1500),
                probkaRaw: firstRaw ? clean(firstRaw.outerHTML).slice(0, 1200) : '', probkaRawWiadomosc: firstRaw && firstRaw.closest('.msg') ? clean(firstRaw.closest('.msg').outerHTML).slice(0, 900) : ''
            };
        }
        if (document.querySelector('inner-bonus-item-heading')) special.bonusyFZ = { naglowkow: document.querySelectorAll('inner-bonus-item-heading').length, probka: clean(document.querySelector('inner-bonus-item-heading').outerHTML).slice(0, 1500) };
        if (/component=trader|traderOverview|traderImportExport/i.test(location.href)) special.kupiec = clean((document.querySelector('#div_importexport, #inhalt, #middle') || { outerHTML: '' }).outerHTML).slice(0, 2500);
        const bo = document.querySelector('.bargain_overlay'); if (bo) special.bargain = clean(bo.outerHTML).slice(0, 2500);   // [v54.848] stan oferty dziennej (Import/Eksport)
        if (document.getElementById('fleetdispatchcomponent')) special.flota = Object.assign(this._fleetState(), { odprawa: clean((document.getElementById('fleetboxbriefingandresources') || { outerHTML: '' }).outerHTML).slice(0, 1800) });   // [v54.852]
        const ev = document.getElementById('eventContent') || document.querySelector('#eventListWrap');
        const events = ev ? { wiersze: ev.querySelectorAll('.eventFleet').length, probka: clean((ev.querySelector('.eventFleet') || { outerHTML: '' }).outerHTML).slice(0, 1200) } : null;
        const snap = {
            reason: reason, t: new Date().toISOString(), search: location.search.slice(0, 220), page: page, comp: comp, coords: meta('ogame-planet-coordinates'), ptype: meta('ogame-planet-type'),
            planetId: meta('ogame-planet-id'), serverTs: meta('ogame-timestamp'), gra: meta('ogame-version'), uniwersum: meta('ogame-universe'),
            hash: sk.hash, szkielet: sk.lines, techList: techList,
            aktywne: Array.from(document.querySelectorAll('li[data-technology][data-status="active"]')).slice(0, 5).map(li => clean(li.outerHTML).slice(0, 1500)),
            paski: Array.from(document.querySelectorAll('[id^="productionbox"]')).slice(0, 6).map(b => ({ id: b.id, html: clean(b.outerHTML).slice(0, 4000) })),
            linkiAnuluj: Array.from(document.querySelectorAll('[onclick*="cancel"]')).slice(0, 10).map(a => clean(a.getAttribute('onclick'))),
            liczniki: Array.from(document.querySelectorAll('time.countdown')).slice(0, 30).map(t => clean(t.outerHTML).slice(0, 300)),
            zasoby: resources, planety: planets, zmienneSkryptu: vars, zdarzenia: events, specjalne: special
        };
        if (store === false) return snap;
        this._snapThisLoad = true;
        const s = this._load(), key = (page || '-') + '|' + (comp || '-');
        const pg = s.pages[key] || (s.pages[key] = { n: 0, variants: [] });
        pg.n++; pg.last = snap.t;
        const lastV = pg.variants[pg.variants.length - 1];
        if (lastV && lastV.h === sk.hash) { lastV.t = snap.t; lastV.visits = (lastV.visits || 1) + 1; }
        else { pg.variants.push({ h: sk.hash, t: snap.t, visits: 1, snap: snap }); if (pg.variants.length > this.MAX_VARIANTS) pg.variants.shift(); }
        this.log('snap', { key: key, hash: sk.hash, why: reason, lines: sk.lines.length, tech: techList.length });
        this._dirty();
        return snap;
    },
    _maybeCapture: function(reason) {
        try {
            const key = (new URLSearchParams(location.search).get('component') || '-');
            const now = Date.now(); if (this._lastCap[key] && now - this._lastCap[key] < 10000) return;
            this._lastCap[key] = now;
            const root = document.getElementById('middle') || document.getElementById('contentWrapper') || document.body;
            const sk = this._skeleton(root); const s = this._load(); const pg = s.pages[((new URLSearchParams(location.search).get('page')) || '-') + '|' + key];
            const lastV = pg && pg.variants[pg.variants.length - 1];
            if (lastV && lastV.h === sk.hash) return;      // struktura bez zmian — nic nowego do zapisania
            this.capture(reason);
        } catch (e) { try { App.Logger.warn('Diagnostics._maybeCapture', e); } catch (_) {} }
    },
    // ---------- nasłuchy (tylko przy włączonym nagrywaniu) ----------
    start: function() {
        if (this._started) return;
        this._started = true; this._on = true; this._load();
        const self = this;
        this.log('load', { v: SCRIPT_VERSION, search: location.search.slice(0, 200), ref: document.referrer ? this._path(document.referrer) : '' });
        this._handlers = {
            click: function(e) { try { const fl = e.target.closest && e.target.closest('#sendFleet, #continueToFleet2, #continueToFleet3, #backToFleet1, #backToFleet2'); if (fl) self._fleetProbe('click', { przycisk: fl.id, wylaczony: /\boff\b/.test(fl.className) });
                const el = e.target.closest && e.target.closest('[id^="ogc-"], [class*="ogc-"]'); if (!el) return; const cls = (el.className && el.className.baseVal === undefined ? el.className : '').split(/\s+/).filter(c => c.indexOf('ogc-') === 0).slice(0, 2).join(' ');
                self.log('click', { id: el.id || '', cls: cls, txt: (el.textContent || '').trim().slice(0, 30) }); } catch (_) {} },
            err: function(e) { self.log('winerr', { msg: String(e.message || '').slice(0, 200), src: String(e.filename || '').replace(/^.*\//, '').slice(0, 60), line: e.lineno }); },
            rej: function(e) { self.log('rejection', String((e.reason && e.reason.message) || e.reason || '').slice(0, 200)); },
            hide: function() { if (document.visibilityState === 'hidden') self._save(); },
            unload: function() { try { if (self._on && !self._snapThisLoad) self.capture('pagehide'); } catch (_) {} self._save(); }
        };
        document.addEventListener('click', this._handlers.click, true);
        window.addEventListener('error', this._handlers.err); window.addEventListener('unhandledrejection', this._handlers.rej);
        document.addEventListener('visibilitychange', this._handlers.hide); window.addEventListener('pagehide', this._handlers.unload);
        try {   // adresy żądań GRY (xhr/fetch) — pasywnie, bez podmieniania XHR/fetch
            this._obs = new PerformanceObserver(list => { list.getEntries().forEach(en => { if (en.initiatorType !== 'xmlhttprequest' && en.initiatorType !== 'fetch') return;
                try { const s = self._load(), u = self._path(en.name), endTs = performance.timeOrigin + en.responseEnd;
                    const own = (s.net || []).some(n => n.u === u && Math.abs(Date.parse(n.t) - endTs) < 3000);   // zgodne z zapytaniem wykonanym przez skrypt
                    s.gameReq.push({ t: new Date(performance.timeOrigin + en.startTime).toISOString(), ty: en.initiatorType, u: u, ms: Math.round(en.duration), st: en.responseStatus || null, own: own || undefined }); if (s.gameReq.length > self.MAX_NET) s.gameReq.splice(0, s.gameReq.length - self.MAX_NET); self._dirty(); } catch (_) {} }); });
            this._obs.observe({ type: 'resource', buffered: true });
        } catch (_) { this._obs = null; }
        try {   // zmiany struktury zawartości (np. przełączenie zakładki wewnątrz strony)
            const target = document.getElementById('contentWrapper') || document.getElementById('middle') || document.body;
            this._mo = new MutationObserver(() => { if (self._moTimer) return; self._moTimer = setTimeout(() => { self._moTimer = null; self._maybeCapture('dom'); }, 1500); });
            this._mo.observe(target, { childList: true, subtree: true });
        } catch (_) { this._mo = null; }
        try {
            const fc = document.getElementById('fleetdispatchcomponent');
            if (fc) { this._fmo = new MutationObserver(() => { if (self._fmoTimer) return; self._fmoTimer = setTimeout(() => { self._fmoTimer = null; self._fleetProbe('dom'); }, 500); });
                this._fmo.observe(fc, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'value', 'style'] }); setTimeout(() => self._fleetProbe('start'), 1200); }
        } catch (_) { this._fmo = null; }
        setTimeout(() => { if (self._on) self.capture('load'); }, 1000);
        setTimeout(() => { if (self._on) self._maybeCapture('late'); }, 7000);
        this._syncDot();
    },
    stop: function() {
        this._on = false; this._started = false;
        try { if (this._handlers) { document.removeEventListener('click', this._handlers.click, true); window.removeEventListener('error', this._handlers.err); window.removeEventListener('unhandledrejection', this._handlers.rej);
            document.removeEventListener('visibilitychange', this._handlers.hide); window.removeEventListener('pagehide', this._handlers.unload); } } catch (_) {}
        try { if (this._obs) this._obs.disconnect(); } catch (_) {} try { if (this._mo) this._mo.disconnect(); } catch (_) {} try { if (this._fmo) this._fmo.disconnect(); } catch (_) {} this._fmo = null;
        this._obs = null; this._mo = null; this._handlers = null; this._save(); this._syncDot();
    },
    init: function() { if (this.isOn()) this.start(); else this._syncDot(); },
    onToggle: function() { if (this.isOn()) { this.start(); this.log('rec', 'włączono'); } else { this.log('rec', 'wyłączono'); this.stop(); } this.refreshStatus(); },
    //   (3 ramki) i adres strony. Powód: w nagraniu zniknęło naraz 10 wpisów obrony bez kliknięcia i bez odświeżenia ⟳ w tej karcie.
    _lastIpKeys: null,
    ipWrite: function(value) {
        try {
            const keys = Object.keys((value && value.items) || {});
            if (this._lastIpKeys === null) { const prev = App.Storage.get('ogc_in_production_v1', { items: {} }).items || {}; this._lastIpKeys = Object.keys(prev); }
            const removed = this._lastIpKeys.filter(k => keys.indexOf(k) === -1);
            if (removed.length) {
                const st = String(new Error().stack || '').split('\n').slice(3, 7).map(s => s.trim().replace(/^at\s+/, '').replace(/\(.*[\\/]/, '(').slice(0, 90)).join(' < ');
                this.log('ip-removed', { n: removed.length, z: this._lastIpKeys.length, keys: removed.slice(0, 12), strona: location.search.slice(0, 60), widoczna: document.visibilityState, stos: st });
            }
            this._lastIpKeys = keys;
        } catch (_) {}
    },
    // Co ~5 s z silnika: różnice w kolejce „W budowie" (to, co się buduje, pojawia się i znika).
    tick: function() {
        if (!this._on) return;
        if (++this._lastQn % 5 !== 0) return;
        try {
            const ip = App.Storage.get('ogc_in_production_v1', { items: {} }).items || {};
            const cur = {}; Object.keys(ip).forEach(k => { const it = ip[k]; cur[k] = (it && (it.count ? 'x' + it.count : it.fromLevel + '>' + it.toLevel)) + (it && it.finishAt ? '@' + it.finishAt : ''); });
            if (this._lastQ) {
                Object.keys(cur).forEach(k => { if (!(k in this._lastQ)) this.log('queue+', k + ' ' + cur[k]); else if (this._lastQ[k] !== cur[k]) this.log('queue~', k + ' ' + this._lastQ[k] + ' → ' + cur[k]); });
                Object.keys(this._lastQ).forEach(k => { if (!(k in cur)) this.log('queue-', k); });
            }
            this._lastQ = cur;
        } catch (_) {}
    },
    // Skrót eksportu konta: struktura kluczy + pierwsza planeta i pierwszy księżyc w całości (bez 200 KB reszty).
    // Na KLIKNIĘCIE: jednorazowo pobiera (GET) dwa adresy, które sama gra odpytuje na swoich stronach (kolejka produkcji i
    //   Import/Export), żeby poznać strukturę odpowiedzi. Wynik trafia do próbek diagnostyki (do 60 KB każdy, po oczyszczeniu).
    probe: async function(btn) {
        const base = location.origin + location.pathname.replace(/index\.php.*/, '');
        const targets = [
            ['productionqueue', 'index.php?page=ajax&component=productionqueue&ajax=1', { 'X-Requested-With': 'XMLHttpRequest' }],
            ['importExportInfo', 'index.php?page=componentOnly&component=externaldataexport&action=importExportInfo&asJson=1', { 'X-Requested-With': 'XMLHttpRequest' }]
        ];
        const orig = btn ? btn.textContent : ''; if (btn) { btn.disabled = true; btn.textContent = '⏳ Pobieram…'; }
        const s = this._load(); let ok = 0;
        for (const t of targets) {
            try {
                const t0 = performance.now(), r = await fetch(base + t[1], { headers: t[2], credentials: 'same-origin' }), txt = await r.text();
                s.samples['endpoint:' + t[0]] = { t: new Date().toISOString(), data: { url: this._path(base + t[1]), status: r.status, ct: r.headers.get('content-type'), dlugosc: txt.length, ms: Math.round(performance.now() - t0), tresc: this._scrub((txt.trim().charAt(0) === '<' ? txt.replace(/\s+/g, ' ') : txt).slice(0, 150000)) } };
                if (r.ok) ok++;
            } catch (e) { s.samples['endpoint:' + t[0]] = { t: new Date().toISOString(), data: { blad: String((e && e.message) || e).slice(0, 160) } }; }
        }
        this._save(); this.log('probe', ok + '/' + targets.length + ' OK'); this.refreshStatus();
        if (btn) { btn.textContent = ok === targets.length ? '✓ Pobrano (' + ok + '/' + targets.length + ') — wejdzie do diagnostyki' : '⚠ Pobrano ' + ok + '/' + targets.length; setTimeout(() => { btn.disabled = false; btn.textContent = orig; }, 3500); }
        return ok;
    },
    sampleAccountInfo: function(acc) {
        if (!this._on) return;
        const planets = acc.planets || {}, moons = acc.moons || {}, pk = Object.keys(planets), mk = Object.keys(moons);
        const trimObj = (o) => { if (!o) return null; const c = JSON.parse(JSON.stringify(o)); if (Array.isArray(c.buffs)) c.buffs = c.buffs.slice(0, 3); return c; };
        this.sample('accountInfo', { klucze: Object.keys(acc), planet: pk.length, ksiezycow: mk.length, researches: acc.researches || null, species: acc.species || null, officers: acc.officers || null,
            kluczePlanety: pk.length ? Object.keys(planets[pk[0]]) : [], planetaPrzyklad: trimObj(planets[pk[0]]), ksiezycPrzyklad: trimObj(moons[mk[0]]) });
    },
    sample: function(name, obj) { if (!this._on) return; try { this._load().samples[name] = { t: new Date().toISOString(), data: obj }; this._dirty(); } catch (_) {} },
    clear: function() { this._s = null; this._lastQ = null; try { localStorage.removeItem(this.KEY); } catch (_) {} this._load(); if (this._on) this.log('rec', 'wyczyszczono'); this.refreshStatus(); },
    statusText: function() {
        let s = null; try { const raw = localStorage.getItem(this.KEY); s = this._s || (raw ? JSON.parse(raw) : null); } catch (_) {}
        const on = this.isOn();
        if (!s) return on ? '⏺ Nagrywanie WŁĄCZONE — jeszcze nic nie zapisano.' : 'Nagrywanie wyłączone.';
        const pages = Object.keys(s.pages || {}), variants = pages.reduce((a, k) => a + s.pages[k].variants.length, 0);
        let kb = 0; try { kb = Math.round((localStorage.getItem(this.KEY) || '').length / 1024); } catch (_) {}
        return (on ? '⏺ Nagrywanie WŁĄCZONE' : 'Nagrywanie wyłączone') + ' · ' + (s.log || []).length + ' zdarzeń · ' + pages.length + ' stron (' + variants + ' wariantów) · ' + kb + ' KB · od ' + String(s.since || '').slice(5, 16).replace('T', ' ') + this.memText();
    },
    memUsage: function() { const used = this._usedOthers() + (() => { try { return (localStorage.getItem(this.KEY) || '').length; } catch (_) { return 0; } })(); return { used: used, pct: Math.round(100 * used / this.QUOTA), biggest: (this._usedCache && this._usedCache.biggest) || { k: '', n: 0 } }; },
    memText: function() { const m = this.memUsage(); return ' · pamięć przeglądarki ' + (m.used / 1e6).toFixed(1) + ' mln z ~5 mln znaków (' + m.pct + '%)' + (m.pct >= 80 ? ' ⚠ blisko limitu — największy klucz: ' + m.biggest.k + ' (' + (m.biggest.n / 1e6).toFixed(1) + ' mln)' : ''); },
    refreshStatus: function() { const el = document.getElementById('ogc-diag-status'); if (el) el.textContent = this.statusText(); const cb = document.getElementById('ogc-set-diag-rec'); if (cb) cb.checked = this.isOn(); },
    _syncDot: function() { const d = document.getElementById('ogc-rec-dot'); if (d) d.style.display = this.isOn() ? 'inline' : 'none'; },
    collect: function() {
        const keys = Object.keys(localStorage).filter(k => k.startsWith('ogc_') || k.startsWith('ogame_'));
        const sizes = keys.map(k => ({ k: k, bytes: (localStorage.getItem(k) || '').length })).sort((a, b) => b.bytes - a.bytes);
        const SMALL = ['ogc_in_production_v1', 'ogc_forum_events', 'ogc_empire_split', 'ogc_empire_prod', 'ogc_fleet', 'ogc_scrap', 'ogc_custom_income',
            'ogc_fs_reserve', 'ogc_goals', 'ogc_buffs', 'ogc_cost_reduction', 'ogc_dt_cap', 'ogc_dt_cap_set', 'ogc_plan_mode', 'ogc_trade_base',
            'ogc_trade_ratio', 'ogc_trade_detail_open', 'ogc_last_empire_fetch', 'ogc_accountinfo_dead_until', 'ogc_empire_html_dead_until',
            'ogc_last_update_check', 'ogc_last_seen_changelog', 'ogc_research_levels', 'ogc_lf_buildings', 'ogc_lf_bonuses_v2',
            'ogc_fleet_by_planet', 'ogc_planet_ids', 'ogc_server_settings', 'ogc_reminders', 'ogc_ie_claimed_until', 'ogc_ie_ack', 'ogc_ie_last_notif'];
        const stany = {};
        SMALL.forEach(k => {
            const v = localStorage.getItem(k); if (v === null) return;
            if (v.length > 20000) { stany[k] = '(za duże: ' + v.length + ' znaków)'; return; }
            try { stany[k] = JSON.parse(v); } catch (_) { stany[k] = v; }
        });
        const info = (typeof GM_info !== 'undefined' && GM_info) ? GM_info : {};
        const rec = this._load();
        const ogl = { klasyOgl: document.querySelectorAll('[class*="ogl_"]').length, window_ogl: typeof window.ogl !== 'undefined' };
        return {
            diagnostyka: 2,
            opis: 'Plik diagnostyczny skryptu OGame Live Monitor. Sekcje: skrypt (wersja/przeglądarka), nagrywanie (czy było włączone i ile zebrano), os_czasu (zdarzenia: load=wczytanie strony, snap=zapisany zrzut struktury, click=kliknięcie w panelu skryptu, queue+/-/~=zmiany w „W budowie", rec=włączenie/wyłączenie, err/winerr=błędy), strony (zrzuty struktury każdej odwiedzonej zakładki: szkielet DOM, techList, aktywne pozycje, paski kolejek, liczniki, zasoby, planety; do 3 wariantów na zakładkę), biezacaStrona (zrzut strony w chwili zapisu), siec.skrypt (zapytania wykonane przez skrypt: adres/status/czas), siec.gra (adresy xhr/fetch wysyłane przez GRĘ; own:true = zapytanie wykonane przez skrypt), historiaEkspedycji (rozmiar i skompresowanie głównego magazynu, próbka wpisów), probki (przykładowe odpowiedzi: eksport konta w skrócie, endpoint:* = próbki pobrane przyciskiem), stany (małe magazyny skryptu), bledy (ostatnie błędy skryptu), magazyn (rozmiary kluczy).',
            skrypt: { wersja: SCRIPT_VERSION, menedzer: info.scriptHandler || null, przegladarka: navigator.userAgent, jezyk: navigator.language, strefaMin: new Date().getTimezoneOffset(),
                okno: window.innerWidth + 'x' + window.innerHeight, czas: new Date().toISOString(), przesuniecieSerweraSek: App.State.serverUnixOffset || 0, inneSkrypty: ogl },
            nagrywanie: { wlaczone: this.isOn(), od: rec.since, zdarzen: rec.log.length, stron: Object.keys(rec.pages).length, kb: Math.round(this._size() / 1024) },
            os_czasu: rec.log,
            strony: rec.pages,
            biezacaStrona: this.capture('export', false),
            stany: stany,
            siec: { skrypt: rec.net, gra: rec.gameReq },
            probki: rec.samples,
            bledy: App.Logger._buf.slice(),
            historiaEkspedycji: (() => {
                try {
                    const raw = localStorage.getItem('ogc_expe_history'); if (raw === null) return null;
                    const h = App.Storage.get('ogc_expe_history', {}), ks = Object.keys(h);
                    let mn = Infinity, mx = 0; ks.forEach(k => { const t = h[k] && h[k].ts; if (t) { if (t < mn) mn = t; if (t > mx) mx = t; } });
                    return { skompresowana: raw.indexOf(App.Storage.LZ_MARK) === 0, znakowWPamieci: raw.length, znakowJSON: (App.Storage.getPlain('ogc_expe_history') || '').length, wpisow: ks.length,
                        najstarszyTs: mn === Infinity ? null : mn, najnowszyTs: mx || null, probka: ks.slice(0, 2).map(k => h[k]) };
                } catch (e) { return { blad: String((e && e.message) || e) }; }
            })(),
            magazyn: { kluczy: keys.length, lacznieKB: Math.round(sizes.reduce((s, x) => s + x.bytes, 0) / 1024), najwieksze: sizes.slice(0, 25), pamiecPrzegladarki: this.memUsage(), limitBuforaNagrywania: this._cap() }
        };
    },
    export: function() {
        this.log('export', 'zapis diagnostyki');
        const data = this.collect();
        const json = this._scrub(JSON.stringify(data, null, 1));
        const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
        const name = 'ogc_diagnostyka_v' + SCRIPT_VERSION + '_' + stamp + '.json';
        try {
            const blob = new Blob([json], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = name;
            document.body.appendChild(a); a.click(); a.remove();
        } catch (e) { App.Logger.error('Diagnostics.export', e); }
        return { name: name, bytes: json.length };
    }
};

// CSS dla menu button
(function() {
    let s = document.createElement('style');
    s.textContent = `
            #ogc-menu-li .menubutton { cursor:pointer; }
            #ogc-menu-li .textlabel  { font-size:10px; }
        `;
    document.head.appendChild(s);
})();

// ============================================================
//   Dla każdego kroku: kiedy konto uzbiera koszt (wspólna pula surowców konta + produkcja, rosnąca po każdym ukończonym kroku),
//   kiedy zwolni się kolejka (budynki planety / badania FŻ planety / badania konta, z „W budowie”), kiedy budowa się skończy.
//   Czasy budowy wzorami gry:
//     • budynki:      godziny = (M + K) / (2500 · (1 + roboty) · 2^nanity · prędkość), poziomy 1–5 × 2 / (7 − (poziom − 1)),
//     • badania:      godziny = (M + K) / (1000 · (1 + laboratoria w sieci) · prędkość) — sieć = IRN + 1 najlepszych laboratoriów,
//     • Formy Życia:  sekundy = poziom · baza · mnożnik^poziom / prędkość (budynki FŻ ÷ (1 + roboty) · 2^nanity) — App.Config.lfTime.
//   Bez skróceń czasu z Bonusów FŻ, technokraty i klasy (czasy są górnym oszacowaniem). Nic nie jest wysyłane do gry.
// ============================================================
Object.assign(App.Features.Amort, {
    PLAN_KEY: 'ogc_plan_cfg', PLAN_ETA_KEY: 'ogc_plan_eta',
    planCfg: function() { return Object.assign({ days: 7, n: 20, queues: true }, App.Storage.get(this.PLAN_KEY, {}) || {}); },
    _bld: function(p) { const r = (App.Storage.get('ogc_planet_resources', {}) || {})[p] || {}; return r.bld || {}; },
    _labNet: function() {
        const pr = App.Storage.get('ogc_planet_resources', {}) || {}, irn = parseInt((App.Storage.get('ogc_research_levels', {}) || {}).irn, 10) || 0;
        const labs = Object.keys(pr).filter(k => !/m$/.test(k)).map(k => parseInt(((pr[k] || {}).bld || {})['31'], 10) || 0).filter(x => x > 0).sort((a, b) => b - a);
        return labs.slice(0, irn + 1).reduce((a, b) => a + b, 0);
    },
    // Czas kroku w godzinach (wzór gry × poprawka nauczona z czasów pokazanych przez grę) + czy przybliżony (≈).
    stepHours: function(x, sp, labNet) {
        const r = this.rawHours(x, sp, labNet); if (!(r.h > 0)) return r;
        const k = this.timeFactor(this._tfCat(x.type),x.p);
        if (!k) return r;
        const same = k.p === x.p && k.id === String(x.id) && k.L === (x.to || x.from + 1) &&
            (!x.from || x.to === x.from + 1) && Number.isFinite(k.sec) && Date.now()-k.ts < 24*3600000;
        return same ? {h:k.sec/3600,approx:false,game:true} : {h:r.h*k.f,approx:true,game:false};
    },
    rawHours: function(x, sp, labNet) {
        return App.TimeEngine.hours(x,{economy:sp,buildings:this._bld(x.p),labNet});
    },
    // ── [v54.874] Czasy z gry: szczegóły budynku / badania pokazują czas budowy (z wszystkimi skróceniami: Bonusy FŻ, klasa,
    //   technokrata). Porównujemy go z wzorem i zapamiętujemy poprawkę na planetę i rodzaj kolejki: b (budynki), lfb, lft, r (badania).
    TF_KEY: 'ogc_time_factor',
    _tfCat: function(t) { return t === 'mine' || t === 'anom' ? 'b' : (t === 'lfb' || t === 'amp') ? 'lfb' : (t === 'tech' || t === 'etech') ? 'lft' : (t === 'plasma' || t === 'astro') ? 'r' : ''; },
    timeFactor: function(cat, p) {
        if (!cat) return null; const all = App.Storage.get(this.TF_KEY, {}) || {}, own = all[cat === 'r' ? 'r' : cat + '|' + p]; if (own && own.f > 0) return own;
        const xs = Object.keys(all).filter(k => k.indexOf(cat + '|') === 0 && all[k].f > 0).map(k => all[k].f); if (!xs.length) return null;   // inna planeta, ta sama kolejka
        return { f: xs.reduce((a, b) => a + b, 0) / xs.length, avg: true };
    },
    _parseDur: function(el) { return App.TimeEngine.readDuration(el); },
    captureDuration: function(doc) {
        try {
            doc = doc || document; const box = doc.querySelector('#technologydetails'); if (!box) return false;
            const id = String(box.getAttribute('data-technology-id') || ''); if (!/^\d{1,5}$/.test(id)) return false;
            const durEl = box.querySelector('.build_duration time, .build_duration .value, .build_duration'), sec = this._parseDur(durEl); if (!(sec > 0)) return false;
            const li = doc.querySelector('li[data-technology="' + id + '"]'); if (li && li.querySelector('.targetlevel[data-value]')) return false;   // w budowie — nie wiadomo, którego poziomu dotyczy czas
            const tx = String(((box.querySelector('.costs p, .costs') || {}).textContent) || ''), mL = tx.match(/(?:poziom\w*|level|stufe|niveau|nivel)\D{0,6}(\d{1,3})/i);
            let L = mL ? +mL[1] : NaN; if (!(L > 0)) { const lv = box.querySelector('.level[data-value]') || (li && li.querySelector('.level[data-value]')); L = lv ? (parseInt(lv.getAttribute('data-value'), 10) || 0) + 1 : NaN; }
            if (!(L > 0)) return false;
            const type = /^[123]$/.test(id) ? 'mine' : /^1[1-4]1\d\d$/.test(id) ? 'lfb' : /^1[1-4]2\d\d$/.test(id) ? 'tech' : (+id >= 100 && +id < 200) ? 'plasma' : (+id < 100 ? 'mine' : ''); if (!type) return false;
            const key = /^1[1-4][12]\d\d$/.test(id) ? id : (App.Features.Passive._ipIdToKey || {})[id], cfg = key && App.Config.costs[key]; if (!cfg) return false;
            const cp = this._curPlanet(doc); if (!cp || cp.moon) return false;
            const x = { type: type, id: id, p: cp.coords, from: L - 1, to: L, cost: App.Utils.calcLevelCost(cfg, L) }, raw = this.rawHours(x, this.speed(), this._labNet()).h; if (!(raw > 0)) return false;
            const f = sec / 3600 / raw; if (!(f > 0.02 && f < 3)) return false;
            const cat = this._tfCat(type), all = App.Storage.get(this.TF_KEY, {}) || {}, k = cat === 'r' ? 'r' : cat + '|' + cp.coords;
            if (all[k]?.id === id && all[k]?.L === L && all[k]?.p === cp.coords && all[k]?.sec === sec && Date.now()-all[k].ts < 3600000) return true;
            all[k] = { f: Math.round(f * 10000) / 10000, id: id, L: L, sec: sec, p:cp.coords, ts: Date.now() }; App.Storage.set(this.TF_KEY, all); this._stepsCache = null; return true;
        } catch (e) { App.Logger.error('Amort.captureDuration', e); return false; }
    },
    planSetup: function() {
        if (!/component=(supplies|facilities|research|lfbuildings|lfresearch)\b/i.test(location.href)) return;
        const go = App.Utils.debounce(() => this.captureDuration(document), 500);
        go(); new MutationObserver(go).observe(document.body, { childList: true, subtree: true });
    },
    _queueOf: function(x) {
        if (x.type === 'mine' || x.type === 'lfb' || x.type === 'amp' || x.type === 'anom') return 'b|' + x.p;
        if (x.type === 'tech' || x.type === 'etech') return 'l|' + x.p;
        if (x.type === 'plasma' || x.type === 'astro') return 'r';
        return '';
    },
    // Kolejki zajęte teraz („W budowie” z czasem końca) → { klucz: godzin do zwolnienia }
    _busyQueues: function() {
        const ip = ((App.Storage.get('ogc_in_production_v1', null) || {}).items) || {}, P = App.Features.Passive, now = P && P._srvNowMs ? P._srvNowMs() : Date.now(), q = {};
        Object.keys(ip).forEach(k => { const it = ip[k]; if (!it || !(it.finishAt > now)) return; const comp = String(it.component || ''); let key = '';
            if (/^(supplies|facilities|lfbuildings)$/.test(comp)) key = 'b|' + it.coords; else if (comp === 'lfresearch') key = 'l|' + it.coords; else if (comp === 'research') key = 'r';
            if (key) q[key] = Math.max(q[key] || 0, (it.finishAt - now) / 3.6e6); });
        return q;
    },
    // Surowce konta teraz (planety + księżyce, z produkcją od chwili odczytu).
    _poolNow: function(st) {
        const sp = App.Storage.get('ogc_empire_split', null) || {}, pl = sp.planets || {}, mo = sp.moons || {}, h = sp.ts ? Math.max(0, (Date.now() - sp.ts) / 3.6e6) : 0;
        const C = this.calc; return { m: (pl.m || 0) + (mo.m || 0) + C.prod(st, 'm') * h, c: (pl.c || 0) + (mo.c || 0) + C.prod(st, 'c') * h, d: (pl.d || 0) + (mo.d || 0) + C.prod(st, 'd') * h };
    },
    _flightArrivals: function() {
        const fl = App.Storage.get('ogame_live_flights_v35', []) || [], P = App.Features.Passive, now = P && P._srvNowMs ? P._srvNowMs() : Date.now(), out = [];
        if (Array.isArray(fl)) App.ExpeditionStages.active(fl, now/1000).forEach(f => { if (!f || !f.isOwn || !f.res) return; const ms = (f._expReturn || f.arrival || 0) * 1000; if (!(ms > now)) return;
            const a = { m: f.res.m || 0, c: f.res.c || 0, d: f.res.d || 0 }; if (a.m + a.c + a.d <= 0) return; out.push({ t: (ms - now) / 3.6e6, a: a }); });
        return out.sort((x, y) => x.t - y.t);
    },
    // Symulacja planu. Czas w godzinach od teraz.
    plan: function(st, o, cfg) {
        cfg = cfg || this.planCfg(); const C = this.calc, sp = this.speed(), labNet = this._labNet(), H = (cfg.days || 7) * 24, N = cfg.n || 20;
        const busy = cfg.queues ? this._busyQueues() : {}, qFree = Object.assign({}, busy), R = ['m', 'c', 'd'];
        let cur = st, P = this._poolNow(st), tp = 0, rate = { m: C.prod(st, 'm'), c: C.prod(st, 'c'), d: C.prod(st, 'd') };
        const ev = [], out = [];   // ev: { t, d:{m,c,d} } — wzrost produkcji po ukończeniu kroku; { t, a:{m,c,d} } — surowce z przylatującej floty
        const fl = this._flightArrivals(); fl.forEach(f => ev.push(f)); out.flight = fl.reduce((a, f) => { R.forEach(r => { a[r] += f.a[r]; }); return a; }, { m: 0, c: 0, d: 0 });
        const advance = (t) => {   // przesuń pulę do czasu t (z wydarzeniami po drodze)
            ev.sort((a, b) => a.t - b.t);
            while (ev.length && ev[0].t <= t) { const e = ev.shift(); R.forEach(r => { P[r] += rate[r] * (e.t - tp) + ((e.a && e.a[r]) || 0); rate[r] += (e.d && e.d[r]) || 0; }); tp = e.t; }
            R.forEach(r => { P[r] += rate[r] * (t - tp); }); tp = t;
        };
        const affordAt = (cost) => {   // najwcześniejszy czas ≥ tp, gdy P ≥ koszt
            const P0 = Object.assign({}, P), r0 = Object.assign({}, rate); let t = tp; const evs = ev.slice().sort((a, b) => a.t - b.t);
            for (let i = 0; i <= evs.length; i++) {
                const tEnd = i < evs.length ? evs[i].t : Infinity; let need = 0;
                R.forEach(r => { const lack = (cost[r] || 0) - P0[r]; if (lack > 0) need = Math.max(need, r0[r] > 0 ? lack / r0[r] : Infinity); });
                if (t + need <= tEnd) return t + need;
                R.forEach(r => { P0[r] += r0[r] * (tEnd - t) + ((evs[i].a && evs[i].a[r]) || 0); r0[r] += (evs[i].d && evs[i].d[r]) || 0; }); t = tEnd;
            }
            return Infinity;
        };
        for (let i = 0; i < N; i++) {
            const list = C.rank(cur, o).filter(x => isFinite(x.days) && x.type !== 'crawl'); if (!list.length) break;
            let x = null, ta = Infinity; for (let j = 0; j < Math.min(list.length, 25); j++) { const t2 = affordAt(list[j].cost); if (isFinite(t2) && t2 <= H) { x = list[j]; ta = t2; break; } if (!out.skipped) out.skipped = {}; out.skipped[list[j].key] = list[j]; }
            if (!x) break;
            advance(ta); R.forEach(r => { P[r] -= x.cost[r] || 0; });
            const q = this._queueOf(x), ts = Math.max(ta, q ? (qFree[q] || 0) : ta), du = this.stepHours(x, sp, labNet), te = ts + du.h;
            if (q) qFree[q] = te;
            const after = C.apply(cur, x, o.A), d = {}; R.forEach(r => { d[r] = C.prod(after, r) - C.prod(cur, r); });
            ev.push({ t: te, d: d }); cur = after;
            out.push(Object.assign({}, x, { tAfford: ta, tStart: ts, tEnd: te, hours: du.h, approx: du.approx, game: !!du.game, q: q, waitQ: ts - ta }));
        }
        out.busy = busy; out.labNet = labNet; out.speed = sp;
        // daty do Celów: klucz typ|planeta|id|poziom → czasy (ms)
        try { const now = Date.now(), eta = {}; out.forEach(s => { eta[[s.type, s.p || '', s.id, s.to || s.from + 1].join('|')] = { a: now + s.tAfford * 3.6e6, s: now + s.tStart * 3.6e6, e: now + s.tEnd * 3.6e6 }; });
              App.Storage.set(this.PLAN_ETA_KEY, { ts: now, eta: eta }); } catch (_) {}
        return out;
    },
    // Data celu z ostatniego planu (≤ 24 h) albo null.
    goalEta: function(g) {
        const r = g && g.roi; if (!r) return null; const s = App.Storage.get(this.PLAN_ETA_KEY, null); if (!s || !s.eta || Date.now() - s.ts > 864e5) return null;
        return s.eta[[r.type, r.p || '', r.id, r.to].join('|')] || null;
    },
    _dayLbl: function(ms) { const d = new Date(ms), t = new Date(); const same = (a, b) => a.toDateString() === b.toDateString();
        const wd = ['nd', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'][d.getDay()], dm = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0');
        return (same(d, t) ? 'Dziś · ' : '') + wd + ' ' + dm; },
    _hm: function(ms) { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); },
    _when: function(ms) { const d = new Date(ms), t = new Date(); if (d.toDateString() === t.toDateString()) return this._hm(ms);
        return ['nd', 'pon', 'wt', 'śr', 'czw', 'pt', 'sob'][d.getDay()] + ' ' + this._hm(ms); },
    _dur: function(h) { if (!(h > 0)) return '—'; if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min'; if (h < 48) return (Math.round(h * 10) / 10).toString().replace('.', ',') + ' h'; return (Math.round(h / 24 * 10) / 10).toString().replace('.', ',') + ' d'; },
    renderPlan: function(st, o) {
        const cfg = this.planCfg(), e = this._esc.bind(this), now = Date.now(), pl = this.plan(st, o, cfg), H = cfg.days * 24;
        if (!this._planTick) this._planTick = setInterval(() => { try { if (this.isOpen() && this.tab === 'plan' && !document.hidden) this.render(); else if (!this.isOpen()) { clearInterval(this._planTick); this._planTick = null; } } catch (_) {} }, 120000);
        const sel = (id, v, opts) => '<select id="' + id + '">' + opts.map(x => '<option value="' + x[0] + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select>';
        let h = this._warnHtml(st);
        const cost = pl.reduce((a, x) => a + x.costV, 0), gain = pl.reduce((a, x) => a + x.gainH * 24, 0), end = pl.length ? Math.max.apply(null, pl.map(x => x.tEnd)) : 0;
        const kpi = (l, v, c) => '<div style="background:#13233a; border:1px solid rgba(96,170,224,.14); border-radius:6px; padding:6px 8px"><div style="font-size:9px; color:#5d7188; text-transform:uppercase; letter-spacing:.05em">' + l + '</div><b style="display:block; color:' + (c || '#dce9f6') + '; font-size:13px">' + v + '</b></div>';
        h += '<div class="am-sec"><div class="am-sec-t">Plan rozbudowy</div><div style="display:flex; gap:14px; flex-wrap:wrap; align-items:center">'
           + '<span>Zakres: ' + sel('am-plan-days', cfg.days, [[3, '3 dni'], [7, '7 dni'], [14, '14 dni'], [30, '30 dni']]) + '</span>'
           + '<span>Kroków: ' + sel('am-plan-n', cfg.n, [[10, '10'], [20, '20'], [40, '40']]) + '</span>'
           + '<label style="display:flex; gap:5px; align-items:center; cursor:pointer"><input type="checkbox" id="am-plan-q"' + (cfg.queues ? ' checked' : '') + '> licz kolejki budowy i badań</label></div>'
           + '<div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-top:8px">' + kpi('Kroków w planie', pl.length) + kpi('Koszt razem', this.fmt(cost)) + kpi('Przyrost produkcji', '+' + this.fmt(gain) + ' / dobę', '#63e0a1')
           + kpi('Koniec planu', pl.length ? this._dayLbl(now + end * 3.6e6).replace('Dziś · ', '') + ' · ' + this._hm(now + end * 3.6e6) : '—') + '</div></div>';
        if (!pl.length) return h + '<div class="am-sec"><div class="am-hint">Brak kroków w tym zakresie — przy obecnej produkcji najtańszy krok z rankingu nie uzbiera się w ' + cfg.days + ' dni. Wydłuż zakres.</div></div>';
        // ── [v54.874] wybór dnia: oś czasu pokazuje JEDEN dzień (00–24), lista — kroki zaczynające się tego dnia
        const t0 = new Date(); t0.setHours(0, 0, 0, 0); const t0ms = t0.getTime(), dayOf = tRel => Math.floor((now + tRel * 3.6e6 - t0ms) / 864e5);
        const lastDay = Math.max(0, Math.min(cfg.days, Math.max.apply(null, pl.map(x => dayOf(x.tEnd))))), dSel = Math.max(0, Math.min(lastDay, this._planDay || 0)); this._planDay = dSel;
        const cnt = d => pl.filter(x => dayOf(x.tStart) === d).length;
        h += '<div class="am-chips" style="margin:0 0 10px; flex-wrap:wrap">' + Array.from({ length: lastDay + 1 }, (_, d) => '<span class="am-chip' + (d === dSel ? ' on' : '') + '" data-plan-day="' + d + '">' + e(this._dayLbl(t0ms + d * 864e5).replace('Dziś · ', 'Dziś ')) + (cnt(d) ? ' · <b>' + cnt(d) + '</b>' : '') + '</span>').join('') + '</div>';
        // ── oś czasu (jeden dzień)
        const nowD = new Date(now), hFrac = nowD.getMinutes() / 60 + nowD.getSeconds() / 3600, dS = dSel === 0 ? -hFrac : (t0ms + dSel * 864e5 - now) / 3.6e6, dE = dS + 24, h0 = dSel === 0 ? nowD.getHours() : 0, pct = t => Math.max(0, Math.min(100, (t - dS) / 24 * 100)), vis = (a, b2) => b2 > dS && a < dE;
        const col = { mine: '#8298af', lfb: '#a97bff', amp: '#f2c14e', tech: '#3fd8ea', etech: '#5b9dff', plasma: '#63e0a1', astro: '#5b9dff', anom: '#e879f9' };
        const bar = (a, b2, bg, txt, tt) => vis(a, b2) ? '<div title="' + e(tt) + '" style="position:absolute; top:2px; height:12px; left:' + pct(a) + '%; width:' + Math.max(0.6, pct(b2) - pct(a)) + '%; border-radius:3px; font-size:8.5px; line-height:12px; font-weight:700; padding:0 3px; white-space:nowrap; overflow:hidden; box-sizing:border-box; ' + bg + '">' + e(txt) + '</div>' : '';
        const laneName = k => { if (k === 'r') return 'Badania <small style="color:#5d7188">konto</small>'; const m = /^[bl]\|(.*)$/.exec(k); if (!m) return 'inne';
            const p = m[1], nm = (st.planets[p] && st.planets[p].name) || ''; return e(nm || p) + ' <small style="color:#5d7188">' + e(p.replace(/[[\]]/g, '')) + (k[0] === 'l' ? ' · badania FŻ' : '') + '</small>'; };
        const lanes = [], laneOf = {}; pl.forEach(x => { const k = x.q || ('x|' + x.key); if (!laneOf[k]) { laneOf[k] = { k: k, items: [] }; lanes.push(laneOf[k]); } laneOf[k].items.push(x); });
        Object.keys(pl.busy || {}).forEach(k => { if (!laneOf[k] && pl.busy[k] > 0) { laneOf[k] = { k: k, items: [] }; lanes.push(laneOf[k]); } });
        const dayLanes = lanes.filter(L => (pl.busy[L.k] > 0 && vis(0, pl.busy[L.k])) || L.items.some((x, i) => vis(i ? L.items[i - 1].tEnd : (pl.busy[L.k] || 0), x.tEnd)));
        const showAll = !!this._planAll, shown = showAll ? dayLanes : dayLanes.slice(0, 10);
        h += '<div class="am-sec"><div class="am-sec-t">Oś czasu — ' + (dSel === 0 ? 'najbliższe 24 h' : e(this._dayLbl(t0ms + dSel * 864e5))) + '</div>';
        if (!dayLanes.length) h += '<div class="am-hint">Tego dnia nic się nie buduje ani nie czeka w kolejce.</div>';
        else {
            h += '<div style="display:grid; grid-template-columns:130px 1fr; gap:3px 8px; align-items:center"><div></div><div style="display:grid; grid-template-columns:repeat(8,1fr); color:#5d7188; font-size:9px; border-bottom:1px solid rgba(96,170,224,.14)">'
               + Array.from({ length: 8 }, (_, i) => '<div style="border-left:1px dashed rgba(96,170,224,.14); padding-left:3px">' + String((h0 + i * 3) % 24).padStart(2, '0') + ':00</div>').join('') + '</div>';
            shown.forEach(L => {
                let bars = ''; const bz = (pl.busy || {})[L.k] || 0;
                if (bz > 0) bars += bar(0, bz, 'background:repeating-linear-gradient(45deg,rgba(130,152,175,.35) 0 4px,transparent 4px 8px); border:1px solid rgba(130,152,175,.6); color:#cbdcf0', 'w budowie', 'W budowie — do ' + this._when(now + bz * 3.6e6));
                L.items.forEach((x, i) => {
                    const prevEnd = i ? L.items[i - 1].tEnd : bz;
                    if (x.tStart - prevEnd > 0.05) bars += bar(prevEnd, x.tStart, 'background:repeating-linear-gradient(45deg,rgba(242,193,78,.35) 0 4px,transparent 4px 8px); border:1px solid rgba(242,193,78,.6); color:#f2c14e', '⏳ surowce', 'Kolejka czeka na surowce do ' + this._when(now + x.tStart * 3.6e6));
                    bars += bar(x.tStart, x.tEnd, 'background:' + (col[x.type] || '#8298af') + '; color:#060c16', this.name(x) + ' ' + (x.to || x.from + 1),
                        this.name(x) + ' ' + x.from + '→' + (x.to || x.from + 1) + ' · start ' + this._when(now + x.tStart * 3.6e6) + ' · koniec ' + this._when(now + x.tEnd * 3.6e6) + (x.approx ? ' (czas ≈)' : ''));
                });
                h += '<div style="color:#dce9f6; font-size:10px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis">' + laneName(L.k) + '</div><div style="position:relative; height:16px; background:repeating-linear-gradient(90deg,transparent 0,transparent calc(12.5% - 1px),rgba(96,170,224,.1) calc(12.5% - 1px),rgba(96,170,224,.1) 12.5%)">'
                   + (dSel === 0 ? '<div style="position:absolute; top:0; bottom:0; left:' + pct(0) + '%; border-left:2px solid #ff6b7a"></div>' : '') + bars + '</div>';
            });
            if (dayLanes.length > 10) h += '<div></div><div class="am-hint"><a href="#" data-plan-all="1">' + (showAll ? 'zwiń ▴' : 'pokaż wszystkie (' + dayLanes.length + ') ▾') + '</a></div>';
            h += '</div>';
        }
        h += '<div class="am-hint" style="margin-top:6px">' + (dSel === 0 ? 'Dziś: od bieżącej godziny przez 24 h — minione godziny znikają z osi.' : 'Godziny 00–24 wybranego dnia.') + ' Kolory jak w rankingu; żółte kreski = kolejka czeka na surowce; szare = to, co już się buduje' + (dSel === 0 ? '; czerwona linia = teraz' : '') + '. Najedź na pasek, by zobaczyć godziny.</div></div>';
        // ── kroki wybranego dnia
        this._goalItems = [];
        const dayItems = pl.filter(x => dayOf(x.tStart) === dSel).sort((a, b) => a.tStart - b.tStart);
        h += '<div class="am-sec"><div class="am-sec-t">Kroki — ' + e(this._dayLbl(t0ms + dSel * 864e5)) + '</div>';
        if (!dayItems.length) h += '<div class="am-hint">Tego dnia nie zaczyna się żaden krok.</div>';
        else h += '<table style="table-layout:fixed; width:100%"><colgroup><col style="width:40px"><col style="width:74px"><col><col style="width:68px"><col style="width:58px"><col style="width:62px"><col style="width:46px"><col style="width:62px"><col style="width:38px"></colgroup>'
            + '<tr><th>Start</th><th></th><th>Krok</th><th>Planeta</th><th class="num">Koszt</th><th class="num">Surowce</th><th class="num">Czas</th><th class="num">Gotowe</th><th class="num">Zwrot</th></tr>'
            + dayItems.map(x => {
                const nm = this.name(x) + ' ' + x.from + '→' + (x.to || x.from + 1), ready = x.tAfford < 0.02 ? '<span style="color:#63e0a1">już są</span>' : '<span style="color:#f2c14e">' + this._when(now + x.tAfford * 3.6e6) + '</span>';
                return '<tr><td class="num">' + this._hm(now + x.tStart * 3.6e6) + '</td><td style="overflow:hidden">' + this._kindChip(x) + '</td>'
                    + '<td><div style="display:flex; align-items:center; gap:4px; min-width:0"><span title="' + e(nm) + '" style="color:#dce9f6; flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap">' + e(nm) + '</span><span style="flex:0 0 auto">' + this._goalBtn(x) + '</span></div></td>'
                    + '<td style="overflow:hidden; text-overflow:ellipsis">' + this._pcell(x) + '</td><td class="num">' + this.fmt(x.costV) + '</td><td class="num">' + ready + '</td>'
                    + '<td class="num" title="' + (x.game ? 'Czas wg wzoru z poprawką z czasu pokazanego przez grę' : x.approx ? 'Czas przybliżony' : 'Czas wg wzoru gry — otwórz w grze szczegóły podobnego budynku / badania na tej planecie, żeby uwzględnić skrócenia') + '">' + (x.approx ? '≈ ' : '') + this._dur(x.hours) + (x.game ? '' : '*') + '</td>'
                    + '<td class="num">' + this._when(now + x.tEnd * 3.6e6) + '</td><td class="num" style="color:' + this.dayColor(x.days) + '; font-weight:700">' + this.fmtDays(x.days) + '</td></tr>'; }).join('') + '</table>';
        const tf = App.Storage.get(this.TF_KEY, {}) || {}, nTf = Object.keys(tf).length;
        const skp = Object.values(pl.skipped || {}).filter(x => !pl.some(y => y.key === x.key)).slice(0, 4);
        if (skp.length) h += '<div class="am-hint" style="margin-bottom:6px">Pominięte, bo nie uzbierasz na nie w ' + cfg.days + ' dni: ' + skp.map(x => this._esc(this.name(x) + ' ' + x.from + '→' + (x.to || x.from + 1)) + ' (' + this.fmt(x.costV) + ')').join(', ') + '. Wydłuż zakres, żeby je zaplanować.</div>';
        h += '<div class="am-hint" style="margin-top:6px">Kolejność jak w „Kolejnych krokach”. „Surowce” = kiedy konto uzbiera koszt: surowce na planetach i księżycach teraz + bieżąca produkcja + surowce w locie w chwili przylotu floty' + (pl.flight && (pl.flight.m + pl.flight.c + pl.flight.d) > 0 ? ' (w locie: M ' + this.fmt(pl.flight.m) + ' · K ' + this.fmt(pl.flight.c) + ' · D ' + this.fmt(pl.flight.d) + ')' : '') + ' — wspólna pula wszystkich planet, zakładamy transporty; produkcja rośnie po każdym ukończonym kroku. '
           + '„Czas” wzorami gry (roboty, nanity, ' + (pl.labNet ? 'sieć laboratoriów: ' + pl.labNet + ' poz.' : 'laboratoria — brak odczytu, odśwież Imperium') + ', prędkość ' + pl.speed + '×). '
           + '<b>*</b> = jeszcze bez poprawki z gry: otwórz w grze szczegóły dowolnego budynku / badania (kliknij jego ikonę) — skrypt odczyta czas pokazany przez grę (z Bonusami FŻ, klasą, technokratą) i dopasuje czasy na tej planecie'
           + (nTf ? ' (poprawek: ' + nTf + ')' : '') + '. Klik w planetę = karta budynku.</div></div>';
        return h;
    }
});
// ============================================================

//   • Poziomy skanera anomalii (Stacja, id 45) i budynków centrum kontroli (4001–4007) na każdej planecie —
//     z Podglądu imperium [v54.871] i ze stron gry, które sam otwierasz (ogc_amort_fresh[coords].anom).
//   • Produkcja litu ze skanera: 15,36 · prędkość ekonomii · poziom · 1,1^poziom na godzinę.
//   • [v54.871] Dziennik misji anomalii: nagrody zapisywane same z kart misji / okna odbioru → średni łup na dobę dla Zwrotu.
//   • Ustawienia wartości litu i łupu (te same, z których korzysta Zwrot: ogc_amort_cfg.anom).
//   • Zwrot kolejnych poziomów tych budynków (ten sam silnik co 📈 Zwrot, tylko kroki „Anomalie”).
//   Nic nie jest wysyłane do gry — tylko odczyt DOM i obliczenia.
// ============================================================
