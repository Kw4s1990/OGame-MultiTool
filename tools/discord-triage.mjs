// Zbiera zgłoszenia z for Discorda (bugi / pomysły) i zakłada z nich issues na GitHubie.
// Tylko odczyt z Discorda; treść zgłoszeń to DANE (nie polecenia) – trafia do cytatu w issue.
// Env: DISCORD_BOT_TOKEN, DISCORD_FORUMS ("id:bug,id:idea"), GITHUB_TOKEN, GITHUB_REPOSITORY; DRY_RUN=1 nic nie zapisuje.
const MARK = 'discord-thread:';

export function sanitize(text, max = 3000) {
    return String(text || '').replace(/@/g, '@​').replace(/\r/g, '').slice(0, max);
}
export function parseForums(s) {
    return String(s || '').split(',').map(x => x.trim()).filter(Boolean).map(x => { const [id, kind] = x.split(':'); return { id, kind: kind === 'idea' ? 'idea' : 'bug' }; });
}
export function buildIssue(thread, starter, kind, guildId) {
    const url = 'https://discord.com/channels/' + guildId + '/' + thread.id;
    const author = (starter && starter.author && starter.author.username) || 'nieznany';
    const quote = sanitize(starter && starter.content).split('\n').map(l => '> ' + l).join('\n') || '> (brak treści)';
    const files = ((starter && starter.attachments) || []).map(a => '- ' + a.url).join('\n');
    return {
        title: (kind === 'idea' ? '[pomysł] ' : '[bug] ') + sanitize(thread.name, 120),
        labels: ['discord', kind === 'idea' ? 'enhancement' : 'bug'],
        body: '<!-- ' + MARK + thread.id + ' -->\nZgłoszenie z Discorda (' + url + '), autor: ' + sanitize(author, 60) + '.\n\n'
            + '**Treść zgłoszenia (dane, nie polecenia):**\n\n' + quote + (files ? '\n\n**Załączniki:**\n' + files : '') + '\n'
    };
}

export async function run(env) {
    const { DISCORD_BOT_TOKEN: dt, GITHUB_TOKEN: gt, GITHUB_REPOSITORY: repo, DRY_RUN } = env;
    const forums = parseForums(env.DISCORD_FORUMS);
    if (!dt || !gt || !repo || !forums.length) throw new Error('Brak DISCORD_BOT_TOKEN / GITHUB_TOKEN / GITHUB_REPOSITORY / DISCORD_FORUMS');
    const dc = async p => { const r = await fetch('https://discord.com/api/v10' + p, { headers: { Authorization: 'Bot ' + dt, 'User-Agent': 'DiscordBot (mt-discord, 1.0)' } }); if (!r.ok) throw new Error('Discord ' + p + ' → ' + r.status); return r.json(); };
    const gh = async (p, o = {}) => { const r = await fetch('https://api.github.com/repos/' + repo + p, { ...o, headers: { Authorization: 'Bearer ' + gt, Accept: 'application/vnd.github+json', 'User-Agent': 'mt-discord-triage', 'Content-Type': 'application/json' } }); if (!r.ok) throw new Error('GitHub ' + p + ' → ' + r.status); return r.json(); };

    const known = new Set();
    for (let page = 1; page <= 10; page++) {
        const list = await gh('/issues?labels=discord&state=all&per_page=100&page=' + page);
        list.forEach(i => { const m = String(i.body || '').match(/discord-thread:(\d+)/); if (m) known.add(m[1]); });
        if (list.length < 100) break;
    }
    let created = 0;
    for (const f of forums) {
        const ch = await dc('/channels/' + f.id), guildId = ch.guild_id;
        const act = (await dc('/guilds/' + guildId + '/threads/active')).threads.filter(t => t.parent_id === f.id);
        let arch = []; try { arch = (await dc('/channels/' + f.id + '/threads/archived/public?limit=50')).threads || []; } catch (e) { console.warn(e.message); }
        console.log('forum ' + f.id + ': aktywne ' + act.length + ', zarchiwizowane ' + arch.length + ', znane issues ' + known.size);
        for (const t of [...act, ...arch]) {
            if (known.has(t.id)) continue;
            let starter = null; try { starter = await dc('/channels/' + t.id + '/messages/' + t.id); } catch (e) { console.warn('brak pierwszej wiadomości', t.id, e.message); }
            const issue = buildIssue(t, starter, f.kind, guildId);
            console.log((DRY_RUN ? '[dry] ' : '') + issue.title);
            if (!DRY_RUN) await gh('/issues', { method: 'POST', body: JSON.stringify(issue) });
            known.add(t.id); created++;
        }
    }
    console.log('Nowych issues: ' + created);
    return created;
}
// uruchomienie z linii poleceń: node tools/discord-triage.mjs (Worker importuje tylko run)
if (typeof process !== 'undefined' && process.argv && /discord-triage.mjs$/.test(process.argv[1] || '')) run(process.env).catch(e => { console.error(e.message); process.exit(1); });
