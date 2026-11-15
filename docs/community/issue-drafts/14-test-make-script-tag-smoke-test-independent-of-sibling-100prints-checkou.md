# test: Make script-tag smoke test independent of sibling 100Prints checkout

**Suggested labels:** `tests`, `help wanted`

## Problem

scripts/script-tag-smoke.mjs resolves a sibling ../100Prints checkout and reads its template/font fixtures, so a clean SDK clone lacks required files.

## Scope

Move required fixtures into this repository or generate minimal synthetic fixtures; avoid private application and customer assets.

## Acceptance criteria

- Runs from a clean standalone clone with documented browser prerequisite
- no sibling checkout
- dependencies mocked/served locally
- server/browser cleanup works on success and failure.
