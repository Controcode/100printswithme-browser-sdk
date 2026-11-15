# test: Add deterministic PDF output regression fixtures

**Suggested labels:** `tests`, `help wanted`

## Problem

Raster and vector PDF changes may cause regressions not caught by current unit tests.

## Scope

Create minimal synthetic templates and semantic PDF assertions such as page count, media box, extracted text, and vector/raster markers.

## Acceptance criteria

- Fixture provenance/license clear
- raster and vector cases covered
- no network/credentials
- assertions avoid fragile byte-for-byte comparisons.
