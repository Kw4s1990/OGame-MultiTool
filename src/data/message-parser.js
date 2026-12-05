App.MessageParser = {
    metadata(node) {
        const message = node.closest('.msg[data-msg-id]');
        const id = message?.getAttribute('data-msg-id');
        const timestamp = node.getAttribute('data-raw-timestamp');
        if (!/^\d+$/.test(id || '') || !/^\d+$/.test(timestamp || '')) return null;
        const ts = Number(timestamp);
        if (!Number.isSafeInteger(ts) || ts <= 0 || ts >= 1e11) return null;
        if (message.querySelector('.msgHeadItem.delActions') && /Udostępnione przez/i.test(message.textContent)) return null;
        return {id,ts};
    },
    object(raw) {
        if (!raw) return {};
        try {
            const value=JSON.parse(raw);
            return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        } catch { return {}; }
    },
    amount(value,signed = false) {
        const v=typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN;
        return !Number.isSafeInteger(v) ? 0 : signed ? Math.abs(v) : Math.max(0,v);
    },
    ships(raw,loss = false) {
        const result = {};
        for (const [id,value] of Object.entries(this.object(raw))) {
            if (!(loss ? /^-?\d{1,5}$/ : /^\d{1,5}$/).test(id)) continue;
            const key = String(Math.abs(Number(id)));
            if (Number(key) <= 0) continue;
            const count = this.amount(value && typeof value === 'object' ? value.amount : value,loss);
            if (count > 0) result[key] = Math.max(count,result[key] || 0);
        }
        return result;
    },
    expeditionExtras(data) {
        const {result,navigation,items,depletion} = data;
        const multiplier = Number(navigation.returnTimeMultiplier);
        const offset = Number(navigation.returnTimeAbsoluteIncreaseHours);
        let arrival = result === 'early' ? 'early' : result === 'delay' ? 'late' : null;
        if (!arrival && result === 'navigation') {
            if (multiplier > 0 && multiplier < 1 && !(offset > 0)) arrival = 'early';
            else if (multiplier >= 1 && (multiplier > 1 || offset > 0)) arrival = 'late';
        }
        const item = Object.keys(items).length > 0;
        return arrival || item || depletion > 0 ? {arrival,item,depletion} : null;
    },
    extraStats(history,discoveries,include) {
        const result = {early:0,late:0,items:0,maxDepletion:0,art:0,lifeformXP:0,byRace:{}};
        for (const row of Object.values(history || {})) {
            if (!row?.extra || !include(row.ts)) continue;
            const extra = row.extra;
            if (extra.arrival === 'early' || extra.arrival === 'late') result[extra.arrival]++;
            if (extra.item) result.items++;
            result.maxDepletion = Math.max(result.maxDepletion,this.amount(extra.depletion));
        }
        for (const row of Object.values(discoveries || {})) {
            if (!row || !include(row.ts)) continue;
            result.art += this.amount(row.n);
            const xp = this.amount(row.xp);
            result.lifeformXP += xp;
            if ([1,2,3,4].includes(row.race)) result.byRace[row.race]=(result.byRace[row.race] || 0)+xp;
        }
        return result;
    },
    parsed: new WeakMap(),
    fields:['messagetype','discoverytype','coords','expeditionresult','resourcesgained','technologiesgained',
        'shipslost','lifeformgainedexperience','artifactsfound','lifeform','size','depletion','navigation','itemsgained'],
    read(node) {
        const cache = this.parsed.get(node);
        if (cache && this.fields.every(key=>cache.attrs[key]===(node.getAttribute('data-raw-'+key) || ''))) return cache.value;
        const attrs = Object.fromEntries(this.fields.map(key=>[key,node.getAttribute('data-raw-'+key) || '']));
        const a = name => attrs[name];
        const raw = this.object(a('resourcesgained'));
        const resources = {};
        for (const k of ['metal','crystal','deuterium','darkMatter']) resources[k]=this.amount(raw[k]);
        const value = {type:a('messagetype'),discovery:a('discoverytype'),coords:a('coords'),result:a('expeditionresult'),
            resources, ships:this.ships(a('technologiesgained')), lost:this.ships(a('shipslost'),true),
            xp:this.amount(a('lifeformgainedexperience')), artifacts:this.amount(a('artifactsfound')),
            lifeform:this.amount(a('lifeform')), size:a('size').toLowerCase(),depletion:this.amount(a('depletion')),
            navigation:this.object(a('navigation')),items:this.object(a('itemsgained'))};
        this.parsed.set(node,{attrs,value});
        return value;
    }
};
