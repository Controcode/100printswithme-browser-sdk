# docs: Make AI_INTEGRATION.md lead with the v2 HundredPrints API

**Suggested labels:** `documentation`, `good first issue`

## Problem

README presents HundredPrints as the recommended v2 API, while AI_INTEGRATION.md starts with the legacy BrowserSDK/key/payload interface and legacy UMD global. AI assistants are explicitly told to read that guide first.

## Scope

Make v2 the primary guide; add correct ESM and UMD examples; move legacy BrowserSDK guidance to a clearly labeled compatibility/migration section; verify names against current public source and declarations.

## Acceptance criteria

- Clearly distinguish v2 and legacy APIs
- no stale global or option is shown as the recommended v2 path
- examples use exported methods and include result cleanup
- guide agrees with README.
