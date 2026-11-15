# build: Add a release checklist and verify package contents before publish

**Suggested labels:** `build`, `help wanted`

## Problem

The package exposes ESM, UMD, and TypeScript declarations; release steps should validate the package contents and examples before publishing.

## Scope

Add a maintainer checklist or script for tests/build, npm pack --dry-run, expected entry files, and version consistency. Do not automate npm publish.

## Acceptance criteria

- Covers versioning, notes, tests, build, and package contents
- verifies entry files
- no publish credentials
- runnable locally.
