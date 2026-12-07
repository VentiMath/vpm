# etag acceptance

The original etag 2.0.0 source/tests archive is pinned by revision and SHA-256 in
[fixture.json](fixture.json). The runner bridges Vitest describe/it.each to Mocha;
Node and Bun strip the spec's TypeScript syntax natively. Test bodies stay intact
except one documented assertion: invalid Date metadata must throw in VPM, while
upstream emits a `NaN` tag. `--unadapted` demonstrates that difference.

```sh
npm --prefix scripts/etag-conformance ci --ignore-scripts
node scripts/etag-conformance/run.cjs --upstream
node scripts/etag-conformance/run.cjs
bun scripts/etag-conformance/run.cjs --upstream
bun scripts/etag-conformance/run.cjs
```

`VPM_ETAG_ENTRY` selects an installed package directory. Current and legacy
wire formats have their own local and packed-install tests. See
[verification.json](verification.json) for callers, runtime counts and benchmarks.
