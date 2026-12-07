# First-event acceptance

[fixture.json](fixture.json) pins the original ee-first 1.1.1 source archive.
The shared [runner](../event-lifecycle-conformance.cjs) replaces only the package
entry for VPM runs. All 8 original tests run without assertion changes or skips.

```sh
npm --prefix scripts/ee-first-conformance ci --ignore-scripts
node scripts/ee-first-conformance/run.cjs --upstream
node scripts/ee-first-conformance/run.cjs
bun scripts/ee-first-conformance/run.cjs --upstream
bun scripts/ee-first-conformance/run.cjs
```

`VPM_FIRST_ENTRY` can point at an installed package. [verification.json](verification.json)
records the current test counts, benchmarks and source hashes. The HTTP archive
gate checks the package through its real callers as well.

[Cleanup probes](cleanup-regressions.cjs) compare duplicate dispatch, throwing
removal hooks and reentrant registration failures against original ee-first.
The recorded results distinguish upstream behavior from VPM fixes.

[Node results](cleanup-node.json) and [Bun results](cleanup-bun.json) preserve the
upstream counterexamples alongside the corrected results.
