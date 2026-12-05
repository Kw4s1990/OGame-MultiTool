App.EmpireData = {
    key:'ogc_empire_data_v1',
    version:1,
    owner() {
        return document.querySelector('meta[name="ogame-player-id"]')?.content?.trim() || null;
    },
    number(value, integer = true) {
        if ((typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) ||
            !Number.isFinite(Number(value))) return null;
        const n = Number(value);
        return integer && (!Number.isSafeInteger(n) || n < 0) ? null : n;
    },
    inventory(values) {
        if (values == null || typeof values !== 'object') return null;
        const result = {};
        for (const [id,value] of Object.entries(values)) {
            const n = this.number(value);
            if (/^[1-9]\d{0,4}$/.test(id) && n !== null) result[id] = n;
        }
        return result;
    },
    read() {
        const owner = this.owner();
        const snapshot = App.Storage.getMemo(this.key,null);
        return owner && snapshot?.version === this.version && snapshot.owner === owner &&
            snapshot.byId && snapshot.byCoords ? snapshot : null;
    },
    records() {
        const legacy = App.Storage.getMemo('ogc_planet_resources',{}) || {};
        const data = this.read();
        if (data?.source !== 'accountInfo') return legacy;
        const ids = App.Storage.getMemo('ogc_planet_ids',{}) || {};
        if (this.projection?.legacy === legacy && this.projection.data === data && this.projection.ids === ids) return this.projection.value;
        const value = {...legacy};
        for (const [key,base] of Object.entries(legacy)) {
            const id = data.byCoords[key], body = data.byId[id];
            if (!base || !body || base.accountResourcesKept || String(base.acBodyId ?? ids[key] ?? '') !== id || Number(base.ts) > body.ts) continue;
            const exact = {
                ships:body.ships, defenses:body.defense,
                speciesBuildings:body.speciesBuildings, speciesResearches:body.speciesResearches
            };
            const record = {...base, acLifeform:body.race ?? base.acLifeform,
                acActiveResearch:body.selected ?? base.acActiveResearch, acInventory:{...base.acInventory}};
            for (const [category,inventory] of Object.entries(exact)) {
                if (inventory !== null) record.acInventory[category] = inventory;
            }
            if (body.name) record.name = body.name;
            if (body.temperature !== null) record.temp = body.temperature;
            record.acBuildings = body.buildings ?? base.acBuildings;
            record.bld = {...base.bld,...body.buildings};
            record.lfb = {...base.lfb,...body.speciesBuildings};
            record.acProduction = body.production;
            for (const [i,key] of ['m','c','d'].entries()) {
                const productionKey = ['prodM','prodC','prodD'][i];
                record[key] = body.resources[i] ?? base[key];
                record[productionKey] = body.production[i] ?? base[productionKey];
            }
            value[key] = record;
        }
        this.projection = {legacy,data,ids,value};
        return value;
    },
    at(coords, moon = false, snapshot = this.read()) {
        const id = snapshot?.byCoords[String(coords).replace(/m$/,'') + (moon ? 'm' : '')];
        return id ? snapshot.byId[id] ?? null : null;
    },
    build(owner, rows, timestamp, source) {
        const byId = {}, byCoords = {};
        for (const row of rows) {
            if (!/^[1-9]\d*$/.test(row.id) || !/^\[\d+:\d+:\d+\]$/.test(row.coords)) continue;
            const key = row.coords + (row.moon ? 'm' : '');
            if (byCoords[key] || byId[row.id]) return null;
            byCoords[key] = row.id;
            byId[row.id] = {...row,source,ts:row.ts ?? timestamp};
        }
        return Object.keys(byId).length ? {version:this.version, owner, byId, byCoords, source, ts:timestamp} : null;
    },
    save(snapshot) {
        if (!snapshot) return false;
        const previous = App.Storage.get(this.key,null);
        if (previous?.version > this.version) return false;
        if (previous?.owner === snapshot.owner && previous.ts > snapshot.ts) return false;
        App.Storage.set(this.key,snapshot);
        return true;
    },
    capture(account, legacy, timestamp = Date.now()) {
        const owner = this.owner();
        if (!owner) return false;
        const older = this.read();
        const rows = [];
        for (const [type,isMoon] of [['planets',false],['moons',true]]) {
            const bodies = Object.values(account[type] || {});
            const entries = legacy[isMoon ? 'moonsData' : 'planetsData'].planets;
            bodies.forEach((body,i) => {
                const f = entries[i], id = String(body.id), previous = older?.byId[id];
                const race = isMoon ? null : f._acLifeform;
                rows.push({id, coords:'['+f.coordinates+']',moon:isMoon,
                    name:typeof body.name === 'string' ? body.name : previous?.name ?? null,
                    resources:['metal','crystal','deuterium'].map(k=>this.number(body.resources?.[k])),
                    production:f._acProduction.map(n=>this.number(n,false)),
                    buildings:this.inventory(f._acBuildings), ships:this.inventory(f._acInventory.ships),
                    defense:this.inventory(f._acInventory.defenses), speciesBuildings:this.inventory(f._acInventory.speciesBuildings),
                    speciesResearches:this.inventory(f._acInventory.speciesResearches), race,
                    selected:isMoon || race === 0 ? null : f._acActiveResearch,
                    fields:[this.number(body.fieldUsed ?? body.fieldsUsed),this.number(body.fieldMax ?? body.fieldsMax)],
                    temperature:this.number(body.maxTemperature ?? body.temperatureMax ?? body.temperature?.max,false), ts:timestamp});
            });
        }
        return this.save(this.build(owner,rows,timestamp,'accountInfo'));
    },
    migrateLegacy() {
        const owner = this.owner();
        const stored = App.Storage.get(this.key,null);
        if (!owner || this.read() || (stored?.owner && stored.owner !== owner)) return false;
        const ids = App.Storage.get('ogc_planet_ids',{}) || {};
        const saved = App.Storage.get('ogc_planet_resources',{}) || {};
        const fleets = App.Storage.get('ogc_fleet_by_planet',{}) || {};
        const rows = Object.entries(saved).filter(([key,row]) => row && (row.acBodyId || ids[key])).map(([key,row]) => ({
            id:String(row.acBodyId || ids[key]),coords:key.replace(/m$/,''),moon:key.endsWith('m'),
            name:typeof row.name === 'string' ? row.name : null,
            resources:[row.m,row.c,row.d].map(n=>this.number(n)),
            production:[0,1,2].map(i=>this.number(Array.isArray(row.acProduction) ? row.acProduction[i] : row[['prodM','prodC','prodD'][i]],false)),
            buildings:this.inventory(row.acBuildings ?? row.bld),ships:this.inventory(row.acInventory?.ships ?? fleets[key]),
            defense:this.inventory(row.acInventory?.defenses ?? row.def),
            speciesBuildings:this.inventory(row.acInventory?.speciesBuildings ?? row.lfb),
            speciesResearches:this.inventory(row.acInventory?.speciesResearches), race:this.number(row.acLifeform),
            selected:row.acResearchCached ? null : App.AccountLifeforms.selection(row.acActiveResearch),
            fields:[this.number(row.fields?.[0]),this.number(row.fields?.[1])],
            temperature:this.number(row.temp,false),ts:this.number(row.ts)
        }));
        const timestamp = Math.max(0,...rows.map(row=>row.ts ?? 0));
        return this.save(this.build(owner,rows,timestamp,'legacy'));
    }
};
