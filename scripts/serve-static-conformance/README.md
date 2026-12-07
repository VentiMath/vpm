# Independent vserve-static verification

The runtime owns middleware configuration, method/URL dispatch, fallthrough
and error handoff, and generated redirect/405 responses over `vsend`.
The original serve-static 2.2.1 source and full test suite are pinned by commit
and SHA256 in [fixture.json](fixture.json); none is loaded by the runtime.

```sh
npm --prefix scripts/serve-static-conformance ci --ignore-scripts
node scripts/serve-static-conformance/run.cjs --upstream
node scripts/serve-static-conformance/run.cjs
bun scripts/serve-static-conformance/run.cjs --upstream
bun scripts/serve-static-conformance/run.cjs
```

All 92 cases pass on Node 24.22.1 and Bun 1.4.4, against both upstream and VPM.
No expectations are changed or tests skipped. One test-server portability edit
uses `error.stack || String(error)` instead of `error.stack`, identically on
both implementations. Bun's async filesystem errors can lack a stack; without
that edit, two directory-index 404 checks receive an empty body and fail on
upstream too. `--raw` exposes the original server and those failures.

The earlier VPM wrapper failed two Node cases on root-option error wording.
The independent implementation satisfies those original assertions, so the
Express suite no longer needs its two static-root diagnostic adaptations.
The remaining 17 Express diagnostic expectations are unrelated to this package.

December 6 verification:

- 19 focused tests cover GET/HEAD, options and inherited getters, immutable
  snapshots, ignored root getters, mounted redirects, cached/frozen URL objects,
  framing, multiple roots, file-error ownership, HTTP/2 and completion mid-lookup.
- Express: all 1,261 cases pass on Node; 1,255 pass on Bun with six pre-existing
  documented runtime skips.
- The complete offline caller gate passes on Node and Bun, including 246 HTTP
  cases and six Functions Framework startup checks, plus SDK coverage.
- Forty exact archives pass fresh/frozen npm and Bun installs. Each installed
  runtime passes 566 cases, actual HTTP/callable adapters and TS7 consumers.
  The installed static tests resolve their shared primitives from the installed
  package, including the URL cache they freeze and inspect. vserve-static packs
  exactly seven files.
- [Isolated benchmarks](../../packages/vserve-static/bench/README.md) cover seven
  completed-request paths with source hashes, raw samples and process controls.
  They establish neither speedup nor parity.

[verification.json](verification.json) records the original failures, portability
adjustment, acceptance counts and source hashes. CI runs the upstream and VPM
suites on both runtimes and includes static tests in the installed archive gate.
The accompanying vsend follow-up is recorded [separately](../send-conformance/performance-verification.json).

The runtime is complete for the documented contract. Release, application
adoption, and the remaining retained HTTP helper rewrites are separate work.
