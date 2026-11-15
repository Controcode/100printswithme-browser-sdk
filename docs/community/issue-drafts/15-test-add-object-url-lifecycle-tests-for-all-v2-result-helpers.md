# test: Add object URL lifecycle tests for all v2 result helpers

**Suggested labels:** `tests`, `help wanted`

## Problem

The v2 result objects expose revoke(), and repeated rendering can leak memory if URL cleanup is incorrect.

## Scope

Review src/public/results.ts and test create/revoke/download behavior, including repeated revoke calls and helper cleanup.

## Acceptance criteria

- Mock createObjectURL/revokeObjectURL
- revoke is idempotent
- URLs are not revoked before use
- npm test passes.
