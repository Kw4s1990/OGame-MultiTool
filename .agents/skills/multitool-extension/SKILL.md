---
name: multitool-extension
description: Maintain Tampermonkey and Chromium extension compatibility.
---

# multitool-extension

Read ARCHITECTURE.md and inspect extension/src and tools/build-extension.mjs. Preserve MAIN/ISOLATED boundary, MessageChannel validation, storage queue and minimal permissions. Test both targets; do not install both simultaneously. Do not assume missing legacy UI is implemented. Build via npm run build:all; never edit generated extension/dist.

Follow project AGENTS.md. Keep reports concise, in Polish unless requested otherwise.
