# test: Cover font fallback for missing weights and styles

**Suggested labels:** `tests`, `help wanted`

## Problem

Font loading considers family, weight, and style. A requested bold/italic face may be unavailable even when the family exists.

## Scope

Extend font tests for missing weights/styles, recoverable provider failures, and explicit custom-font failures using controlled fixtures.

## Acceptance criteria

- Regular/bold/italic cases covered
- recoverable fallback distinguished from custom-font failure
- no live font requests
- npm test passes.
