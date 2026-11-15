# test: Add cross-browser smoke coverage for supported engines

**Suggested labels:** `tests`, `help wanted`

## Problem

Canvas, font loading, SVG, and PDF behavior can differ across browser engines. The current smoke script launches Chromium through CHROME_PATH.

## Scope

After making the harness reproducible, add a documented matrix for agreed Chromium/Firefox/WebKit versions.

## Acceptance criteria

- Browser versions recorded
- CI setup deterministic
- core assertions shared where possible
- do not silently skip unavailable engines.
