---
name: multitool-performance
description: Diagnose CPU, memory, DOM churn, polling and cache issues.
---

# multitool-performance

Inspect src/core/touch-performance.js, src/core/engine.js, src/core/init.js and relevant feature. Measure before optimizing using local fixtures or approved read-only browser inspection. Check observer lifecycle, timer cleanup, duplicate listeners, cache invalidation and layout thrashing. Preserve behavior; compare before/after metrics and test repeated navigation.

Follow project AGENTS.md. Keep reports concise, in Polish unless requested otherwise.
