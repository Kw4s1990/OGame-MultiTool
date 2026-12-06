// ============================================================
//  [55.333] Ranking: przyrost punktów gracza względem wcześniejszej migawki
//  Dane: publiczne highscore.xml (jedno pobranie po wejściu na stronę rankingu; zero zapytań w tle).
//  Migawki trzymane w IndexedDB (max 8 na typ rankingu, nowa najwyżej raz na ~20 h). Przełącznik: ogc_hs_delta ('false' = wyłączone).
// ============================================================
App.HsDelta = {
    ON_KEY: 'ogc_hs_delta', DB: 'ogc_hs_delta', MAX: 8, MIN_AGE: 6 * 3600e3, NEW_AGE: 20 * 3600e3,
    on: function() { return App.Storage.getRaw(this.ON_KEY, 'true') !== 'false'; },
    _idb: function() { return new Promise((res, rej) => { const r = indexedDB.open(this.DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
    _get: async function(t) { try { const db = await this._idb(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get('t' + t); q.onsuccess = () => res(q.result || []); q.onerror = () => res([]); }); } catch (_) { return []; } },
    _put: async function(t, v) { try { const db = await this._idb(); await new Promise(res => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, 't' + t); tx.oncomplete = () => res(); tx.onerror = () => res(); }); } catch (_) { /* brak IndexedDB */ } },
    fmt: function(d) { return (d > 0 ? '+' : d < 0 ? '-' : '') + Math.abs(Math.round(d)).toLocaleString('de-DE'); },   /* pełna liczba z kropkami, jak w OGLight */
    _type: function() { const m = /[?&]type=(\d+)/.exec(location.search); return m ? m[1] : '0'; },
    _applicable: function() { return /component=highscore/i.test(location.search) && !/[?&]category=2/.test(location.search) && !!document.getElementById('ranks'); },
    refresh: async function() {
        if (!this._applicable()) return;
        const t = this._type(), now = Date.now();
        const r = await fetch(location.origin + '/api/highscore.xml?category=1&type=' + t, { credentials: 'omit' }); if (!r.ok) return;
        const doc = new DOMParser().parseFromString(await r.text(), 'text/xml'), cur = {};
        doc.querySelectorAll('player').forEach(p => { cur[p.getAttribute('id')] = +p.getAttribute('score') || 0; });
        if (!Object.keys(cur).length) return;
        const snaps = await this._get(t), base = snaps.filter(x => now - x.ts >= this.MIN_AGE).sort((a, b) => b.ts - a.ts)[0] || null;
        this._st = { t: t, cur: cur, base: base };
        if (!snaps.length || now - snaps[snaps.length - 1].ts > this.NEW_AGE) { snaps.push({ ts: now, s: cur }); await this._put(t, snaps.slice(-this.MAX)); }
        this.annotate();
    },
    annotate: function() {
        const S = this._st; if (!S || !S.base || !this.on() || S.t !== this._type()) return;
        const when = new Date(S.base.ts), tip = 'Zmiana punktów od migawki z ' + when.toLocaleDateString('pl-PL') + ' ' + when.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
        const hd = document.querySelector('#ranks thead td.score, #ranks thead th.score, #ranks td.score'); if (hd && !hd.querySelector('.ogc-hs-h') && !/^d/.test(hd.textContent.trim())) { const h = document.createElement('span'); h.className = 'ogc-hs-h'; h.textContent = ' (Δ ' + Math.max(1, Math.floor((Date.now() - S.base.ts) / 36e5)) + 'g)'; hd.appendChild(h); }
        document.querySelectorAll('#ranks tbody tr[id^="position"]').forEach(tr => {
            const id = tr.id.slice(8), td = tr.querySelector('td.score'); if (!td || tr.querySelector('.ogc-hs-d')) return;
            if (!(id in S.base.s) || !(id in S.cur)) return;
            const d = S.cur[id] - S.base.s[id], el = document.createElement('small'); el.className = 'ogc-hs-d'; el.textContent = this.fmt(d); el.title = tip;
            el.style.cssText = 'display:block;font-size:10px;font-weight:700;letter-spacing:0;color:' + (d > 0 ? '#63e0a1' : d < 0 ? '#ff6b7a' : '#8298af'); td.appendChild(el);
        });
    },
    setup: function() {
        if (!this._applicable() || !this.on()) return;
        let busy = false; const go = () => { if (busy) return; busy = true; this.refresh().catch(e => App.Logger.error('HsDelta', e)).finally(() => { busy = false; }); };
        go(); let last = this._type();
        setInterval(() => { if (this._type() !== last) { last = this._type(); go(); } else this.annotate(); }, 1500);   // zmiana zakładki / strony rankingu podmienia wiersze
    }
};
