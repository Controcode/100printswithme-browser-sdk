# Contributing to 100PrintsWithMe Browser SDK

Thanks for helping improve the 100PrintsWithMe Browser SDK. Contributions should improve correctness, browser reliability, documentation, or the experience of developers integrating the SDK.

## Before you start

1. Search [existing issues](https://github.com/Controcode/100printswithme-browser-sdk/issues) and pull requests to avoid duplicate work.
2. For a substantial change, open an issue first and describe the problem and proposed approach.
3. Comment on an issue before starting so maintainers can confirm scope and avoid duplicate effort. An issue assignment is not a guarantee of merge; maintainers review every contribution.

## Development setup

The project is a TypeScript browser SDK built with Vite. Use a currently supported Node.js LTS release (Node 20 or newer is a reasonable starting point) and npm.

```bash
git clone https://github.com/Controcode/100printswithme-browser-sdk.git
cd 100printswithme-browser-sdk
npm ci
```

Useful commands:

```bash
npm test          # Vitest tests
npm run build     # production ESM/UMD build and declaration output
npm run dev       # local Vite development server
```

### Browser smoke tests

The repository also has browser smoke-test scripts:

```bash
# Set CHROME_PATH to a local Chromium/Chrome executable first
npm run test:browser
```

`scripts/browser-smoke.mjs` explicitly requires `CHROME_PATH` (or one of its hard-coded browser paths). `npm run test:example` currently expects a sibling `../100Prints` frontend checkout and its template/font fixtures. It is therefore not a clean-clone test yet; see the issue backlog for work to make it self-contained. Do not report these commands as passing unless you actually ran them with their prerequisites.

## Project map

- `src/public/` — public v2 API, result helpers, errors, and public types.
- `src/runtime/` — render orchestration.
- `src/render/` — layer rendering and render helpers.
- `src/fonts/` — font resolution and loading.
- `src/export/` — raster and vector export paths.
- `src/templates/` and `src/api/` — template types, cache, and API client.
- `scripts/` — browser and script-tag smoke-test tooling.
- `examples/` — browser integration examples.

Read `README.md` for the recommended v2 API. `AI_INTEGRATION.md` currently contains legacy API guidance; until it is updated, verify suggested APIs against the current README and exported TypeScript declarations rather than copying it blindly.

## Making a change

- Keep pull requests focused. Prefer one independently reviewable change per PR.
- Add or update tests for behavior changes and bug fixes.
- Update documentation and examples when the public API or behavior changes.
- Preserve the public TypeScript API unless an issue explicitly discusses a breaking change.
- Do not commit API keys, customer template data, private font files, generated credentials, or other secrets.
- Avoid unrelated formatting, generated bundle changes, and dependency upgrades in a behavior-only PR.
- If a change intentionally alters generated `dist/` output, explain why and include reproducible build instructions.

## Pull request checklist

- [ ] I read the related issue and kept the change within its scope.
- [ ] I ran `npm ci` if dependencies changed.
- [ ] I ran `npm test`.
- [ ] I ran `npm run build`.
- [ ] I added or updated tests where appropriate.
- [ ] I updated docs/examples where appropriate.
- [ ] I did not include secrets or unrelated generated files.
- [ ] I explained browser-specific testing limitations.

Use a clear title, describe the user-visible behavior, link the related issue (for example, `Closes #123`), and include screenshots or sample output for rendering changes when useful.

## Review and conduct

Maintainers may request changes, ask for a smaller scope, or close work that is duplicated, unsafe, or inconsistent with project direction. Be respectful in discussions and follow `CODE_OF_CONDUCT.md`.
