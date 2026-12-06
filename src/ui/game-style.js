App.GameStyle = {
    btn: function() {
        return 'box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;min-height:24px;padding:3px 7px;border-radius:6px;border:1px solid rgba(56,189,248,.45);outline:none;cursor:pointer;user-select:none;text-decoration:none;white-space:nowrap;'
            + 'font:700 11px/1.15 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ogc-gs-text,#e6f6ff);background-color:var(--ogc-gs-bg,#12161c);'
            + 'background-image:linear-gradient(180deg,rgba(24,29,36,.96) 0%,rgba(14,18,23,.97) 100%);background-size:100% 100%;background-position:0 0;'
            + 'box-shadow:0 0 6px rgba(56,189,248,.22),inset 0 1px 0 rgba(255,255,255,.16),inset 0 -1px 2px rgba(0,0,0,.65);transition:border-color .15s ease,box-shadow .15s ease,transform .08s ease,color .15s ease;';
    },
    HOVER: 'color:#fff;border-color:var(--ogc-gs-accent,#38bdf8);box-shadow:0 0 12px rgba(56,189,248,.48),0 0 3px rgba(56,189,248,.8),inset 0 1px 0 rgba(255,255,255,.26),inset 0 -1px 2px rgba(0,0,0,.65);',
    PRESS: 'transform:translateY(1px);background-color:#0e151e;box-shadow:0 0 6px rgba(56,189,248,.35),inset 0 2px 5px rgba(0,0,0,.75);',
    ON: 'color:var(--ogc-gs-success-text,#d9ffe6);border-color:var(--ogc-gs-success,#2fae6a);background-color:#11241c;background-image:linear-gradient(180deg,rgba(24,92,58,.92) 0%,rgba(11,26,19,.96) 100%);box-shadow:0 0 9px rgba(47,174,106,.42),inset 0 1px 0 rgba(255,255,255,.16),inset 0 -1px 2px rgba(0,0,0,.65);',
    info: function() {
        return 'box-sizing:border-box;border-radius:6px;border:1px solid rgba(56,189,248,.34);color:#dcebf7;background-color:var(--ogc-gs-bg,#12161c);'
            + 'background-image:linear-gradient(180deg,rgba(19,23,29,.95) 0%,rgba(14,18,23,.96) 100%);background-size:100% 100%;background-position:0 0;'
            + 'box-shadow:0 0 8px rgba(56,189,248,.14),inset 0 1px 0 rgba(255,255,255,.1),inset 0 -1px 2px rgba(0,0,0,.65);';
    },
    card: function() {
        return 'background-color:var(--ogc-gs-bg,#12161c);background-image:linear-gradient(180deg,rgba(20,25,31,.95) 0%,rgba(14,18,23,.97) 100%);background-size:100% 100%;background-position:0 0;'
            + 'border:1px solid rgba(56,189,248,.28);border-radius:8px;box-shadow:0 0 8px rgba(56,189,248,.1),inset 0 1px 0 rgba(255,255,255,.12);transition:border-color .15s ease,box-shadow .15s ease;';
    },
    css: function() {
        const B = this.btn(), H = this.HOVER, P = this.PRESS, O = this.ON;
        const btns = ['html .ogc-goal-add', 'html #ogc-keys-bar button', 'html #ogc-pp .otb a', 'html #ogc-pp .gb .ogc-gpb', 'html #technologydetails .ogc-act i'];
        return ':root{--ogc-gs-bg:#12161c;--ogc-gs-accent:#38bdf8;--ogc-gs-text:#e6f6ff;--ogc-gs-success:#2fae6a;--ogc-gs-warning-text:#fde9b0;--ogc-gs-danger-text:#ffd5d5;--ogc-gs-success-text:#d9ffe6;--ogc-gs-accent-light:#7dd3fc;--ogc-layer-shortcut:2147482000;--ogc-layer-floating:2147482500;--ogc-layer-modal:2147483000;--ogc-layer-popup:9999999;--ogc-layer-notice:1000002;}' + btns.map(s => s + '{' + B + '}').join('')
            + btns.map(s => s + ':focus-visible{outline:2px solid var(--ogc-gs-accent,#38bdf8);outline-offset:2px}').join('')
            + btns.map(s => s + ':hover{' + H + '}').join('') + btns.map(s => s + ':active{' + P + '}').join('')
            + 'html .ogc-goal-add.on,html #ogc-pp .otb a.on{' + O + '}'
            // warianty rozmiarów (zachowują dotychczasowy układ)
            + 'html #ogc-pp .otb a{min-height:0;padding:0;gap:0}'
            + 'html #ogc-pp .gb .ogc-gpb{min-height:0;padding:1px 5px;font-size:11px}'
            + 'html #technologydetails .ogc-act i{min-height:0;padding:0;border-radius:6px;height:22px;box-shadow:0 0 5px rgba(56,189,248,.2),inset 0 1px 0 rgba(255,255,255,.14)}html #technologydetails .ogc-act i.on{' + O + '}html #technologydetails .ogc-act i.off{opacity:.3}'
            // bloki informacyjne
            + 'html #ogc-cp,html #ogc-goal-pop{' + this.info() + '}'
            + 'html #ogc-cp .c,html #ogc-cp .f span,html #ogc-cp .hc{background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.14)}'
            // karty planet i księżyców (panel planet, tryb o) + kafle
            + 'html #ogc-pp .r.o .zl,html #ogc-pp .r.o .zr,html #ogc-pp .tile{' + this.card() + '}'
            + 'html #ogc-pp .r.o .zl,html #ogc-pp .r.o .zr{box-shadow:none}'
            + 'html #ogc-pp .tile:hover,html #ogc-pp .tile.cur{border-color:var(--ogc-gs-accent,#38bdf8);box-shadow:0 0 14px rgba(56,189,248,.38),inset 0 1px 0 rgba(255,255,255,.22)}'
            + 'html #ogc-pp .r.o .zl:hover,html #ogc-pp .r.o a.zr:hover{border-color:rgba(56,189,248,.65);box-shadow:none}html #ogc-pp .r.o .zl.on{box-shadow:none}'
            + 'html #ogc-pp .r.o .zr:has(.omo.on){border:1px solid var(--ogc-gs-success,#2fae6a);background-color:#10241b;background-image:linear-gradient(180deg,rgba(24,92,58,.92) 0%,rgba(11,26,19,.97) 100%);box-shadow:none}'
            + 'html #ogc-pp .r.o .zl.gl,html #ogc-pp .r.o .zl.on.gl{border-color:#f2b84a;box-shadow:none}'
            + 'html #ogc-pp .r.o,html #ogc-pp .r.o.cur{border:0!important;outline:0!important;box-shadow:none!important;background:transparent!important}html #ogc-pp .r.o>a:is(.zl,.zr){box-shadow:none!important;outline:none!important}html #ogc-pp .r.o>a:is(.zl,.zr)>:is(.opl,.omo),html #ogc-pp .r.o>a:is(.zl,.zr)>:is(.opl,.omo)>img{border:0!important;outline:0!important;box-shadow:none!important;filter:none!important}html #ogc-pp .r.o>a.zl.on{border-color:rgba(56,189,248,.28)!important;background-image:linear-gradient(180deg,#22394a,#152531)}html #ogc-pp .r.o>a.zr:is(.on,:has(.omo.on)){border-color:var(--ogc-gs-success,#2fae6a)!important}html #ogc-pp .r.o>a.zl.gl{border-color:#f2b84a!important}html #ogc-pp .r.o>a:is(.zl,.zr):focus-visible{outline:none!important;border-color:#e6f6ff!important;border-style:dashed!important}html #ogc-pp .r.o>a:is(.zl,.zr){border-width:1px!important;filter:none!important}html #ogc-pp .r.o>a:is(.zl,.zr):is(.on,.gl){background-color:#172631}html #ogc-pp .r.o>a:is(.zl,.zr).gl{border-color:#f2b84a!important}'
            // Separate active planet/moon: subtle glow, no geometry change.
            + 'html #ogc-pp .r.o>a.zl.on{--ogc-pp-glow:56,189,248;border-color:#38bdf8!important;background-image:linear-gradient(180deg,#19374b,#112330);box-shadow:0 0 4px rgba(56,189,248,.26)!important}'
            + 'html #ogc-pp .r.o>a.zr.on:not(.nomoon){--ogc-pp-glow:63,212,138;border-color:#3fd48a!important;background-image:linear-gradient(180deg,#183d30,#10251d);box-shadow:0 0 4px rgba(63,212,138,.26)!important}'
            + 'html #ogc-pp .r.o>a.zl.on.gl{box-shadow:0 0 4px rgba(56,189,248,.26),inset 0 0 0 1px rgba(242,184,74,.65)!important}'
            + 'html #ogc-pp .r.o>a:is(.zl,.zr).on::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 8px rgba(var(--ogc-pp-glow),.42);opacity:.45;animation:ogcpp-active-glow 3.8s ease-in-out infinite}'
            + '@keyframes ogcpp-active-glow{0%,100%{opacity:.45}50%{opacity:.9}}@media(prefers-reduced-motion:reduce){html #ogc-pp .r.o>a:is(.zl,.zr).on::after{animation:none;opacity:.65}}'
            + 'html #ogc-pp .r.o>a:is(.zl,.zr).on:focus-visible{border-color:#e6f6ff!important;border-style:dashed!important}'
            // panel kosztów: większe, równe komórki i czytelne odstępy
            + 'html #ogc-cp{padding:8px 8px 7px}html #ogc-cp .h,html #ogc-cp .r{grid-template-columns:34px repeat(3,minmax(0,1fr));gap:4px}html #ogc-cp .r{margin-top:4px}html #ogc-cp .h{margin-bottom:5px}'
            + 'html #ogc-cp .c,html #ogc-cp .hc{height:24px;border-radius:6px;font-size:12px}html #ogc-cp .hc{font-weight:800;color:#bfe9ff;background:rgba(56,189,248,.1);border-color:rgba(56,189,248,.28)}'
            + 'html #ogc-cp .r:last-of-type{margin-top:7px;padding-top:6px;border-top:1px solid rgba(148,163,184,.2)}html #ogc-cp .ic{height:24px}'
            + 'html #ogc-cp .f{gap:5px;margin-top:8px}html #ogc-cp .f span{height:24px;padding:0 10px;border-radius:6px;font-size:12px}'
            + 'html #ogc-cp .f .w{flex:1 1 100%;justify-content:center;background:rgba(251,191,36,.1);border-color:rgba(251,191,36,.45);color:var(--ogc-gs-warning-text,#fde9b0)}'
            // księżyce w panelu planet: stała szerokość (bez poszerzania przy statkach / surowcach)
            + 'html #ogc-pp .r.o .zr{width:78px;min-width:78px;max-width:78px;overflow:hidden}'
            // kafel statystyk dnia pod menu i podsumowanie konta pod planetami
            + 'html #ogc-mini,html #ogc-pp .rcp{' + this.info() + '}html #ogc-mini:hover{border-color:var(--ogc-gs-accent,#38bdf8);box-shadow:0 0 14px rgba(56,189,248,.38),inset 0 1px 0 rgba(255,255,255,.18)}'
            + 'html #ogc-mini .t,html #ogc-pp .rcp .rr{background:rgba(15,23,42,.55);border:1px solid rgba(148,163,184,.14);border-radius:5px}html #ogc-pp .rcp .rr{padding:0 6px}'
            + 'html #ogc-mini h3{color:var(--ogc-gs-accent-light,#7dd3fc)}'
            // komunikaty (toasty / paski informacyjne) — pozycja zostaje inline, wygląd stąd
            + 'html .ogc-toast{' + this.info() + 'padding:8px 14px;border-radius:8px;border-color:rgba(56,189,248,.5);color:var(--ogc-gs-text,#e6f6ff);font:700 12px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 0 14px rgba(56,189,248,.35),0 6px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14)}'
            + 'html .ogc-toast.warn{border-color:rgba(251,191,36,.6);color:var(--ogc-gs-warning-text,#fde9b0);box-shadow:0 0 14px rgba(251,191,36,.32),0 6px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14)}'
            + 'html .ogc-toast.ok{border-color:var(--ogc-gs-success,#2fae6a);color:var(--ogc-gs-success-text,#d9ffe6);box-shadow:0 0 14px rgba(47,174,106,.4),0 6px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14)}'
            + 'html .ogc-toast.bad{border-color:rgba(248,113,113,.6);color:var(--ogc-gs-danger-text,#ffd5d5);box-shadow:0 0 14px rgba(248,113,113,.32),0 6px 24px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.14)}'
            // pasek ładowania panelu planet
            + 'html #ogc-pp .opg{height:3px;background:rgba(15,23,42,.9);border-radius:999px;box-shadow:0 0 0 1px rgba(148,163,184,.14)}html #ogc-pp .opg u{background:linear-gradient(90deg,var(--ogc-gs-accent,#38bdf8),var(--ogc-gs-accent-light,#7dd3fc));box-shadow:0 0 8px rgba(56,189,248,.7);border-radius:999px}'
            // mikro-paski surowców
            + 'html #ogc-pp .r.o .ores i,html #ogc-pp .res i{border-radius:999px;overflow:hidden;background:rgba(15,23,42,.9);box-shadow:0 0 0 1px rgba(148,163,184,.14)}html #ogc-pp .r.o .ores u,html #ogc-pp .res u{border-radius:999px}'
            + ':is(#ogc-keys-dlg,#ogc-lim-dlg,#ogc-tags-dlg,#ogc-tagpal) :is(button,input,select,a):focus-visible{outline:2px solid var(--ogc-gs-accent,#38bdf8);outline-offset:-2px}'
            + '@supports(height:100dvh){#ogc-keys-dlg .kb,#ogc-lim-dlg .lb,#ogc-tags-dlg .tb{max-height:calc(100dvh - 30px)}}'
            + '#ogc-keys-dlg .kb,#ogc-lim-dlg .lb,#ogc-tags-dlg .tb{box-sizing:border-box;min-width:0}#ogc-keys-dlg .kl,#ogc-lim-dlg .ll,#ogc-tags-dlg .tl{min-height:0;overscroll-behavior:contain}'
            + '@media(max-width:480px){#ogc-keys-dlg .kf,#ogc-lim-dlg .lf,#ogc-tags-dlg .tt{flex-wrap:wrap}#ogc-keys-dlg .kr .n{min-width:0;overflow-wrap:anywhere}#ogc-lim-dlg td.n{overflow-wrap:anywhere}#ogc-lim-dlg td input{min-width:0}}'
            + '@media(prefers-reduced-motion:reduce){html .ogc-goal-add,html #ogc-keys-bar button,html #ogc-keys-bar button::after,html #ogc-pp .otb a,html #ogc-pp .tile,html #ogc-pp .r.o .zl,html #ogc-pp .r.o .zr{transition:none}}';
    },
    fx: function() {
        const rd = (sel, def) => { try { const e = document.querySelector(sel); const c = e && getComputedStyle(e).color; return c && c !== 'rgba(0, 0, 0, 0)' ? c : def; } catch (_) { return def; } };
        const fr = rd('#eventContent .friendly, #eventContent .eventFleet .friendly, .eventFleet .friendly', '#99cc00'), ne = rd('#eventContent .neutral, .eventFleet .neutral', '#f48406'), ho = rd('#eventContent .hostile, .eventFleet .hostile', '#ff3b3b');
        return 'html #ogc-pp .ag.o,html #ogc-pp .ag.b{color:' + fr + '}html #ogc-pp .ag.t{color:' + ne + '}html #ogc-pp .ag.h{color:' + ho + '}';
    },
    inject: function() {
        try { let st = document.getElementById('ogc-gs-css'); const c = this._cachedCss || (this._cachedCss = this.css()); if (!st) { st = document.createElement('style'); st.id = 'ogc-gs-css'; (document.head || document.documentElement).appendChild(st); } if (st.textContent !== c) st.textContent = c; } catch (_) { /* bez ujednoliconego stylu */ }
    }
};
App.GameStyle.inject(); namedInterval('GameStyle.ensure', () => { if (!document.getElementById('ogc-gs-css')) App.GameStyle.inject(); }, 6000);
// ============================================================
// UTILS — pomocnicze funkcje (formatowanie, parsowanie, obliczenia)
// ============================================================
