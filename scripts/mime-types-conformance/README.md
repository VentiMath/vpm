# MIME helper conformance

Target: mime-types 3.0.2 and mime-db 1.54.0, checked December 10, 2026.
`fixture.json` pins the verified upstream source archive; package-lock.json pins
the official npm control and Mocha. No upstream runtime is shipped by vmime-types.

```sh
npm --prefix scripts/mime-types-conformance ci --ignore-scripts
node scripts/mime-types-conformance/run.cjs --upstream
node scripts/mime-types-conformance/run.cjs
bun scripts/mime-types-conformance/run.cjs --upstream
bun scripts/mime-types-conformance/run.cjs
node --test packages/vmime-types/test/*.test.cjs packages/vmime-db/test/*.test.cjs
bun test packages/vmime-types/test/*.test.cjs packages/vmime-db/test/*.test.cjs
node scripts/express-conformance/archives.cjs
```

All 47 upstream assertions run unchanged, with no skipped tests. The entry shim
provides an empty `_extensionConflicts` list only for upstream's non-asserting
console diagnostic. That private field is deliberately absent from VPM's public
API; no assertion is replaced by the shim. Set `VPM_MIME_TYPES_ENTRY` to verify
an installed archive; set `OUTPUT` to retain the complete Mocha JSON report.

An additional reproducible comparison, `node scripts/mime-types-conformance/previous.cjs`
(or Bun), reads the prior committed runtime from Git at `0bdd3480` and compares
60,000 results from 20,000 seeded valid/malformed headers. It requires that commit
in local history; CI uses the self-contained upstream and regression fixtures.

The local suite checks all 1,239 extension mappings, 2,522 types, 4,000 generated
paths and the intentional parameter/immutability differences. The HTTP archive
gate also runs this upstream suite and the local tests against actual installed
packages on Node and Bun, with npm and Bun fresh/frozen installs and TypeScript
consumers. Shared integration covers 246 HTTP and six Functions Framework startup
checks. See [verification.json](verification.json) for the recorded run and
[benchmarks](../../packages/vmime-types/bench/README.md) for isolated measurements.
