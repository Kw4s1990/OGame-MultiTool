// Cloudflare Worker „mt-discord”: co 5 min zakłada issues na GitHubie z nowych wątków for Discorda.
// Osobny od mt-czat (inne sekrety, brak migracji Durable Objects). Sekrety: DISCORD_BOT_TOKEN, GITHUB_TOKEN.
import { run } from '../../tools/discord-triage.mjs';

export default {
    async scheduled(_event, env, ctx) { ctx.waitUntil(run(env).catch(e => console.error('triage:', e.message))); },
    async fetch() { return new Response('mt-discord ok'); }
};
