# mt-discord – zgłoszenia z Discorda → issues na GitHubie

Worker z Cron Triggerem (co 5 min). Czyta fora `bugi` i `pomysły` (tylko odczyt) i zakłada issue z etykietą `discord`;
duplikaty rozpoznaje po znaczniku `discord-thread:<id>` w treści issue. Treść zgłoszenia trafia do cytatu jako dane.

Wdrożenie (z tego katalogu; wymaga `npx wrangler login`):

    npx wrangler secret put DISCORD_BOT_TOKEN
    npx wrangler secret put GITHUB_TOKEN     # fine-grained, repo OGame-MultiTool, tylko „Issues: read & write”
    npx wrangler deploy

Test bez zapisu: `DRY_RUN=1 DISCORD_BOT_TOKEN=… GITHUB_TOKEN=… GITHUB_REPOSITORY=… DISCORD_FORUMS=… node tools/discord-triage.mjs` (z katalogu głównego repo).
Wycofanie: `npx wrangler rollback` albo usunięcie Workera w panelu Cloudflare.
