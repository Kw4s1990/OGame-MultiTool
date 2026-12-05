# Module navigation

Based on develop src/order.json and architecture documentation; responsibility inferred from filenames, not a verified call graph.

| Area | Entry points |
|---|---|
| Startup | src/core/bootstrap.js, engine.js, init.js |
| State | src/core/config.js, state.js; src/data/storage.js |
| Account | src/data/empire-sync.js, empire-data.js, account-lifeforms.js; src/ui/account-table.js |
| Goals | src/features/goals.js, checklist.js; src/calculators/goal-budget.js |
| UI | src/ui/game-style.js, layouts.js, main-panel.js, window-frame.js |
| Economy | src/calculators/cost-engine.js, time-engine.js, points.js |
| Network | src/data/network.js; src/security/sync.js |
| Expeditions | src/features/expedition-stages.js, expedition-markers.js |
| Extension | extension/src, tools/build-extension.mjs |

All 63 fragments share scope; src/order.json is authoritative. Read targeted files and verify symbol dependencies before edits.
