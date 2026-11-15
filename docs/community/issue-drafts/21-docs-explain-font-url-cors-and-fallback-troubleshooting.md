# docs: Explain font URL, CORS, and fallback troubleshooting

**Suggested labels:** `documentation`, `good first issue`

## Problem

Custom fonts and remote assets may fail due to wrong URLs, CORS restrictions, or missing font files.

## Scope

Document troubleshooting based on src/fonts implementation, distinguishing recoverable provider fallback from explicit custom-font failure.

## Acceptance criteria

- All statements source-verified
- includes safe local checks
- does not advise disabling browser security or production wildcard CORS
- error codes accurate.
