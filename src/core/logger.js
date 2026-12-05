App.Logger = {
    _p: '[OGMonitor]',
    //   zgłoszenie problemu nie wymagało otwierania konsoli.
    _buf: [],
    _push: function(lvl, label, e) {
        try {
            this._buf.push({ t: new Date().toISOString(), lvl: lvl, label: String(label).slice(0, 80),
                msg: String((e && e.message) || e || '').slice(0, 300), stack: (e && e.stack) ? String(e.stack).split('\n').slice(0, 3).join(' | ').slice(0, 300) : '' });
            if (this._buf.length > 40) this._buf.shift();
            try { if (App.Features && App.Features.Diagnostics) App.Features.Diagnostics.log('err', { l: String(label).slice(0, 60), m: String((e && e.message) || e || '').slice(0, 160) }); } catch (_) {}   // [v54.846]
        } catch (_) {}
    },
    error: function(label, e) { this._push('error', label, e); try { console.error(this._p, label, e); } catch (_) {} },
    warn:  function(label, e) { this._push('warn', label, e); try { console.warn(this._p, label, e); } catch (_) {} },
    info:  function() { try { if (localStorage.getItem('ogc_debug') === '1') console.log(this._p, ...arguments); } catch (_) {} },
};

// ============================================================
//   App.Checklist — [v54.661] zadania konfiguracyjne wymagające akcji użytkownika
//   (BEZ odświeżania imperium — to i tak jest cykliczne, na żądanie).
//   Każde zadanie: done() = czy gotowe, go() = przeniesienie w odpowiednie miejsce.
// ============================================================
