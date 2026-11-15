# test: Add image asset loading failure and fallback coverage

**Suggested labels:** `tests`, `help wanted`

## Problem

Rendering may encounter unavailable, malformed, or unsupported image assets, and behavior should be predictable.

## Scope

Test successful image fixtures, failed requests, unsupported responses, and malformed images with mocked network calls.

## Acceptance criteria

- No third-party network dependency
- expected behavior is asserted
- errors preserve useful context without credential leakage
- npm test passes.
