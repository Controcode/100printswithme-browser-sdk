# Project Roadmap (Proposal)

This roadmap is a proposed planning document for maintainer review. It is not a promise that every item will ship or a commitment to a release date. Discuss substantial additions in an issue before implementing them.

## 1. Contributor and release foundations

- [ ] Add automated CI for the unit-test and production-build baseline.
- [ ] Make browser smoke tests reproducible from a clean clone.
- [ ] Publish contribution, issue-reporting, and pull-request guidance.
- [ ] Establish a release checklist that verifies README examples against the package being published.

## 2. Public API clarity

- [ ] Make the v2 `HundredPrints` API the primary path in all first-party documentation.
- [ ] Clearly label and document the legacy `BrowserSDK` compatibility API.
- [ ] Add framework examples for React, Next.js App Router, and Vue 3.
- [ ] Document error codes, output result lifecycle, and `revoke()` cleanup.

## 3. Rendering correctness and compatibility

- [ ] Expand tests for Unicode, right-to-left text, variable substitution, and missing values.
- [ ] Expand tests for image assets, fonts, front/back rendering, and multi-page PDF output.
- [ ] Add repeatable browser coverage across supported engines after the smoke harness is self-contained.
- [ ] Document a browser support matrix based on tested behavior.

## 4. Performance and developer experience

- [ ] Add reproducible benchmarks for representative templates and output formats.
- [ ] Measure memory use and object-URL lifecycle during repeated rendering.
- [ ] Improve diagnostics for asset and font loading failures.
- [ ] Add small, runnable examples that do not require a private production key.

## How to propose roadmap work

Open a feature request with the use case, expected API behavior, alternatives considered, and compatibility impact. The maintainers should update this roadmap when priorities are agreed.
