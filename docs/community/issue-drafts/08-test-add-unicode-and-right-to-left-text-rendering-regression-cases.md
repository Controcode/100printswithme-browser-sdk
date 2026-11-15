# test: Add Unicode and right-to-left text rendering regression cases

**Suggested labels:** `tests`, `help wanted`

## Problem

Templates may contain many scripts and writing directions; regressions can affect glyph rendering, shaping, or text placement.

## Scope

Add deterministic synthetic tests for Latin diacritics, Devanagari, Arabic/Hebrew directionality, combining marks, and multiline text.

## Acceptance criteria

- Tests do not use real user data or uncontrolled external fonts
- assertions check meaningful output/geometry
- unsupported behavior is documented
- npm test passes.
