# test: Add multi-page raster PDF front/back regression tests

**Suggested labels:** `tests`, `help wanted`

## Problem

The v2 PDF API supports including the back side as another page; this should be covered through the public API.

## Scope

Add deterministic front-only and includeBack=true tests using a synthetic template with front and back layers.

## Acceptance criteria

- Test public HundredPrints API where practical
- verify page count and side selection
- no network or production credentials
- npm test passes.
