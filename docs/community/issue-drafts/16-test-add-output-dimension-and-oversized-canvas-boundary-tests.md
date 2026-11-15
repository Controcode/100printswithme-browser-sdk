# test: Add output dimension and oversized canvas boundary tests

**Suggested labels:** `tests`, `help wanted`

## Problem

Large templates and high quality settings can cause browser canvas limits or memory pressure; invalid dimensions need explicit behavior.

## Scope

Test valid, zero/negative, and boundary dimensions based on existing validation. Avoid inventing a cross-browser hard limit without evidence.

## Acceptance criteria

- Invalid/boundary behavior covered
- no arbitrary limits
- errors are actionable
- npm test passes.
