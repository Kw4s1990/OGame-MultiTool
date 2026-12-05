App.AccountLifeforms = {
    race(value) {
        const match = /^70([0-4])$/.exec(String(value));
        return match ? Number(match[1]) : value === 0 || value === '0' ? 0 : null;
    },
    slot(id) {
        const match = /^1[1-4]2(0[1-9]|1[0-8])$/.exec(String(id));
        return match ? Number(match[1]) : null;
    },
    selection(values) {
        if (!Array.isArray(values)) return null;
        const slots = new Map();
        for (const id of values.map(String)) {
            if (/^(?:0|1[1-4]1(?:0[1-9]|1[0-2]))$/.test(id)) continue;
            const slot = this.slot(id);
            if (!slot || (slots.has(slot) && slots.get(slot) !== id)) return null;
            slots.set(slot,id);
        }
        return [...slots.values()];
    },
    snapshot(p, prev, moon) {
        const same = !p._acBodyId || !prev.acBodyId || p._acBodyId === prev.acBodyId;
        if (!same) prev = {};
        const race = moon ? null : p._acLifeform ?? prev.acLifeform ?? null;
        const changed = p._acLifeform != null && prev.acLifeform != null && race !== prev.acLifeform;
        const active = moon || race === 0 ? null : p._acActiveResearch;
        const saved = moon || changed || race === 0 ? null : prev.acActiveResearch;
        return { acBodyId:p._acBodyId ?? prev.acBodyId ?? null, acLifeform:race,
            acInventory:p._acInventory ? {...prev.acInventory,...p._acInventory} : prev.acInventory ?? null,
            acActiveResearch:active ?? saved ?? null, acResearchCached:active == null && Array.isArray(saved) };
    },
    validArt(url) {
        return typeof url === 'string' && /^https:\/\/gf[1-3]\.geo\.gfsrv\.net\/cdn[0-9a-f]+\/[0-9a-f]+\.(?:jpg|jpeg|png|webp)$/i.test(url);
    },
    capture(elements) {
        const art = App.Storage.get('ogc_ac_lf_art', {}) || {};
        let changed = false;
        for (const element of elements) {
            const id = element.dataset.technology;
            if (this.validArt(art[id]?.url)) continue;
            for (const node of [...element.querySelectorAll('.icon, .sprite, img'), element]) {
                const style = getComputedStyle(node);
                const match = /^url\(["']?(https:\/\/[^"'()]+)["']?\)$/.exec(style.backgroundImage);
                const url = node.currentSrc || match?.[1];
                if (!this.validArt(url) || !node.offsetWidth || !node.offsetHeight) continue;
                art[id] = {url, w:node.offsetWidth, h:node.offsetHeight,
                    position:node.currentSrc ? 'center' : style.backgroundPosition,
                    size:node.currentSrc ? 'cover' : style.backgroundSize};
                changed = true;
                break;
            }
        }
        if (changed) App.Storage.set('ogc_ac_lf_art', art);
    }
};


//   a nasze zegary (pulpit, belka, lista planet, wydarzenia, panel planet… co 0,3–2 s) przebudowywały DOM także pod palcem. Teraz zegary 0,25–3 s
//   pomijają przebieg, dopóki palec / mysz jest wciśnięta (najdłużej 1,5 s) i 0,45 s po puszczeniu; po tym czasie nadrabiają od razu.
const __ogcSI = window.setInterval.bind(window);
