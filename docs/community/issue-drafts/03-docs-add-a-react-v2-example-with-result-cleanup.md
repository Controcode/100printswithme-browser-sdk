# docs: Add a React v2 example with result cleanup

**Suggested labels:** `documentation`, `good first issue`

## Problem

React users need a current v2 example, especially for generated Blob/object-URL lifecycle management.

## Scope

Add a component with dynamic data, loading/error state, preview or download flow, and cleanup when results are replaced or the component unmounts.

## Acceptance criteria

- Use v2 API/types
- avoid recreating the client on every render
- call revoke() for retained results
- avoid real keys or customer data.
