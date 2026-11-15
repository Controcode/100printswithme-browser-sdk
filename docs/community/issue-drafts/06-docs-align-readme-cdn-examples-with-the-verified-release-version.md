# docs: Align README CDN examples with the verified release version

**Suggested labels:** `documentation`, `good first issue`

## Problem

package.json declares 2.0.3, while README CDN examples are pinned to 2.0.0. The published npm version must be checked before changing these URLs.

## Scope

Verify the currently published package version and intended support range, then update jsDelivr and unpkg examples only if appropriate.

## Acceptance criteria

- Published version independently verified
- both CDN examples use the intended version
- deliberate pinning is explained
- docs and metadata do not contradict each other.
