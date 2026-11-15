# docs: Add API lifecycle guidance for downloads and previews

**Suggested labels:** `documentation`, `good first issue`

## Problem

The v2 API exposes Blob/object-URL results and revoke(), but developers need a clear lifecycle guide.

## Scope

Add examples for direct download, image preview, replacing previews, and component cleanup. Explain that object URLs are temporary, not permanent public URLs.

## Acceptance criteria

- Uses current v2 API
- long-lived previews clean up
- direct-download guidance matches implementation
- no legacy API presented as v2 default.
