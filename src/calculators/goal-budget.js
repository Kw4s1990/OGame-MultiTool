App.GoalBudget = {
    resources:['m','c','d'],
    take(pool,need) {
        const used = {};
        for (const resource of this.resources) {
            used[resource] = Math.min(Math.max(0,Number(pool[resource]) || 0),Math.max(0,Number(need[resource]) || 0));
            pool[resource] = Math.max(0,(Number(pool[resource]) || 0)-used[resource]);
        }
        return used;
    },
    range(coverage,key,from,to) {
        const covered = coverage.get(key) || [];
        let at = from;
        const gaps = [];
        for (const [low,high] of covered) {
            if (low >= to) break;
            if (high <= at) continue;
            if (low > at) gaps.push([at,low]);
            at = Math.max(at,high);
        }
        if (at < to) gaps.push([at,to]);
        const merged = [];
        for (const span of [...covered,[from,to]].sort((a,b)=>a[0]-b[0])) {
            const previous = merged.at(-1);
            if (previous && span[0] <= previous[1]) previous[1] = Math.max(previous[1],span[1]);
            else merged.push([...span]);
        }
        coverage.set(key,merged);
        return gaps;
    },
    activeQueue(item,now) {
        return item.finishAt ? item.finishAt > now : item.seenAt > 0 && now - item.seenAt <= 600000;
    }
};
