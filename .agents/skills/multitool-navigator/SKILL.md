---
name: multitool-navigator
description: Locate relevant MultiTool code before editing; use for investigation and token-efficient navigation.
---

# multitool-navigator

Read src/order.json only when locating fragments. Search targeted symbols with rg; exclude baseline, dist, node_modules and extension/dist. Read bounded line ranges, trace callers and shared globals. Start with docs/MODULE-MAP.md. Never assume fragments are standalone modules. Use RTK for supported commands if available; bypass when output is incomplete. Report relevant paths, not full source dumps.

Follow project AGENTS.md. Keep reports concise, in Polish unless requested otherwise.
