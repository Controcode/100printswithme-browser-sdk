# docs: Verify and document the UMD global for the current build

**Suggested labels:** `documentation`, `good first issue`

## Problem

The README describes a script-tag path and the UMD global, while legacy browser smoke coverage also exists. The exact current global should be verified from the build.

## Scope

Build the package, inspect its UMD output, and document one verified v2 script-tag example. Clearly separate any supported legacy global.

## Acceptance criteria

- Global name verified from output
- README and example match
- errors are handled
- object URLs are cleaned
- no secret/customer data is committed.
