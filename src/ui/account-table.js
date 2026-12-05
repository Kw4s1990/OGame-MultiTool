App.AccountTable = {
    order(rows, nameOf, order, sort, filter) {
        const compare = new Intl.Collator('pl',{numeric:true,sensitivity:'base'}).compare;
        const ranks = new Map(order.map((key,i) => [key,i]));
        const normalize = value => String(value).trim().toLocaleLowerCase('pl');
        const needle = normalize(filter);
        const game = (a,b) => (ranks.get(a) ?? Infinity) === (ranks.get(b) ?? Infinity)
            ? compare(a,b) : (ranks.get(a) ?? Infinity) - (ranks.get(b) ?? Infinity);
        return rows.filter(([key,row]) => !needle || normalize(key).includes(needle) || normalize(nameOf(key,row)).includes(needle))
            .sort(([a,x],[b,y]) => {
                if (sort === 'name') return compare(nameOf(a,x),nameOf(b,y)) || game(a,b);
                if (sort === 'coords') return compare(a,b);
                return game(a,b);
            });
    },
    csv(rows) {
        const field = value => {
            let text = String(value ?? '');
            if (/^(?:[\t\r\n]|[\s\u200B-\u200F\uFEFF]*[=+\-@＝＋－＠])/.test(text) &&
                !/^-?\d+(?:[.,]\d+)?$/.test(text)) text = "'" + text;
            return '"' + text.replace(/"/g,'""') + '"';
        };
        return '\ufeff' + rows.map(row => row.map(field).join(';')).join('\r\n');
    }
};
