# Independent vdebug verification

The logger state, percent-token dispatcher and Node/browser adapters are
independently implemented. The existing VPM-authored literal wildcard compiler
remains; palette values retain compatibility. Upstream runtime is a test control,
not a runtime dependency. The full original repository is pinned by commit and
SHA256 in [fixture.json](fixture.json).

```sh
npm --prefix scripts/debug-conformance ci --ignore-scripts
node scripts/debug-conformance/run.cjs --upstream
node scripts/debug-conformance/run.cjs
bun scripts/debug-conformance/run.cjs --upstream
bun scripts/debug-conformance/run.cjs
node scripts/debug-conformance/browser.cjs
```

All 16 original tests pass on Node 24.22.1 and Bun 1.4.4 with one explicit
VPM adaptation: `enable(true)` throws a TypeError under the existing VPM
contract. `--unadapted` exposes that one difference; no cases are skipped.
The control runs without the adaptation.

Sinon 14 cannot spy on Bun's accessor descriptor for `util.formatWithOptions`.
[runtime.cjs](runtime.cjs) materializes the same native function as a data
property in the test process, equally for upstream and VPM. It changes neither
formatter behavior nor the production package. Without it, both suites fail
before running assertions.

Twenty focused tests cover 92,456 exhaustive short pattern/name pairs,
2,000 generated Unicode/punctuation configurations, 4,096 percent-token argument
vectors, strict inputs, snapshot consistency, monotonic clocks, terminal
capabilities, JSON/CSS formatting and blocked storage. Chrome compares 19 paired
console vectors plus actual localStorage initialization/persistence, namespace
filters and inherited sinks. Truthy upstream color capability is normalized to
a boolean; emitted CSS and argument positions are compared unchanged.

[Isolated benchmarks](../../packages/vdebug/bench/README.md) include configuration
overhead as well as matching/core-call improvements. The shared HTTP integration
and exact archive gates verify real callers, installed dependencies and types.
Forty fresh/frozen HTTP archives pass 596 tests per installed runtime, TS7 and
Chrome checks. The full caller gate passes 246 HTTP and six Framework startup
checks on each runtime. Express passes 1,261 Node cases and 1,255 Bun cases with
six pre-existing runtime skips. One initial Bun 404 passed on an unmodified
rerun; its cause is not established.
[verification.json](verification.json) preserves this result and source hashes.
Release and app adoption remain separate work.
