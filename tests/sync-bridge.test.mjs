// A2: klucz szyfrujący i token zapisu zostają po stronie rozszerzenia (sejf w service workerze).
// Test uruchamia prawdziwe pliki extension/src (main → loader → background → vault) w osobnych kontekstach vm,
// z fałszywym chrome.* i fałszywym serwerem synchronizacji (żadnego ruchu sieciowego, żadnego konta w grze),
// a rzeczywisty App.Sync z src/security/sync.js wykonuje _submit i cycle przez ten most.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';

const root = new URL('../', import.meta.url);
const src = p => fs.readFileSync(new URL(p, root), 'utf8');
const J = x => JSON.parse(JSON.stringify(x));
const NAME = 'syntetyczny', PASS = 'bardzo-tajne-haslo-123';
const GAME = 'https://s123-pl.ogame.gameforge.com/game/index.php?page=ingame';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function until(fn, what, ms = 15000) { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('timeout: ' + what); await sleep(5); } }
const base = {crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, Uint8Array, ArrayBuffer, URL, AbortController, setTimeout, clearTimeout, console};

// ── fałszywy serwer (ten sam protokół co mt-czat): /s/new /s/get /s/put /s/del ──
function makeServer() {
    const accts = new Map(), log = [], S = {accts, log, echoToken: false};
    S.handle = (path, b) => {
        log.push({path, body: b});
        const a = accts.get(b.aid), bad = a && a.wt !== b.wt;
        if (path === '/s/new') { if (a) return [409, {error: 'exists'}]; accts.set(b.aid, {wt: b.wt, iv: b.iv, ct: b.ct, rev: 1}); return [200, {rev: 1}]; }
        if (!a) return [404, {error: 'no account'}];
        if (bad) return [403, {error: 'bad token'}];
        if (path === '/s/get') return [200, {rev: a.rev, iv: a.iv, ct: a.ct, now: Date.now()}];
        if (path === '/s/put') { if (S.echoToken) return [500, {error: 'boom ' + b.wt + ' ' + b.aid}]; if (b.base !== a.rev) return [409, {error: 'conflict'}]; a.iv = b.iv; a.ct = b.ct; a.rev++; return [200, {rev: a.rev}]; }
        if (path === '/s/del') { accts.delete(b.aid); return [200, {}]; }
        return [404, {}];
    };
    S.fetch = async (url, o) => { const [status, j] = S.handle(new URL(url).pathname, JSON.parse(o.body)); return {status, text: async () => JSON.stringify(j)}; };
    return S;
}

// ── jedno „urządzenie”: profil z rozszerzeniem (background+vault), loader i main na stronie gry ──
async function device(server, {gm} = {}) {
    const store = {gm: gm || undefined};
    if (!gm) delete store.gm;
    const listeners = [];
    const local = {
        get: async k => { const o = {}; for (const x of [].concat(k)) if (x in store) o[x] = J(store[x]); return o; },
        set: async o => { for (const k of Object.keys(o)) store[k] = J(o[k]); }, remove: async k => { delete store[k]; }
    };
    const bg = vm.createContext({...base, fetch: server.fetch, chrome: {runtime: {onMessage: {addListener: f => listeners.push(f)}}, storage: {local}, action: {setBadgeText() {}}},
        importScripts: f => vm.runInContext(src('extension/src/' + f), bg, {filename: f})});
    vm.runInContext(src('extension/src/background.js'), bg, {filename: 'background.js'});
    const bgSend = m => new Promise(res => { let done = false; const ret = listeners[0](J(m), {url: GAME}, r => { done = true; res(J(r)); }); if (!ret && !done) res(undefined); });

    class Win extends EventTarget { postMessage(d, o, ports) { setTimeout(() => { const e = new Event('message'); Object.assign(e, {source: this, origin: o, data: d, ports}); this.dispatchEvent(e); }); } }
    const win = new Win(), doc = Object.assign(new EventTarget(), {readyState: 'complete'});
    const toMain = [], ports = [];   // wszystko, co loader wysyła do MAIN przez port
    class MC { constructor() { const c = new MessageChannel(), p = c.port1, orig = p.postMessage.bind(p); p.postMessage = m => { toMain.push(m); orig(m); }; this.port1 = p; this.port2 = c.port2; ports.push(c.port1, c.port2); } }
    const pageEnv = {...base, window: win, document: doc, location: {origin: 'https://s123-pl.ogame.gameforge.com', host: 's123-pl.ogame.gameforge.com'}, Event, Map, Promise};
    const ld = vm.createContext({...pageEnv, MessageChannel: MC, chrome: {runtime: {sendMessage: bgSend}, storage: {local}}});
    const mainCode = src('extension/src/main.js').replace('/* BUILD_VERSION */', '"test"').replace('/* PREPAINT */', '')
        .replace('/* USERSCRIPT_CORE */', () => 'globalThis.__t={GM_getValue,GM_setValue,GM_deleteValue,MT_SYNC};');
    const mn = vm.createContext({...pageEnv});
    vm.runInContext(src('extension/src/loader.js'), ld, {filename: 'loader.js'});
    vm.runInContext(mainCode, mn, {filename: 'main.js'});
    await until(() => mn.__t, 'start rdzenia (main.js)');
    return {store, toMain, bgSend, page: mn.__t, close() { ports.forEach(p => p.close()); }};
}

// ── App.Sync z prawdziwego src/security/sync.js, z lokalnym localStorage „urządzenia” ──
function appSync(page, extra = {}) {
    const ls = new Map(), localStorage = {get length() { return ls.size; }, key: i => [...ls.keys()][i] ?? null, getItem: k => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k)};
    const Storage = {get: (k, d) => { const v = localStorage.getItem(k); try { return v === null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)),
        getBool: (k, d) => { const v = localStorage.getItem(k); return v === null ? d : v === 'true'; }, setRaw: (k, v) => localStorage.setItem(k, v)};
    const ctx = vm.createContext({...base, localStorage, document: {querySelector: () => null, getElementById: () => null, hidden: false}, location: {host: 's123-pl.ogame.gameforge.com'}, MT_SYNC: page.MT_SYNC, ...extra});
    const Sync = vm.runInContext('var App={Features:{}};App.Storage=' + '__S' + ';' + src('src/security/sync.js') + ';App.Sync', Object.assign(ctx, {__S: Storage}));
    Object.assign(Sync, {_refresh() {}, chip() { return false; }, _notice() {}, _reload() {}});
    return {Sync, ls, localStorage};
}
const fakeModal = (name, pass) => { const f = {'#ogc-sy-name': {value: name}, '#ogc-sy-pass': {value: pass}, '#ogc-sy-pass2': {value: pass}, '#ogc-sy-err': {textContent: ''}, '[data-a="go"]': {textContent: ''}}; return {removed: false, f, querySelector(s) { return f[s] || null; }, remove() { this.removed = true; }}; };
const idle = S => until(() => !S._busy && (S.state === 'on' || S.state === 'err'), 'koniec cyklu synchronizacji');
// pary (sekret → opis), których nie wolno znaleźć w niczym, co trafia do MAIN
async function secretsOf() { const {Sync} = appSync({MT_SYNC: null}); const d = await Sync.derive(NAME, PASS); return {aid: d.aid, wt: d.wt, k: d.k, pass: PASS, derived: d}; }
const leaks = (texts, sec) => ['aid', 'wt', 'k', 'pass'].filter(n => texts.some(t => String(t).includes(sec[n])));

test('sejf używa tej samej kryptografii co App.Sync (zgodność formatu na serwerze)', async () => {
    const server = makeServer(), sec = await secretsOf(), dev = await device(server);
    try {
        const {Sync} = appSync(dev.page), blob = {v: 1, ctx: {c1: {ogc_goals: {t: 1, v: '[1]'}}}};
        const r = await dev.page.MT_SYNC.call('register', {name: NAME, pass: PASS, blob});
        assert.equal(r.status, 200);
        const rec = server.accts.get(sec.aid);
        assert.ok(rec, 'serwer dostał aid wyliczony tak samo jak w sync.js');
        assert.equal(rec.wt, sec.wt);
        assert.deepEqual(J(await Sync.open(sec.derived, rec)), blob, 'sync.js odszyfrowuje to, co zaszyfrował sejf');
        const blob2 = {v: 1, ctx: {c1: {ogc_goals: {t: 2, v: '[2]'}}}}, sl = await Sync.seal(sec.derived, blob2);
        Object.assign(rec, sl); rec.rev++;
        const g = await dev.page.MT_SYNC.call('get');
        assert.deepEqual(J(g.blob), blob2, 'sejf odszyfrowuje to, co zaszyfrował sync.js');
        const p = await dev.page.MT_SYNC.call('put', {base: g.j.rev, blob});
        assert.equal(p.status, 200);
        assert.deepEqual(J(await Sync.open(sec.derived, server.accts.get(sec.aid))), blob);
    } finally { dev.close(); }
});

test('A2: synchronizacja syntetycznego konta między dwoma urządzeniami; sekrety nie trafiają do MAIN', async () => {
    const server = makeServer(), sec = await secretsOf(), A = await device(server), B = await device(server), results = [];
    try {
        // urządzenie A: zakładanie konta prawdziwym App.Sync._submit
        const a = appSync(A.page), mA = fakeModal(NAME, PASS);
        a.localStorage.setItem('ogc_goals', '["cel A"]'); a.localStorage.setItem('ogc_theme', '"dark"');
        await a.Sync._submit(mA, true); await idle(a.Sync);
        assert.equal(mA.f['#ogc-sy-err'].textContent, '', 'bez błędu w formularzu');
        assert.ok(mA.removed, 'okno zamknięte po udanym zakładaniu konta');
        assert.equal(a.Sync.state, 'on', a.Sync.msg);
        assert.equal(a.Sync.acct().name, NAME);
        assert.notEqual(a.Sync.acct().aid, sec.aid, 'panel zna tylko odcisk konta, nie aid');
        assert.equal(a.Sync.acct().wt, undefined); assert.equal(a.Sync.acct().k, undefined);
        assert.ok(server.accts.has(sec.aid), 'konto jest na serwerze');

        // urządzenie B: logowanie tym samym hasłem i pobranie danych z A
        const b = appSync(B.page), mB = fakeModal(NAME, PASS);
        await b.Sync._submit(mB, false); await idle(b.Sync);
        assert.equal(mB.f['#ogc-sy-err'].textContent, '');
        assert.equal(b.Sync.state, 'on');
        assert.equal(b.localStorage.getItem('ogc_goals'), '["cel A"]', 'dane z A dotarły na B');
        assert.equal(b.localStorage.getItem('ogc_theme'), '"dark"');

        // zmiana na B wraca do A
        b.localStorage.setItem('ogc_goals', '["cel B"]'); await sleep(5);
        await b.Sync.cycle(true); await idle(b.Sync);
        await a.Sync.cycle(true); await idle(a.Sync);
        assert.equal(a.localStorage.getItem('ogc_goals'), '["cel B"]');

        // błędne hasło nie loguje i nie zostawia konta w sejfie
        const C = await device(server), c = appSync(C.page), mC = fakeModal(NAME, 'zupelnie-inne-haslo');
        await c.Sync._submit(mC, false);
        assert.match(mC.f['#ogc-sy-err'].textContent, /błędne/); assert.equal(c.Sync.acct(), null);
        assert.equal(C.store.mt_sync_acct, undefined);
        for (const d of [A, B, C]) { results.push(...d.toMain); }
        C.close();

        // Kryterium odbioru: w żadnym komunikacie loader → MAIN nie ma aid / tokenu / klucza / hasła
        assert.ok(results.length > 4, 'zebrano komunikaty do MAIN');
        assert.deepEqual(leaks(results, sec), []);
        // …a w sejfie (storage rozszerzenia) są i nie leżą w gm, który loader wypycha do MAIN
        assert.equal(A.store.mt_sync_acct.wt, sec.wt); assert.equal(A.store.mt_sync_acct.k, sec.k);
        assert.equal(JSON.stringify(A.store.gm ?? {}).includes(sec.wt), false);
        assert.equal(JSON.stringify(A.store.gm ?? {}).includes(sec.k), false);
    } finally { A.close(); B.close(); }
});

test('wyjście z konta i usunięcie konta czyszczą sejf; panel nie może wywołać importu ani zapisać konta do gm', async () => {
    const server = makeServer(), sec = await secretsOf(), dev = await device(server);
    try {
        const {Sync} = appSync(dev.page);
        await Sync._submit(fakeModal(NAME, PASS), true); await idle(Sync);
        assert.ok(dev.store.mt_sync_acct);
        // panel nie może podstawić własnego konta przez „import” ani przez gm
        const imp = await dev.page.MT_SYNC.call('import', {acct: {name: 'x', aid: 'a'.repeat(64), wt: 'b'.repeat(64), k: 'c'}});
        assert.match(imp.error, /Nieznana operacja/); assert.equal(dev.store.mt_sync_acct.wt, sec.wt);
        dev.page.GM_setValue('ogc_sync_acct', JSON.stringify({name: 'x', aid: 'a'.repeat(64), wt: 'b'.repeat(64), k: 'c'}));
        await sleep(50); assert.equal(dev.store.gm?.ogc_sync_acct, undefined, 'background odrzuca zapis konta do gm');
        // usunięcie konta z serwera
        const d = await dev.page.MT_SYNC.call('del'); assert.equal(d.status, 200);
        assert.equal(server.accts.size, 0); assert.equal(dev.store.mt_sync_acct, undefined);
        // wylogowanie
        await Sync._submit(fakeModal(NAME, PASS), true); await idle(Sync); assert.ok(dev.store.mt_sync_acct);
        Sync._acctSet(null); await until(() => !dev.store.mt_sync_acct, 'wylogowanie czyści sejf');
        assert.equal(Sync.acct(), null);
        assert.equal((await dev.page.MT_SYNC.call('get')).error, 'Brak konta synchronizacji — zaloguj się');
    } finally { dev.close(); }
});

test('błędy serwera nie wynoszą sekretów do MAIN (tekst błędu jest czyszczony)', async () => {
    const server = makeServer(), sec = await secretsOf(), dev = await device(server);
    try {
        await dev.page.MT_SYNC.call('register', {name: NAME, pass: PASS, blob: {v: 1, ctx: {}}});
        server.echoToken = true;   // wrogi/zepsuty serwer odsyła token i aid w komunikacie błędu
        const p = await dev.page.MT_SYNC.call('put', {base: 1, blob: {v: 1, ctx: {}}});
        assert.equal(p.status, 500); assert.match(p.j.error, /boom \[ukryte\] \[ukryte\]/);
        assert.deepEqual(leaks([JSON.stringify(p), ...dev.toMain], sec), []);
    } finally { dev.close(); }
});

test('konto zapisane przez starszą wersję w gm jest przeniesione do sejfu, zanim cokolwiek trafi do MAIN', async () => {
    const server = makeServer(), sec = await secretsOf();
    server.accts.set(sec.aid, {wt: sec.wt, iv: 'x', ct: 'x', rev: 1});
    const legacy = JSON.stringify({name: NAME, aid: sec.aid, wt: sec.wt, k: sec.k}), dev = await device(server, {gm: {ogc_sync_acct: legacy, ogc_theme: '"dark"'}});
    try {
        assert.deepEqual(leaks(dev.toMain, sec), [], 'komunikat „data” nie zawiera konta');
        assert.equal(dev.page.GM_getValue('ogc_sync_acct', null), null);
        assert.equal(dev.page.GM_getValue('ogc_theme', null), '"dark"', 'reszta gm działa jak wcześniej');
        const st = await dev.page.MT_SYNC.call('status');
        assert.equal(st.logged, true); assert.equal(st.name, NAME);
        await until(() => dev.store.gm?.ogc_sync_acct === undefined, 'usunięcie konta z gm');
        assert.equal(dev.store.mt_sync_acct.k, sec.k);
        assert.deepEqual(leaks([JSON.stringify(st), ...dev.toMain], sec), []);
    } finally { dev.close(); }
});

test('userscript (bez rozszerzenia) nadal synchronizuje lokalnie jak dotąd', async () => {
    const server = makeServer(), sec = await secretsOf(), gm = new Map();
    const GM_xmlhttpRequest = d => { const [status, j] = server.handle(new URL(d.url).pathname, JSON.parse(d.data)); setTimeout(() => d.onload({status, responseText: JSON.stringify(j)})); return {abort() {}}; };
    const {Sync, localStorage} = appSync({MT_SYNC: undefined}, {MT_SYNC: undefined, GM_getValue: (k, d) => gm.has(k) ? gm.get(k) : d, GM_setValue: (k, v) => gm.set(k, v), GM_xmlhttpRequest});
    assert.equal(Sync._R(), null);
    localStorage.setItem('ogc_goals', '["lokalnie"]');
    await Sync._submit(fakeModal(NAME, PASS), true); await idle(Sync);
    assert.equal(Sync.state, 'on', Sync.msg);
    assert.equal(Sync.acct().wt, sec.wt, 'w userscripcie konto nadal jest w pamięci skryptu (bez zmian)');
    assert.ok(server.accts.has(sec.aid));
});
