# Ky conformance

Pinned controls are Ky 2.2.0 and the application's Ky 1.8.1. Public documentation
and declarations informed the independent implementation. The controls remain
fixture-only, with full distribution hashes in [provenance.json](provenance.json).
No upstream runtime is packaged in vky.

- `run.mjs`: 24 current and 20 application public-API snapshots, including request
  preparation, hook order, error data, JSON mutations and raw statuses.
- `matrix.mjs`: 160 query/header and retry-status/method combinations, compared
  exactly against each pinned control.
- `wire.mjs`: 22 native HTTP scenarios against a local server, including redirects,
  multipart uploads, replayed PUT bodies, HTTP errors, timeouts and cancellation.
  Four additional VPM checks exercise body deadlines and caller abort after headers.
- `browser.cjs`: bundles the same public API and native HTTP cases and compares
  upstream/VPM in real Chrome. No live app account or backend is used.
- `types.cjs`: strict TypeScript 7 ESM/CJS NodeNext and Bundler consumers, including
  awaited JSON, typed HTTP error bodies, positional normalized hook options
  and negative checks for APIs outside the supported scope.
- `archives.cjs`: exact local tarball, isolated npm/Bun installs, frozen reinstall,
  CJS/ESM class identity, both public entry points, unit tests and installed types.
- Package unit tests separately cover timeout/abort ownership, infinite backoff,
  all input/default/call signals, body size/cancellation, configuration validation,
  hook responses, query layers and API entry boundaries. Follow-up tests ensure a
  body timeout aborts the transport too, timed-out attempts cannot poison retries,
  hook-produced bodies stay bounded, and asynchronous JSON parsers respect abort.

Only generated wire fields such as Content-Length are omitted from synthetic
request snapshots. Runtime-specific Fetch defaults are compared within the same
runtime. API errors are compared semantically; message wording is not normalized
into a claim of exact wording compatibility. No private app source or credentials
are stored in these fixtures.

```sh
npm --prefix scripts/ky-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/ky-conformance/check-controls.cjs
node --test packages/vky/test/index.test.cjs
bun test packages/vky/test/index.test.cjs
node scripts/ky-conformance/run.mjs
bun scripts/ky-conformance/run.mjs
node scripts/ky-conformance/matrix.mjs
bun scripts/ky-conformance/matrix.mjs
node scripts/ky-conformance/wire.mjs
bun scripts/ky-conformance/wire.mjs
node scripts/ky-conformance/browser.cjs
node scripts/ky-conformance/types.cjs
node scripts/ky-conformance/archives.cjs
```

## Site trial

The [recorded revision](../../packages/vky/PROVENANCE.json) used Ky 1.8.1.
An isolated copy replaced Ky with the packed `vky` dependency, targeting
`vky/legacy` in imports, dynamic imports and test mocks. The same trial
substituted the packed swipe hook. Nothing changed in the request logic.
Both control and candidate passed the production build, typecheck and 209
tests across 13 selected files on Bun 1.5.0. The lockfile retained 777
records and changed only those two package names. One results-page selection
test timed out once during concurrent checks. It mocks the API method, passed
twice in isolation on each version and passed on the complete targeted rerun.

The site test setup mocks Ky. A separate production-mode Chrome fixture
loaded both actual API factories with an injected Fetch transport. Query
encoding, header addition and removal, JSON mutation, readable 400 and 403
bodies, and a raw 409 with `throwHttpErrors: false` matched the control.
The trial used no credentials, live backend or application deployment.

## Measurements

[Application calls](../../packages/vky/bench/application/README.md) compare the
legacy entry to Ky 1.8.1. [Root measurements](../../packages/vky/bench/results/README.md)
use Ky 2.2.0. Run each suite separately in the process-isolated harness with
the workspace runtimes. The [previous implementation](../../packages/vky/bench/previous/README.md)
comparison reconstructs the older VPM source from commit `552f1a3`.
