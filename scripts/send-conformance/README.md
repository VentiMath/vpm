# vsend compatibility checks

The independent `vsend` 1.2.1 runtime implements the file-delivery contract used
by Express `sendFile`/`download` and serve-static. The original `send` source and
tests are pinned by commit and archive SHA256 in [fixture.json](fixture.json).
They are comparison fixtures, excluded from the runtime package.

```sh
npm --prefix scripts/send-conformance ci --ignore-scripts
node scripts/send-conformance/run.cjs --upstream
node scripts/send-conformance/run.cjs
bun scripts/send-conformance/run.cjs --upstream
bun scripts/send-conformance/run.cjs
```

All 139 original cases pass against upstream on Node 24.22.1 and Bun 1.4.4. VPM
passes all 139 after exactly two assertion changes in [adapt.cjs](adapt.cjs):
a weak tag cannot satisfy If-Match (412), or authorize a range through If-Range
(full 200 body). These preserve VPM's existing strong-validator rules under
[RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1).
No test is skipped. `--unadapted` exposes both intentional differences.

Before this rewrite, VPM passed 132 cases without adaptations. Four failures
were option-error wording. Another exposed missing Content-Range on the actual
response before a custom 416 handler ran. The two strong-validator differences
are retained. The rewrite also prevents a late reader error from reporting a
second terminal event after successful completion. Both new regression tests
fail against the saved previous runtime and pass after the change.

December 6 verification:

- 29 focused tests on Node and Bun: HTTP/2, ranges, validators, stream cleanup,
  short reads, early disconnect, hook ordering and option snapshots.
- 46 combined send/serve-static tests on both runtimes.
- Express: 1,261 passes on Node; 1,255 passes and six pre-existing runtime skips
  on Bun. The initial Node run returned an unexpected 404 in a raw-body type
  filter case; the upstream control and unchanged VPM rerun passed. The cause
  remains unresolved and is recorded, not hidden behind automatic retries.
- Complete offline integration passes on both runtimes, including 246 HTTP
  checks and six Functions Framework startup checks, plus SDK caller coverage.
- Forty exact package archives pass fresh and frozen npm/Bun installs. Each
  installed runtime passes 546 regression/corpus cases, actual HTTP/callable
  adapters and TS7 consumers. The packed vsend has exactly eight files.
- [Isolated benchmarks](../../packages/vsend/bench/README.md) retain all samples,
  source hashes and identical-source controls. No broad speedup is established.

[verification.json](verification.json) records counts, the initial Express
failure, pre-rewrite regression evidence and source hashes. CI runs upstream
and VPM conformance separately on Node and Bun. The Express archive gate also
runs these focused delivery tests from the installed packages.

This completes the vsend runtime rewrite, not the surrounding HTTP dependency
rewrites, publication or VentiMath adoption. Root checks remain lexical;
symlinks are followed and stat/open are separate operations.

The [performance follow-up](performance-verification.json) adds snapshot-reuse
coverage (30 focused tests), native completion watching and duplicate-work
removal. All 139 compatibility cases still pass on both runtimes. Its measured
HTTP gains remain unestablished; the benchmark report retains both short and
longer-batch results, controls, and the incomplete Bun comparison.
