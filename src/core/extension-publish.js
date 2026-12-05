App.Ext = {
    KEYS: ['floty', 'cele', 'zwrot', 'ekspe', 'anom', 'imperium', 'punkty', 'wydarz', 'budowa'],
    _sig: '', _last: 0,
    snapshot: function() {
        const D = App.Dash.data(), now = App.Dash._now(), s = { t: Date.now(), tiles: {}, ver: SCRIPT_VERSION, st: App.Storage.getRaw('ogc_ext_style', 'default') };
        this.KEYS.forEach(k => { const d = D[k]; if (d) s.tiles[k] = { v: String(d.v == null ? '' : d.v).slice(0, 40), s: String(d.s || '').slice(0, 160), w: d.warn || '', in: d.arr ? Math.max(0, Math.round(d.arr - now)) : null }; });
        s.hostile = D.hostile ? { n: D.hostile.n, in: Math.max(0, Math.round(D.hostile.arr - now)), s: String(D.hostile.s || '').slice(0, 80) } : null;
        const SL = App.Dash.slots(); if (SL && SL.e) s.slots = { e: SL.e, f: SL.f || null };
        try { s.planet = String((document.querySelector('meta[name="ogame-planet-name"]') || {}).content || ''); } catch (_) { s.planet = ''; }
        return s;
    },
    publish: function() {
        if (!window.__MT_EXT__ || typeof GM_setValue !== 'function') return;
        const s = this.snapshot(), c = JSON.parse(JSON.stringify(s)); c.t = 0; c.hostile && (c.hostile.in = 0); Object.keys(c.tiles).forEach(k => { c.tiles[k].in = null; });
        const sig = JSON.stringify(c), n = Date.now();
        if (sig === this._sig && n - this._last < 15000) return;   // bez zmian — tylko puls co 15 s
        this._sig = sig; this._last = n; GM_setValue('__mt_snapshot', s);
    },
    setup: function() {
        if (!window.__MT_EXT__) return;
        const run = () => { try { this.publish(); } catch (e) { App.Logger.error('Ext.publish', e); } };
        document.addEventListener('change', ev => { const s = ev.target; if (s && s.id === 'ogc-set-extst') { App.Storage.setRaw('ogc_ext_style', s.value === 'ogi' ? 'ogi' : 'default'); run(); } }, true);   // [55.175] styl popupu i panelu bocznego
        run(); setInterval(run, 3000); document.addEventListener('visibilitychange', run);
    }
};
// ============================================================
//   gra (domyślnie) = lista z gry albo OGLight, bez zmian. Wygląd MultiTool:
//     a = zwarty (wiersz: planeta, nazwa, surowce z paskami magazynu | księżyc) · b = rozszerzony (dwie linie: stany, ostrzeżenia, odliczanie)
//     o = jak OGLight (dwie ciemne karty w rzędzie: planeta z surowcami | księżyc z liczbami, pasek ikon u góry, strzałki lotów poza panelem — wygląd odtworzony własnym kodem)
//     c = Orbita (pierścienie magazynów wokół planety) · d = Szklane karty (rozmyte tło z obrazu planety) · e = Siatka (kafelki 3 w rzędzie, wszystkie planety bez przewijania)
//   [55.160] Wiersz = dwie strefy: lewa → planeta, prawa (księżyc, za pionową kreską) → księżyc.
//   [55.160] Loty w osobnej KOLUMNIE po prawej, poza panelem (Opcje: „Kolumna lotów”): znaczki z miniaturą ciała (planeta / księżyc), którego lot dotyczy;
//     → wychodzące (zielone), ← powrót (niebieskie), ! wrogie (czerwone), ◎ dolot własnej floty (żółte); w Siatce kolumna to lista najbliższych lotów. Bez kolumny znaczki stoją w panelu.
//   Panel rysuje się od razu z pamięci skryptu (ostatnia lista planet z gry), więc po przeładowaniu nic nie doskakuje.
//   Zapis: ogc_pp_mode = gra | a | b | c | d | e · ogc_pp_rail (kolumna lotów) · ogc_pp_cache (lista planet) · ogc_pp_top / ogc_pp_dx (położenie) · ogc_pp_collapsed.
// ============================================================
