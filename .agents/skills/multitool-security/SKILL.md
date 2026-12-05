---
name: multitool-security
description: Review storage, network, sync, extension permissions and sensitive data handling.
---

# multitool-security

Inspect SECURITY.md, src/security/sync.js, src/data/network.js, src/data/storage.js and relevant extension/src files. Trace trust boundaries, validate inputs and message origins, inspect DOM injection and permission scope. Do not expose secrets or account data, weaken authentication, add game-state-changing requests or broaden permissions without explicit approval. Use redacted fixtures. Report findings with severity and evidence.

Follow project AGENTS.md. Keep reports concise, in Polish unless requested otherwise.
