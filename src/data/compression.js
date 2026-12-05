App.Lz = {
    compress: function(str) {
        const bytes = new TextEncoder().encode(String(str)), n = bytes.length;
        const out = []; let chunk = [], buf = 0, cnt = 0;
        const bitlen = (x) => 32 - Math.clz32(x);
        const emit = (code, width) => {
            buf = (buf << width) | code; cnt += width;
            while (cnt >= 15) {
                cnt -= 15; chunk.push(((buf >>> cnt) & 0x7FFF) + 32); buf &= (1 << cnt) - 1;
                if (chunk.length >= 8192) { out.push(String.fromCharCode.apply(null, chunk)); chunk = []; }
            }
        };
        let next = 258; const dict = new Map();
        if (n > 0) {
            let w = bytes[0];
            for (let i = 1; i < n; i++) {
                const c = bytes[i], key = (w << 8) | c, hit = dict.get(key);
                if (hit !== undefined) { w = hit; continue; }
                emit(w, Math.max(9, bitlen(next - 1)));
                dict.set(key, next++);
                if (next === 65536) { emit(256, 16); dict.clear(); next = 258; }       // pełny słownik → CLEAR
                w = c;
            }
            emit(w, Math.max(9, bitlen(next - 1)));
        }
        emit(257, Math.max(9, bitlen(next)));                                            // EOF
        if (cnt > 0) chunk.push(((buf << (15 - cnt)) & 0x7FFF) + 32);
        if (chunk.length) out.push(String.fromCharCode.apply(null, chunk));
        return n + '~' + out.join('');                                                   // nagłówek: długość w bajtach
    },
    decompress: function(packed) {
        const sep = packed.indexOf('~'); if (sep < 1) throw new Error('lz: brak naglowka');
        const n = parseInt(packed.slice(0, sep), 10); if (!(n >= 0)) throw new Error('lz: zla dlugosc');
        const str = packed, total = str.length; let i = sep + 1, buf = 0, cnt = 0;
        const bitlen = (x) => 32 - Math.clz32(x);
        const read = (width) => {
            while (cnt < width) { if (i >= total) throw new Error('lz: koniec danych'); buf = (buf << 15) | (str.charCodeAt(i++) - 32); cnt += 15; }
            cnt -= width; const code = (buf >>> cnt) & ((1 << width) - 1); buf &= (1 << cnt) - 1; return code;
        };
        const out = new Uint8Array(n), prefix = new Int32Array(65536), suffix = new Uint8Array(65536), lens = new Uint32Array(65536);
        for (let k = 0; k < 256; k++) lens[k] = 1;
        let next = 258, prev = -1, pos = 0;
        for (;;) {
            const code = read(Math.max(9, bitlen(next)));
            if (code === 257) break;
            if (code === 256) { next = 258; prev = -1; continue; }
            let l, first;
            if (prev === -1) { if (code > 255) throw new Error('lz: zly kod startowy'); out[pos] = code; l = 1; first = code; pos += 1; }
            else if (code < next) {
                l = lens[code]; if (pos + l > n) throw new Error('lz: przepelnienie');
                let p = pos + l - 1, c = code; while (c >= 258) { out[p--] = suffix[c]; c = prefix[c]; } out[p] = c; first = c; pos += l;
            } else if (code === next) {
                const lp = lens[prev]; if (pos + lp + 1 > n) throw new Error('lz: przepelnienie');
                let p = pos + lp - 1, c = prev; while (c >= 258) { out[p--] = suffix[c]; c = prefix[c]; } out[p] = c; out[pos + lp] = c; first = c; l = lp + 1; pos += l;
            } else throw new Error('lz: kod poza slownikiem');
            if (prev !== -1) { prefix[next] = prev; suffix[next] = first; lens[next] = lens[prev] + 1; next++; }
            prev = code;
        }
        if (pos !== n) throw new Error('lz: dlugosc wyniku ' + pos + ' != ' + n);
        return new TextDecoder().decode(out);
    }
};

