# test: Expand dynamic variable substitution edge-case coverage

**Suggested labels:** `tests`, `help wanted`

## Problem

The variable resolver needs explicit expected behavior for missing keys, empty strings, 0, false, null, newlines, braces, and HTML-like values.

## Scope

Review variable-resolver.ts and layer renderers; define intended semantics and add regression tests for supported value types.

## Acceptance criteria

- Tests cover missing/null/empty/numeric/boolean/multiline values
- values are not executed as markup/code
- npm test passes.
