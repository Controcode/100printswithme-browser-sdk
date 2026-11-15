# test: Add ESM and UMD package-entry smoke tests

**Suggested labels:** `tests`, `build`, `help wanted`

## Problem

A successful build may not catch broken package entry paths, missing declarations, or a mismatched UMD global.

## Scope

Add an isolated smoke test importing the built ESM entry and loading the UMD build; verify the documented v2 public constructor.

## Acceptance criteria

- Runs after build
- checks package.json entry paths
- no sibling repo dependency
- UMD global verified from artifact.
