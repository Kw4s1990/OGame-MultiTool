App.EmpireSync = {
    sources: {
        accountInfo: {ttl:180000, timeout:12000},
        productionqueue: {ttl:10000, timeout:10000},
        speciesBonuses: {ttl:240000, timeout:10000},
        empireHtml: {ttl:180000, timeout:12000},
        empireRefresh: {ttl:0, timeout:0}
    },
    pending: new Map(),
    state: new Map(),
    run(name, force, fallback, task, cached = null) {
        if (this.pending.has(name)) return this.pending.get(name);
        const {ttl, timeout} = this.sources[name];
        const previous = this.state.get(name);
        const value = cached?.value ?? previous?.value;
        const ts = cached?.ts ?? previous?.ts;
        if (!force && value && Date.now() - ts < ttl) return Promise.resolve(value);
        const controller = new AbortController();
        let timer;
        const request = Promise.resolve().then(() => task(controller.signal));
        const deadline = timeout ? new Promise(resolve => {
            timer = setTimeout(() => {
                controller.abort();
                resolve(fallback);
            }, timeout);
        }) : null;
        const result = (deadline ? Promise.race([request, deadline]) : request).then(next => {
            const status = controller.signal.aborted ? 'timeout' : next ? 'ok' : 'error';
            this.state.set(name, {status, ts:status === 'ok' ? Date.now() : ts, value:status === 'ok' ? next : value});
            return status === 'ok' ? next : fallback;
        }).catch(error => {
            this.state.set(name, {status:controller.signal.aborted ? 'timeout' : 'error', ts, value});
            if (!controller.signal.aborted) App.Logger.error(name, error);
            return fallback;
        }).finally(() => {
            clearTimeout(timer);
            this.pending.delete(name);
        });
        this.pending.set(name,result);
        return result;
    },
    commitAccountInfo(signal, owner, observedAt, commit) {
        const apply = () => {
            if (signal.aborted || App.EmpireData.owner() !== owner) return false;
            const key = 'ogc_last_accountinfo_request';
            const saved = App.Storage.get(key,null);
            if (owner && saved?.owner === owner && saved.observedAt >= observedAt) return false;
            const applied = commit();
            if (applied && owner) App.Storage.set(key,{owner,observedAt});
            return applied;
        };
        return owner && typeof navigator !== 'undefined' && navigator.locks?.request
            ? navigator.locks.request('ogc-accountinfo-'+owner,{signal},apply) : apply();
    },
    status(name) {
        const current = this.state.get(name);
        return {status:this.pending.has(name) ? 'loading' : current?.status ?? 'idle', ts:current?.ts ?? null};
    }
};
