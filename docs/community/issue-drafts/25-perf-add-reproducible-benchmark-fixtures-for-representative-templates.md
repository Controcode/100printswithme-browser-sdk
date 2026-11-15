# perf: Add reproducible benchmark fixtures for representative templates

**Suggested labels:** `performance`, `help wanted`

## Problem

Performance changes are difficult to evaluate without representative repeatable workloads.

## Scope

Add small, medium, and layer-heavy synthetic fixtures; measure render time and output size for selected formats/quality levels.

## Acceptance criteria

- No user data
- records environment, format, quality, dimensions, timing, and size
- initially informational rather than flaky CI thresholds.
