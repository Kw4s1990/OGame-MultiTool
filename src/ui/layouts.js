App.Layouts = {
    KEY: 'ogc_layouts',
    WIN: function() {
        const F = App.Features, P = App.WinPin, op = {}; (P.W || []).forEach(w => { op[w.k] = w.open; });
        return App.WinFrame.W.map(w => ({ k: w.k, sel: w.sel, close: w.close,
            open: w.k === 'amort' ? () => F.Amort && F.Amort.open() : w.k === 'anom' ? () => F.Anom && F.Anom.open() : op[w.k] }));
    },
    list: function() { const a = App.Storage.get(this.KEY, []); return Array.isArray(a) ? a : []; },
    _box: function(el) { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), wd: Math.round(r.width), h: Math.round(r.height) }; },
    capture: function() {
        const w = [], d = [];
        this.WIN().forEach(x => { const el = document.querySelector(x.sel); if (el && App.WinPin._vis(el)) w.push(Object.assign({ k: x.k }, this._box(el))); });
        const D = App.Detach; if (D) D.S.forEach(s => { if (D.on(s.k) && D.win[s.k]) d.push(Object.assign({ k: s.k }, this._box(D.win[s.k].el))); });
        return { w: w, d: d };
    },
    save: function(name) {
        name = String(name || '').trim().slice(0, 30) || ('Układ ' + (this.list().length + 1)); const c = this.capture();
        const L = this.list().filter(x => x.n !== name); L.push({ n: name, ts: Date.now(), w: c.w, d: c.d }); App.Storage.set(this.KEY, L.slice(-12)); return c;
    },
    remove: function(i) { const L = this.list(); L.splice(i, 1); App.Storage.set(this.KEY, L); },
    _place: function(el, b, sizeToo) {
        const l = Math.max(0, Math.min(b.l, window.innerWidth - 80)), t = Math.max(0, Math.min(b.t, window.innerHeight - 40));
        el.style.transform = 'none'; el.style.left = l + 'px'; el.style.top = t + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
        if (sizeToo && b.wd > 0) { el.style.boxSizing = 'border-box'; el.style.width = Math.min(b.wd, window.innerWidth - 8) + 'px'; if (b.h > 0) { el.style.height = Math.min(b.h, window.innerHeight - 8) + 'px'; el.style.maxHeight = 'none'; } }
    },
    restore: function(i) {
        const L = this.list()[i]; if (!L) return; const want = {}; (L.w || []).forEach(x => { want[x.k] = x; });
        this.WIN().forEach(x => {
            const el = document.querySelector(x.sel), vis = !!(el && App.WinPin._vis(el)), b = want[x.k];
            if (vis && !b) { const c = el.querySelector(x.close); if (c) c.click(); return; }
            if (!b) return; if (!vis && x.open) { try { x.open(); } catch (e) { App.Logger.error('Layouts.open ' + x.k, e); } }
            setTimeout(() => { const e2 = document.querySelector(x.sel); if (!e2) return; this._place(e2, b, x.k === 'amort' || x.k === 'anom');
                if (x.k === 'amort' || x.k === 'anom') { App.Storage.set('ogc_' + x.k + '_pos', { l: e2.style.left, t: e2.style.top }); App.Storage.set('ogc_' + x.k + '_size', { w: e2.offsetWidth, h: e2.offsetHeight }); }
                else App.WinPin.set(x.k, { l: e2.style.left, t: e2.style.top }); }, 250);
        });
        const D = App.Detach; if (D) { const wd = {}; (L.d || []).forEach(x => { wd[x.k] = x; });
            D.S.forEach(s => { const b = wd[s.k];
                if (!b) { if (D.on(s.k)) D.dock(s.k); return; }
                if (!D.on(s.k)) D.detach(s.k); const w = D.win[s.k]; if (w) { this._place(w.el, b, true); D.set(s.k, { l: w.el.style.left, t: w.el.style.top, w: w.el.offsetWidth, h: w.el.offsetHeight }); } }); }
    },
    _esc: function(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); },
    popHtml: function() {
        const L = this.list(), c = this.capture(), n = c.w.length + c.d.length;
        return '<div class="h">🗔 Układy okien</div>' + (L.length ? L.map((x, i) => '<div class="r"><button type="button" data-ly="' + i + '" title="Przywróć: ' + this._esc(x.n) + ' — ' + ((x.w || []).length + (x.d || []).length) + ' okien">' + this._esc(x.n) + ' <em>' + ((x.w || []).length + (x.d || []).length) + '</em></button><button type="button" class="x" data-lyx="' + i + '" aria-label="Usuń układ">✕</button></div>').join('') : '<div class="e">Brak zapisanych układów.</div>')
            + '<div class="s"><input type="text" id="ogc-ly-name" maxlength="30" placeholder="Nazwa, np. Rano" aria-label="Nazwa układu"><button type="button" data-lysave="1"' + (n ? '' : ' disabled') + '>Zapisz (' + n + ')</button></div>'
            + '<div class="e">Zapisuje otwarte okna i wypięte sekcje z ich miejscem i rozmiarem.</div>';
    },
    css: '#ogc-layouts-pop{position:fixed;z-index:var(--ogc-layer-modal,2147483000);width:250px;padding:9px;border-radius:9px;background:#060c16;border:1px solid #2a4a72;box-shadow:0 12px 36px rgba(0,0,0,.8);font:11px Arial,sans-serif;color:#cbdcf0}'
        + '#ogc-layouts-pop .h{font-weight:700;color:#fff;margin-bottom:6px}#ogc-layouts-pop .r{display:flex;gap:4px;margin-bottom:4px}#ogc-layouts-pop button{all:unset;box-sizing:border-box;cursor:pointer;padding:7px 9px;border-radius:6px;border:1px solid #1d3550;background:#0b1524;color:#cbdcf0;font:11px Arial,sans-serif}'
        + '#ogc-layouts-pop .r button:first-child{flex:1}#ogc-layouts-pop em{font-style:normal;color:#8fa3b8;font-size:10px}#ogc-layouts-pop .x{color:#ff6b7a}#ogc-layouts-pop .s{display:flex;gap:4px;margin-top:6px}'
        + '#ogc-layouts-pop input{flex:1;min-width:0;padding:6px 8px;border-radius:6px;border:1px solid #1d3550;background:#0b1524;color:#fff;font:11px Arial,sans-serif}#ogc-layouts-pop button[disabled]{opacity:.45;cursor:default}#ogc-layouts-pop .e{color:#8fa3b8;font-size:10px;margin-top:4px}',
    toggle: function(btn) {
        let p = document.getElementById('ogc-layouts-pop'); if (p) { p.remove(); return; }
        if (!document.getElementById('ogc-layouts-css')) { const st = document.createElement('style'); st.id = 'ogc-layouts-css'; st.textContent = this.css; document.head.appendChild(st); }
        p = document.createElement('div'); p.id = 'ogc-layouts-pop'; p.innerHTML = this.popHtml(); document.body.appendChild(p);
        const r = btn.getBoundingClientRect(); p.style.left = Math.max(4, Math.min(r.left, window.innerWidth - 258)) + 'px'; p.style.top = Math.min(r.bottom + 4, window.innerHeight - p.offsetHeight - 4) + 'px';
        p.addEventListener('mousedown', e => e.stopPropagation());
        p.addEventListener('click', e => { e.stopPropagation(); const t = e.target.closest('button'); if (!t) return;
            if (t.hasAttribute('data-lysave')) { this.save((p.querySelector('#ogc-ly-name') || {}).value); p.innerHTML = this.popHtml(); }
            else if (t.hasAttribute('data-lyx')) { this.remove(+t.getAttribute('data-lyx')); p.innerHTML = this.popHtml(); }
            else if (t.hasAttribute('data-ly')) { this.restore(+t.getAttribute('data-ly')); p.remove(); } });
        setTimeout(() => { const off = e => { if (!p.contains(e.target) && e.target !== btn && !btn.contains(e.target)) { p.remove(); document.removeEventListener('mousedown', off, true); } }; document.addEventListener('mousedown', off, true); }, 0);
    }
};

// ============================================================
//   Bonusy = ta sama sekcja Formy życia co w panelu (kopia z tymi samymi kliknięciami — lista App.UI._statsL).
// ============================================================
