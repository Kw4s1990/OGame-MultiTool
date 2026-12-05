    App.LifeformData = {
        KEY: 'ogc_species_bonuses_v1',
        number(v) { return (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(Number(v)) ? Number(v) : null; },
        read() { return App.Storage.get(this.KEY, null); },
        parse(json) {
            if (!json || !Array.isArray(json.speciesInformation)) return null;
            const races = {};
            for (const row of json.speciesInformation) {
                const id = this.number(row?.id), level = this.number(row?.level), bonus = this.number(row?.bonus);
                if (![1,2,3,4].includes(id) || level === null || level < 0 || !Number.isInteger(level) || races[id]) continue;
                races[id] = {level, bonus};
            }
            if (Object.keys(races).length !== 4) return null;
            const totals = {};
            for (const cat of ['costreduction','ships','defenses','characterclasses','resources','expedition','misc']) {
                const entries = json.data?.[cat];
                if (!entries || typeof entries !== 'object') continue;
                const items = Object.create(null);
                for (const [id, entry] of Object.entries(entries)) {
                    const fields = Object.create(null);
                    for (const [key, value] of Object.entries(entry?.totalBonus || {})) {
                        const n = this.number(value); if (n !== null) fields[key] = n;
                    }
                    if (Object.keys(fields).length) items[id] = fields;
                }
                totals[cat] = items;
            }
            return {races, totals, ts: Date.now()};
        },
        refresh(force = false) {
            const cached = this.read();
            return App.EmpireSync.run('speciesBonuses',force,null,async signal => {
                const url = '/game/index.php?page=componentOnly&component=externaldataexport&action=speciesBonuses&asJson=1';
                const r = await fetch(url,{credentials:'same-origin',headers:{'X-Requested-With':'XMLHttpRequest'},signal});
                if (signal.aborted || !r.ok) return null;
                const data = this.parse(await r.json());
                if (signal.aborted || !data) return null;
                App.Storage.set(this.KEY,data);
                return data;
            }, cached ? {ts:cached.ts,value:cached} : null);
        }
    };

