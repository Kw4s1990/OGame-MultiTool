App.CostEngine = {
    catalog(key) {
        return App.Config.costs[key] ?? null;
    },
    lifeformContext(coords) {
        if (coords && typeof coords === 'object') return coords;
        let key = coords;
        if (key == null && typeof document !== 'undefined') {
            const meta = name => document.querySelector('meta[name="' + name + '"]')?.content;
            const location = meta('ogame-planet-coordinates');
            if (location && !/^(?:moon|3)$/.test(meta('ogame-planet-type') || '')) key = '[' + location + ']';
        }
        if (!/^\[\d+:\d+:\d+\]$/.test(String(key))) return {};
        const native = App.Storage.getMemo('ogc_lf_buildings',{})?.byPlanet?.[key];
        const record = App.EmpireData.records()[key];
        const useNative = [1,2,3,4].includes(Number(native?.lf)) && native.ts >= (record?.ts || 0);
        const race = useNative ? native.lf : record?.acLifeform ?? native?.lf;
        const lab = {1:'11103',2:'12103',3:'13103',4:'14103'}[race];
        if (!lab) return {race};
        const levels = useNative ? native.b : record?.acInventory?.speciesBuildings ?? record?.lfb;
        return {race,labLevel:levels?.[lab] ?? (Number(native?.lf) === Number(race) ? native?.b?.[lab] : null)};
    },
    researchDiscount(context) {
        const {race,labLevel} = this.lifeformContext(context);
        const global = App.LifeformData?.read()?.totals?.costreduction?.['120']?.cost;
        const fallback = App.Storage.getMemo('ogc_cost_reduction',{})?.['120'];
        const fraction = Number.isFinite(global) ? global : (Number(fallback) || 0) / 100;
        const local = [1,2,3,4].includes(Number(race)) ? Math.min(0.25,Math.max(0,Number(labLevel) || 0)*0.0025) : 0;
        return Math.max(0,1-local-Math.max(0,fraction));
    },
    sumLevels(cost, fromLevel, toLevel, context) {
        if (cost.type === 'lf_tech') context = this.lifeformContext(context);
        let m = 0, c = 0, d = 0;
        for (let level = fromLevel + 1; level <= toLevel; level++) {
            const amount = this.level(cost,level,context);
            m += amount.m;
            c += amount.c;
            d += amount.d;
        }
        return {m,c,d};
    },
    level: function(cost, level, context) {
        const lf = cost.type === 'lf_build' || cost.type === 'lf_tech';
        const power = Math.pow(cost.f,level-1);
        const reduction = Number(App.Utils.getCostReductionPct(cost)) || 0;
        const research = cost.type === 'lf_tech';
        const discount = research ? this.researchDiscount(context) : 1 - Math.max(0,reduction)/100;
        const price = base => {
            const raw = base * power * (lf ? level : 1);
            const amount = Math.floor(raw * discount);
            return cost.round100 ? Math.round(amount/100)*100 : amount;
        };
        return {m:price(cost.bM),c:price(cost.bC),d:price(cost.bD)};
    },
    range: function(cost, lFrom, lTo, context) {
        if (!cost) return { m: 0, c: 0, d: 0 };
        let crPct = App.Utils.getCostReductionPct(cost);
        let crMult = crPct > 0 ? (1 - crPct / 100) : 1;

        // Statki i obrona — cena stała per sztukę
        if (cost.type === 'ship' || cost.type === 'defense') {
            let amount = Math.max(0, lTo - lFrom);
            return { m: Math.floor(cost.bM * amount * crMult), c: Math.floor(cost.bC * amount * crMult), d: Math.floor(cost.bD * amount * crMult) };
        }

        let n = lTo - lFrom; // liczba leveli do obliczenia
        if (n <= 0) return { m: 0, c: 0, d: 0 };

        // Zabezpieczenie — max 10000 leveli (powyżej wartości astronomiczne, bez sensu)
        if (n > 10000) return { m: Infinity, c: Infinity, d: Infinity };
        if (cost.type === 'lf_tech') return this.sumLevels(cost,lFrom,lTo,context);

        let f = cost.f || 2;

        // LF budynki/tech — koszt rośnie liniowo (bM * level), sumujemy od lFrom+1 do lTo
        // Suma = bM * sum(l, l=lFrom+1..lTo) = bM * n * (lFrom+1 + lTo) / 2
        if (cost.type === 'lf_build') {
            let discount = 1;
            if (crPct > 0) discount *= crMult;
            // sum(l * f^(l-1), l=lFrom+1..lTo) — nie ma prostego wzoru, ale pętla jest szybka bo n<=10000
            let sumM = 0, sumC = 0, sumD = 0;
            for (let l = lFrom + 1; l <= lTo; l++) {
                sumM += Math.floor(cost.bM * Math.pow(f, l - 1) * l * discount);
                sumC += Math.floor(cost.bC * Math.pow(f, l - 1) * l * discount);
                sumD += Math.floor(cost.bD * Math.pow(f, l - 1) * l * discount);
            }
            return { m: sumM, c: sumC, d: sumD };
        }

        // Budynki / tech standardowe — suma geometryczna: bM * f^lFrom * (f^n - 1) / (f - 1)
        // Unika pętli całkowicie, działa w O(1)
        let geoSum;
        if (Math.abs(f - 1) < 1e-9) {
            geoSum = n; // f=1 — stały koszt
        } else {
            geoSum = (Math.pow(f, lTo) - Math.pow(f, lFrom)) / (f - 1);
        }
        return {
            m: Math.floor(cost.bM * geoSum * crMult),
            c: Math.floor(cost.bC * geoSum * crMult),
            d: Math.floor(cost.bD * geoSum * crMult)
        };
    },
};

