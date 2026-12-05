App.ExpeditionStages = {
    // Raw event rows are retained; only unambiguous groups are merged in the active view.
    annotate(rows, previous = []) {
        const coord = x => (String(x || '').match(/\[?\d+:\d+:\d+\]?/) || [''])[0].replace(/[\[\]]/g, '');
        const route = f => { const a=coord(f.origin), b=coord(f.dest); if (!a || !b) return ''; const reverse=/:16$/.test(a)&&!/:16$/.test(b); return reverse ? b+(f.dMoon?'m':'')+'>'+a+(f.oMoon?'m':'') : a+(f.oMoon?'m':'')+'>'+b+(f.dMoon?'m':''); };
        const valid = f => f && String(f.missionType)==='15' && !f.hostile && f.themeKey!=='hostile' && f.themeKey!=='neutral' && route(f) && /:16(?:m)?$/.test(route(f));
        const ex=rows.filter(valid), outs=ex.filter(f=>!f.isReturn), rets=ex.filter(f=>f.isReturn);
        ex.forEach(f=>{ delete f._expGroup; delete f._expPhase; delete f._expArrival; delete f._expEnd; delete f._expReturn; delete f._dupLeg; });
        const id=f=>String(f._fleetId || f.recallId || '');
        const same=(a,b)=>route(a)===route(b) && (id(a)&&id(b) ? id(a)===id(b) : +a.shipsTotal>0 && +a.shipsTotal===+b.shipsTotal);
        const unique=(left,right,ok,apply)=>{ const candidates=new Map(), counts=new Map(); left.forEach(a=>{const c=right.filter(b=>a!==b&&ok(a,b)); candidates.set(a,c); c.forEach(b=>counts.set(b,(counts.get(b)||0)+1));}); left.forEach(a=>{const c=candidates.get(a); if(c.length===1&&counts.get(c[0])===1) apply(a,c[0]);}); };
        const groups=[], used=new Set();
        const raw=f=>+(f._rawId||f.rowId||0);
        const adjacent=(a,b)=>raw(a)>0&&raw(b)===raw(a)+1;
        // Real OGame events: N = arrival, N+1 = end of stay, N+2 = return.
        // A distinct explicit fleet ID always wins over event adjacency.
        const strongHold=(a,b)=>adjacent(a,b)&&same(a,b)&&!b.recallId&&Math.abs((b.arrival-a.arrival)/3600-Math.round((b.arrival-a.arrival)/3600))<=2/3600&&b.arrival-a.arrival>=3598&&b.arrival-a.arrival<=115202;
        unique(outs,outs,strongHold,(a,b)=>{if(!used.has(a)&&!used.has(b)){groups.push([a,b]);used.add(a);used.add(b);}});
        const holdMatch=(a,b)=>{const dt=b.arrival-a.arrival; return same(a,b)&&dt>=3598&&dt<=115202&&Math.abs(dt-Math.round(dt/3600)*3600)<=2;};
        // A middle event cannot be both an arrival and a hold-end candidate.
        unique(outs.filter(a=>!used.has(a)),outs.filter(a=>!used.has(a)),(a,b)=>holdMatch(a,b)&&!outs.some(c=>c!==a&&holdMatch(c,a))&&!outs.some(c=>c!==b&&holdMatch(b,c)),(a,b)=>{if(!used.has(a)&&!used.has(b)){groups.push([a,b]);used.add(a);used.add(b);}});
        outs.forEach(a=>{if(!used.has(a))groups.push([a]);});
        const usedRet=new Set();
        unique(groups,rets,(g,r)=>{const last=g[g.length-1]; return g.length===2&&strongHold(g[0],last)&&adjacent(last,r)&&same(last,r)&&!g.some(x=>id(x)&&id(r)&&id(x)!==id(r))&&r.arrival>last.arrival;},(g,r)=>{g.push(r);usedRet.add(r);});
        unique(groups.filter(g=>!g.some(f=>f.isReturn)),rets.filter(r=>!usedRet.has(r)),(g,r)=>{const a=g[0],last=g[g.length-1]; if(!same(a,r)||g.some(x=>id(x)&&id(r)&&id(x)!==id(r))||r.arrival<=last.arrival)return false; if(id(a)&&id(a)===id(r))return true; if(g.length===2)return true; const n=+(a._rawId||a.rowId||0), m=+(r._rawId||r.rowId||0); return n>0&&m===n+1;},(g,r)=>g.push(r));
        groups.forEach(g=>{if(g.length<2)return; const a=g[0],hold=g.find((f,i)=>i>0&&!f.isReturn),ret=g.find(f=>f.isReturn); if(hold&&!ret&&!strongHold(a,hold)&&!(id(a)&&id(a)===id(hold)))return; const key='exp:'+route(a)+':'+a.arrival+':'+String(a.uid||a.rowId||''); g.forEach((f,i)=>{f._expGroup=key; f._expPhase=f.isReturn?'return':i===0?'out':'hold'; f._expArrival=a.arrival; if(hold)f._expEnd=hold.arrival; if(ret)f._expReturn=ret.arrival; if(a.isOwn===true||g.some(x=>x.isOwn===true))f.isOwn=true; if(i>0)f._dupLeg=true;});});
        // A later game refresh may remove the arrival row while the expedition is still active.
        // Restore only exact previously observed rows, never by coordinates alone.
        const prior = new Map(); for(const f of previous||[]){if(!f||!f._expGroup||!valid(f))continue; const k=identity(f); if(k)prior.set(k,prior.has(k)?null:f);}
        const currentGroups=new Map(); for(const f of ex){if(f._expGroup){if(!currentGroups.has(f._expGroup))currentGroups.set(f._expGroup,[]);currentGroups.get(f._expGroup).push(f);}}
        for(const g of currentGroups.values()){const first=g.reduce((a,b)=>a.arrival<=b.arrival?a:b), old=prior.get(identity(first)); if(!old||old._expPhase!=='hold')continue; for(const f of g){f._expGroup=old._expGroup; f._expArrival=old._expArrival; f._expEnd=first.arrival; if(!f.isReturn)f._expPhase='hold'; f._dupLeg=true; if(old.isOwn===true)f.isOwn=true;}}
        for(const f of ex){if(f._expGroup)continue;const old=prior.get(identity(f));if(!old)continue;for(const key of ['_expGroup','_expPhase','_expArrival','_expEnd','_expReturn'])if(old[key]!=null)f[key]=old[key];if(old.isOwn===true)f.isOwn=true;if(f._expPhase!=='out')f._dupLeg=true;}

        return rows;
        function identity(f){const n=f._rawId||f.rowId||f._fleetId; return n?String(n)+'|'+route(f)+'|'+f.arrival+'|'+!!f.isReturn+'|'+f.shipsTotal:'';}
    },
    // Cache only classification metadata, never cargo or live countdowns.
    annotateView(rows, previous) {
        const sig = JSON.stringify(rows.map(f=>[f.missionType,f._rawId,f._fleetId,f.recallId,f.arrival,f.isReturn,f.origin,f.dest,f.oMoon,f.dMoon,f.shipsTotal,f.hostile,f.themeKey,f.isOwn])) + '|' + JSON.stringify((previous||[]).filter(f=>f&&f._expGroup).map(f=>[f._rawId,f.arrival,f._expGroup,f._expPhase,f._expEnd,f._expReturn,f.isOwn]));
        if(this._viewSig===sig && this._viewMeta){rows.forEach((f,i)=>Object.assign(f,this._viewMeta[i]));return rows;}
        this.annotate(rows,previous);
        this._viewSig=sig; this._viewMeta=rows.map(f=>{const m={};for(const k of ['_expGroup','_expPhase','_expArrival','_expEnd','_expReturn','_dupLeg','isOwn'])if(f[k]!==undefined)m[k]=f[k];return m;});
        return rows;
    },
    active(rows,now,keepOtherLegs=false) {
        const result=[], seen=new Map();
        for(const f of rows||[]){if(!f||!(f.arrival>now))continue; if(!f._expGroup){if(keepOtherLegs||!f._dupLeg)result.push(f);continue;} const old=seen.get(f._expGroup);if(!old||f.arrival<old.arrival)seen.set(f._expGroup,f);}
        for(const f of seen.values())result.push(f._dupLeg?{...f,_dupLeg:false}:f);
        return result;
    },
    phase(f){return f._expPhase==='hold'?' – W TRAKCIE':f.isReturn?' – POWRÓT':' – DO CELU';}
};

