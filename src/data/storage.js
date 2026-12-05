App.Storage = {
    //   i dodatkami, a historia ekspedycji (ogc_expe_history) sama zajmowała ~3,6 mln (u użytkownika pamięć sięgnęła 92%).
    //   Format: '~lz1~' + App.Lz (LZW, ok. 9% oryginału). Wartości poniżej COMPRESS_MIN i wszystkie pozostałe klucze zostają zwykłym
    //   JSON-em. Zapis jest WERYFIKOWANY (dekompresja == oryginał) przed użyciem, a stary zwykły JSON dalej się odczytuje.
    LZ_MARK: '~lz1~',
    COMPRESS_KEYS: { 'ogc_expe_history': 1 },
    COMPRESS_MIN: 100000,
    _lzCache: Object.create(null),
    _cacheStats: { hits: 0, misses: 0, evictions: 0, invalidations: 0 },
    _cachePut: function(cache, key, entry, limit) {
        entry.used = Date.now(); cache[key] = entry;
        const keys = Object.keys(cache);
        if (keys.length > limit) {
            keys.sort((a,b) => cache[a].used - cache[b].used);
            for (let i=0; i<keys.length-limit; i++) { delete cache[keys[i]]; this._cacheStats.evictions++; }
        }
    },
    _invalidate: function(key, raw) {
        for (const cache of [this._memo, this._lzCache]) {
            if (Object.prototype.hasOwnProperty.call(cache,key) && (raw === undefined || cache[key].raw !== raw)) { delete cache[key]; this._cacheStats.invalidations++; }
        }
    },
    pruneCache: function() {
        const now = Date.now();
        for (const cache of [this._memo, this._lzCache]) {
            for (const key of Object.keys(cache)) {
                const e = cache[key];
                if (now-e.used > 120000 || localStorage.getItem(key) !== e.raw) { delete cache[key]; this._cacheStats.evictions++; }
            }
        }
    },
    cacheReport: function() {
        return Object.assign({}, this._cacheStats, { memoEntries:Object.keys(this._memo).length, lzEntries:Object.keys(this._lzCache).length,
            retainedRawChars:Object.values(this._memo).reduce((n,e)=>n+e.raw.length,0)+Object.values(this._lzCache).reduce((n,e)=>n+e.raw.length+e.json.length,0) });
    },
    _decode: function(key, val) {
        if (val.indexOf(this.LZ_MARK) !== 0) return JSON.parse(val);
        const c = this._lzCache[key];
        let json;
        if (c && c.raw === val) { c.used=Date.now(); json=c.json; this._cacheStats.hits++; }
        else { this._cacheStats.misses++; json=this._unpack(val); this._cachePut(this._lzCache,key,{raw:val,json:json},2); }
        return JSON.parse(json);
    },
    _unpack: function(val) { return App.Lz.decompress(val.slice(this.LZ_MARK.length)); },
    _pack: function(json) {
        try {
            const p = this.LZ_MARK + App.Lz.compress(json);
            if (p.length >= json.length * 0.9) return null;                               // brak sensownego zysku
            if (App.Lz.decompress(p.slice(this.LZ_MARK.length)) !== json) return null;   // weryfikacja bezstratności
            return p;
        } catch (e) { return null; }
    },
    get: function(key, defaultValue) {
        try {
            let val = localStorage.getItem(key);
            if (val === null) { this._invalidate(key); return defaultValue; }
            return this._decode(key,val);
        } catch(e) { return defaultValue; }
    },
    //   JSON.parse przy każdym wywołaniu). Dla odświeżeń co sekundę (lista planet, pulpit, panel planet) — na telefonie parsowanie 20 kB
    //   ~120 razy na sekundę było głównym obciążeniem. Zwracanego obiektu NIE wolno zmieniać (do zapisu użyj get).
    _memo: Object.create(null),
    getMemo: function(key, defaultValue) {
        try {
            const val = localStorage.getItem(key); if (val === null) { this._invalidate(key); return defaultValue; }
            const c = this._memo[key]; if (c && c.raw === val) { c.used=Date.now(); this._cacheStats.hits++; return c.val; }
            this._cacheStats.misses++;
            const v = this._decode(key,val); this._cachePut(this._memo,key,{raw:val,val:v},16); return v;
        } catch (e) { return defaultValue; }
    },
    set: function(key, value) {
        if (key === 'ogc_in_production_v1') { try { const D = App.Features && App.Features.Diagnostics; if (D && D._on) D.ipWrite(value); } catch (_) {} }   // [v54.849] detektor: kto i kiedy usuwa pozycje „W budowie"
        let json = JSON.stringify(value);
        if (this.COMPRESS_KEYS[key] && json.length > this.COMPRESS_MIN) {
            const p = this._pack(json);
            if (p !== null) { localStorage.setItem(key, p); this._invalidate(key,p); this._cachePut(this._lzCache,key,{raw:p,json:json},2); return; }
        }
        localStorage.setItem(key, json);
        this._invalidate(key,json);
    },
    // Zwykły JSON (tekst) wartości — także dla kluczy skompresowanych. Używane przez eksport konfiguracji (plik ma być przenośny).
    getPlain: function(key) {
        const v = localStorage.getItem(key);
        if (v !== null && v.indexOf(this.LZ_MARK) === 0) { try { return this._unpack(v); } catch (e) { return v; } }
        return v;
    },
    // Jednorazowe „odchudzenie" już zapisanych, jeszcze nieskompresowanych wartości (zapis jest krótszy od poprzedniego,
    //   więc nie może przekroczyć limitu). Ruszamy tylko poprawny JSON i tylko gdy weryfikacja się powiedzie.
    compactAll: function() {
        const res = [];
        Object.keys(this.COMPRESS_KEYS).forEach(k => {
            try {
                const raw = localStorage.getItem(k);
                if (raw === null || raw.length < this.COMPRESS_MIN || raw.indexOf(this.LZ_MARK) === 0) return;
                JSON.parse(raw);
                const t0 = Date.now(), p = this._pack(raw);
                if (!p) return;
                localStorage.setItem(k, p); this._invalidate(k); this._cachePut(this._lzCache,k,{raw:p,json:raw},2);
                res.push({ k: k, przed: raw.length, po: p.length, ms: Date.now() - t0 });
            } catch (e) { App.Logger.error('compactAll ' + k, e); }
        });
        return res;
    },
    getBool: function(key, defaultValue = false) { let val = localStorage.getItem(key); if (val === 'true') return true; if (val === 'false') return false; return defaultValue; },
    getRaw: function(key, defaultValue) { return localStorage.getItem(key) || defaultValue; },
    setRaw: function(key, value) { localStorage.setItem(key, value); this._invalidate(key,String(value)); },

    // ── Wersjonowanie schematu + migracje ──────────────────────────────
    // Rama do bezpiecznych, przyrostowych migracji kluczy między wersjami.
    // Uruchamiana raz na starcie; bez zdefiniowanych migracji tylko ustawia
    // baseline. Dodając migrację: zwiększ SCHEMA_VERSION i dopisz blok if (cur < N).
    SCHEMA_VERSION: 4,
    migrate: function() {
        try {
            let cur = parseInt(localStorage.getItem('ogc_schema_version') || '0', 10) || 0;
            if (cur >= this.SCHEMA_VERSION) return;
            if (cur < 2) { ['ogc_empire_ajax_dead_until', 'ogc_expe_deut_log', 'ogc_deut_by_mission', 'ogc_expe_deut_per'].forEach(k => { try { localStorage.removeItem(k); } catch (_) {} }); }
            if (cur < 3) { ['ogc_collect', 'ogc_collect_cfg', 'ogc_keep', 'ogc_keys_on', 'ogc_keys_bar', 'ogc_keys_fill', 'ogc_last_fleet', 'ogc_expe_chain', 'ogc_expe_cfg', 'ogc_server_top', 'ogc_acc_tab', 'ogc_fleetbox_keep_open', 'ogc_planet_style_mt', 'ogc_pl_queues', 'ogc_planet_visits'].forEach(k => { try { localStorage.removeItem(k); } catch (_) {} }); }
            if (cur < 4) { ['ogc_panel_pos', 'ogc_launcher_mode', 'ogc_ie_last_scan'].forEach(k => { try { localStorage.removeItem(k); } catch (_) {} }); }
            localStorage.setItem('ogc_schema_version', String(this.SCHEMA_VERSION));
            App.Logger.info('Storage schema baseline v' + this.SCHEMA_VERSION);
        } catch (e) { App.Logger.error('storage.migrate', e); }
    }
};

// ============================================================
//   Nie dotyczy okna / panelu samego skryptu (#customOgamePanelFull i jego okna) — one zostają bez zmian. Selektory z przedrostkiem „html ”, żeby wygrywały ze starszymi regułami.
// ============================================================
