App.Touch = { until: 0, busy: function() { return Date.now() < this.until; } };
try { const dn = () => { App.Touch.until = Date.now() + 1500; }, up = () => { App.Touch.until = Date.now() + 450; };
    ['touchstart', 'pointerdown', 'mousedown'].forEach(t => document.addEventListener(t, dn, { capture: true, passive: true }));
    ['touchend', 'touchcancel', 'pointerup', 'pointercancel', 'mouseup'].forEach(t => document.addEventListener(t, up, { capture: true, passive: true })); } catch (_) { /* bez bramki dotyku */ }
// [55.293] Profiler lokalny, bez zapisywania danych gry i bez żądań sieciowych.
App.Perf = {
    run: null, last: null, seq: 0,
    label: function(kind, ms) {
        return kind + '#' + (++this.seq) + (ms == null ? '' : ' (' + ms + ' ms)');
    },
    measure: function(label, fn, ctx, args) {
        const r = this.run; if (!r) return fn.apply(ctx, args);
        const t = performance.now(); let failed = false;
        try { return fn.apply(ctx, args); } catch (e) { failed = true; throw e; }
        finally { if (this.run === r) { try {
            const d = performance.now() - t;
            const x = r.calls[label] || (r.calls[label] = {count:0,totalMs:0,maxMs:0,errors:0});
            x.count++; x.totalMs += d; x.maxMs = Math.max(x.maxMs,d); if (failed) x.errors++;
        } catch (_) {} } }
    },
    wrap: function(obj, key, label) {
        if (!obj || typeof obj[key] !== 'function') return;
        const orig = obj[key], self = this;
        obj[key] = function() { return self.measure(label, orig, this, arguments); };
    },
    heap: function() { try { const m = performance.memory; return m && Number.isFinite(m.usedJSHeapSize) ? m.usedJSHeapSize : null; } catch (_) { return null; } },
    status: function() {
        const el = document.getElementById('ogc-perf-status'); if (!el) return;
        const r = this.run; const text = r ? 'Pomiar: ' + Math.floor((performance.now()-r.t)/1000) + ' / ' + r.seconds + ' s' : this.last ? 'Pomiar zakończony — eksportuj JSON (' + this.last.durationSeconds + ' s)' : 'Gotowy — pomiar wyłączony.';
        if (el.textContent !== text) el.textContent = text;
    },
    start: function(minutes) {
        if (this.run || ![5,15,30,60].includes(minutes)) return false;
        const r = {t:performance.now(), started:new Date().toISOString(), seconds:minutes*60, calls:Object.create(null), dom:{childList:0,attributes:0,characterData:0}, longTasks:{count:0,totalMs:0,maxMs:0}, heapStart:this.heap(), heapPeak:this.heap(), hiddenMs:0, hiddenSince:document.hidden?performance.now():null};
        this.last = null; this.run = r; r.cacheStart = App.Storage.cacheReport();
        const self = this;
        r.domByTarget = {planetPanel:{childList:0,attributes:0,characterData:0}, otherMultiTool:{childList:0,attributes:0,characterData:0}, outside:{childList:0,attributes:0,characterData:0}};
        r.consume = records => { const cache = new WeakMap(); for (const m of records) { if (!Object.prototype.hasOwnProperty.call(r.dom,m.type)) continue; r.dom[m.type]++; const t=m.target; let group=cache.get(t); if(!group){const el=t.nodeType===1?t:t.parentElement; group=el&&el.closest('#ogc-pp')?'planetPanel':el&&el.closest('[id^="ogc-"],#customOgamePanelFull,#customOgamePanelMini')?'otherMultiTool':'outside'; cache.set(t,group);} r.domByTarget[group][m.type]++; } };
        try { r.mo = new window.MutationObserver(r.consume); r.mo.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true}); } catch (_) { if (r.mo) r.mo.disconnect(); r.mo = null; }
        r.longConsume = entries => { for (const e of entries) { if(e.startTime<r.t) continue; r.longTasks.count++; r.longTasks.totalMs += e.duration; r.longTasks.maxMs = Math.max(r.longTasks.maxMs,e.duration); } };
        try { if (window.PerformanceObserver && window.PerformanceObserver.supportedEntryTypes.includes('longtask')) { r.po = new window.PerformanceObserver(list => r.longConsume(list.getEntries())); r.po.observe({entryTypes:['longtask']}); } } catch (_) { if (r.po) r.po.disconnect(); r.po = null; }
        r.visibility = () => { const n=performance.now(); if(document.hidden && r.hiddenSince===null) r.hiddenSince=n; else if(!document.hidden && r.hiddenSince!==null){r.hiddenMs+=n-r.hiddenSince;r.hiddenSince=null;} };
        document.addEventListener('visibilitychange',r.visibility);
        r.timer = __ogcSI(() => { if(self.run!==r) return; const h=self.heap(); if(h!==null) r.heapPeak=Math.max(r.heapPeak||0,h); if(performance.now()-r.t>=r.seconds*1000) self.stop('duration'); else self.status(); },1000);
        this.status(); return true;
    },
    stop: function(reason) {
        const r=this.run; if(!r) return this.last;
        this.run=null; window.clearInterval(r.timer); document.removeEventListener('visibilitychange',r.visibility);
        if(r.mo){r.consume(r.mo.takeRecords());r.mo.disconnect();} if(r.po){r.longConsume(r.po.takeRecords());r.po.disconnect();}
        const end=performance.now(), heapEnd=this.heap(); if(r.hiddenSince!==null) r.hiddenMs+=end-r.hiddenSince;
        const round=n=>Math.round(n*100)/100;
        this.last={schema:1,version:SCRIPT_VERSION,started:r.started,ended:new Date().toISOString(),reason:reason||'manual',durationSeconds:round((end-r.t)/1000),hiddenSeconds:round(r.hiddenMs/1000),viewport:{width:window.innerWidth,height:window.innerHeight},calls:Object.keys(r.calls).map(label=>{const x=r.calls[label];return {label,count:x.count,totalMs:round(x.totalMs),meanMs:round(x.totalMs/x.count),maxMs:round(x.maxMs),errors:x.errors};}).sort((a,b)=>b.totalMs-a.totalMs),domRecords:r.mo?r.dom:null,domByTarget:r.mo?r.domByTarget:null,longTasks:r.po?r.longTasks:null,heapBytes:{start:r.heapStart,end:heapEnd,peakSampled:heapEnd===null?r.heapPeak:Math.max(r.heapPeak||0,heapEnd)},notes:['Czasy synchroniczne, mogą się nakładać (wywołania zagnieżdżone).','DOM, longtask i heap dotyczą całej karty, nie tylko MultiTool.','domByTarget grupuje po położeniu celu mutacji w DOM, nie po autorze zmiany; odłączone węzły mogą trafić do outside.','Heap jest próbkowany i opcjonalny. Liczba wywołań Storage to próby, nie fizyczne zapisy.','Pomiar jednej strony; przeładowanie kończy sesję i usuwa raport z pamięci.']};
        this.last.storageCache = {start:r.cacheStart,end:App.Storage.cacheReport()};
        this.status(); return this.last;
    },
    export: function() {
        if(this.run) this.stop('export'); if(!this.last){alert('Najpierw rozpocznij pomiar wydajności.');return;}
        const url=URL.createObjectURL(new Blob([JSON.stringify(this.last,null,2)],{type:'application/json'}));
        const a=document.createElement('a');a.href=url;a.download='OGC_PERF_'+SCRIPT_VERSION+'_'+Date.now()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    },
    install: function() {
        for(const [obj,key,label] of [[App.PlanetPanel,'render','PlanetPanel.render'],[App.PlanetPanel,'_bars','PlanetPanel.ResourceCalc'],[App.PlanetPanel,'_fo','PlanetPanel.ResourceFormat'],[App.PlanetPanel,'_patchResources','PlanetPanel.ResourceDOM'],[App.PlanetPanel,'_morph','PlanetPanel.DOMMorph'],[App.PlanetPanel,'_measure','PlanetPanel.LayoutMeasure'],[App.PlanetPanel,'_place','PlanetPanel.LayoutPlace'],[App.PlanetPanel,'_align','PlanetPanel.LayoutAlign'],[App.Dash,'data','Dash.data'],[App.Dash,'html','Dash.html'],[App.Dash,'_patchTiles','Dash.DOMPatch'],[App.Dash,'_tickCountdowns','Dash.Countdowns'],[App.Core,'engine','Core.engine'],[App.UI,'renderStats','UI.renderStats'],[App.GameStyle,'inject','GameStyle.inject'],[App.Storage,'set','Storage.set'],[App.Storage,'setRaw','Storage.setRaw'],[App.Features.Passive,'readEmpire','Passive.readEmpire'],[App.Features.Passive,'rebuildEmpireTotals','Passive.rebuildEmpireTotals']]) this.wrap(obj,key,label);
        window.addEventListener('pagehide',()=>{if(this.run)this.stop('pagehide');});
    }
};
const setInterval = (fn, ms, ...a) => {
    if (typeof fn !== 'function') return __ogcSI(fn, ms, ...a);
    const label=App.Perf.label(fn._ogcPerfName || 'timer',ms), gated=ms>=250&&ms<=3000;
    return __ogcSI(function(){if(gated&&App.Touch.busy())return;return App.Perf.measure(label,fn,this,arguments);},ms,...a);
};

const namedInterval = (name, fn, ms, ...args) => { fn._ogcPerfName = name; return setInterval(fn, ms, ...args); };

// ── Lekki logger (odporność) ───────────────────────────────────────────
// Błędy parserów DOM nie mogą wywalać całego panelu — logujemy i degradujemy
// łagodnie. Verbose (info) domyślnie wyłączone; włącz: localStorage ogc_debug=1
