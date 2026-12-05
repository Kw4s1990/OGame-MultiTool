---
name: multitool-testing
description: Reproduce bugs and validate MultiTool changes with local tests.
---

# multitool-testing

Inspect tests and docs/TESTING.md. Add a focused regression fixture before fixing a bug when feasible. Run npm test, npm run build:all and npm run test:browser as appropriate. npm run test:baseline is an import integrity check, expected to differ after intentional source changes; never update baseline to hide differences. Use synthetic fixtures; no real game traffic without explicit permission. Report actual results and untested behavior.

Follow project AGENTS.md. Keep reports concise, in Polish unless requested otherwise.
