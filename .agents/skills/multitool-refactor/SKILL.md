---
name: multitool-refactor
description: Plan or perform incremental migration of shared-scope fragments to modules.
---

# multitool-refactor

Read ARCHITECTURE.md, ROADMAP.md and src/order.json. Trace declarations, initialization order, side effects and consumers before extraction. Extract one pure function or coherent boundary at a time; introduce explicit dependencies and contract tests. Never reorder fragments casually or edit generated dist. Preserve build and extension compatibility.

Follow project AGENTS.md. Keep reports concise, in Polish unless requested otherwise.
