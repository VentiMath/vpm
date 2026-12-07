# fresh acceptance

The original fresh 3.0.0 source/tests archive is pinned in [fixture.json](fixture.json).
The runner substitutes the imported implementation and bridges Vitest's used
assertion/test APIs to Mocha and Node assertions. Its small Date mock supports
only the suite's fixed-clock operations; production uses the runtime Date.
Both runtimes strip the TypeScript spec natively. All 204 cases run, including
Node server/header behavior, preconditions, strong ranges and date cutoffs.

[adapt.cjs](adapt.cjs) changes six expectations to retain VPM's established tag
character validation: four quoted-content freshness cases and two If-Range
cases. It asserts source markers before applying them. No new date or
cache-control differences are hidden in adaptations; those API generations are
explicit in the current and legacy entries.

```sh
npm --prefix scripts/fresh-conformance ci --ignore-scripts
node scripts/fresh-conformance/run.cjs --upstream
node scripts/fresh-conformance/run.cjs
bun scripts/fresh-conformance/run.cjs --upstream
bun scripts/fresh-conformance/run.cjs
```

`--unadapted` demonstrates the six strict-tag differences.
`VPM_FRESH_ENTRY` selects an installed package directory. The HTTP archive gate
also checks the legacy API through actual Express and send callers. See
[verification.json](verification.json) for counts, benchmarks and evidence.
