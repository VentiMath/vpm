# HTTP completion acceptance

[fixture.json](fixture.json) pins the original on-finished 2.4.2 source archive.
The shared [runner](../event-lifecycle-conformance.cjs) replaces only the package
entry for VPM runs. All **45 original tests** run without adaptations or skips on
Node and Bun, including real HTTP, pipelining, aborts, upgrades, CONNECT and async
context. Upstream controls use the pinned original ee-first 1.1.1 dependency.

```sh
npm --prefix scripts/on-finished-conformance ci --ignore-scripts
node scripts/on-finished-conformance/run.cjs --upstream
node scripts/on-finished-conformance/run.cjs
bun scripts/on-finished-conformance/run.cjs --upstream
bun scripts/on-finished-conformance/run.cjs
```

`VPM_FINISHED_ENTRY` can select an installed package. [verification.json](verification.json)
records local regressions, exact archives, HTTP callers and benchmark evidence.
The original deprecated finished fallback is preserved for structural callers;
current responses prefer writableEnded. Async-resource destruction is tested
through API calls on both runtimes and low-level hooks on Node.
