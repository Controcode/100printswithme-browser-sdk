# build: Add GitHub Actions CI for tests and production build

**Suggested labels:** `build`, `help wanted`

## Problem

The repository has npm test/build scripts but no workflow is present in the inspected default-branch tree.

## Scope

Add a PR/push workflow that checks out the repo, installs with npm ci, runs npm test, and runs npm run build on agreed Node LTS versions.

## Acceptance criteria

- Workflow runs on pull requests and main pushes
- read-only permissions
- lockfile install
- failures fail the check
- Node versions are maintainer-approved.
