App.TimeEngine = {
    readDuration: function(el) {
        if (!el) return 0; const iso = el.getAttribute && (el.getAttribute('datetime') || ''), m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(iso);
        if (m && iso.length > 1) return ((+m[1] || 0) * 604800 + (+m[2] || 0) * 86400 + (+m[3] || 0) * 3600 + (+m[4] || 0) * 60 + (+m[5] || 0));
        const raw = el.getAttribute?.('data-value');
        if (/^\d+(?:\.\d+)?$/.test(raw || '') && Number(raw)>0) return Number(raw);
        const t = String(el.textContent || '').replace(/\([^)]*\)/g,'').toLowerCase().replace(/ /g, ' '); let sec = 0, hit = false;
        t.replace(/(\d+)\s*(tyg|t|w|d|g|h|min|m|sek|s)\b\.?/g, (_, n, u) => { hit = true; sec += (+n) * ({ tyg: 604800, t: 604800, w: 604800, d: 86400, g: 3600, h: 3600, min: 60, m: 60, sek: 1, s: 1 }[u] || 0); return ''; });
        return hit ? sec : 0;
    },
    hours(x,{economy = 1,researchSpeed = 1,buildings = {},labNet = 0,reduction = 0} = {}) {
        const L = x.to || x.from + 1;
        const c = x.cost || {}, mc = (c.m || 0) + (c.c || 0);
        const speed = Number(economy) > 0 ? Number(economy) : 1;
        const research = Number(researchSpeed) > 0 ? Number(researchSpeed) : 1;
        const boost = (1 + (parseInt(buildings['14'],10) || 0)) * 2 ** (parseInt(buildings['15'],10) || 0);
        const mult = 1 - Math.min(1,Math.max(0,Number(reduction) || 0));
        if (x.type === 'mine' || x.type === 'anom') {
            const divisor = Math.max(1,4 - L / 2);
            return {h:mc / (2500 * boost * speed * divisor) * mult,approx:true};
        }
        if (x.type === 'astro' || x.type === 'plasma') {
            const base = x.type === 'astro' && x.to > x.from
                ? App.CostEngine.range(App.Config.costs.astro,x.from,x.to) : c;
            return {h:((base.m || 0)+(base.c || 0))/(1000*(1+(Number(labNet) || 0))*speed*research)*mult,approx:true};
        }
        const table = App.Config.lfTime?.[x.id];
        if (!table || !['lfb','amp','tech','etech'].includes(x.type)) return {h:0,approx:true};
        const fac = x.type === 'lfb' || x.type === 'amp' ? boost : 1;
        return {h:L*table[0]*Math.pow(table[1],L)/(3600*speed*fac)*mult,approx:true};
    },
    extendLifeform(id,from,to,seconds) {
        const table = App.Config.lfTime?.[id];
        return table && from>0 && to>=from && seconds>0
            ? seconds * (to/from) * Math.pow(table[1],to-from) : null;
    }
};
