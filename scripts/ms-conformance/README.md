# Independent vms verification

The runtime is independently implemented for ms 2.1.3: a 100-character bounded
numeric scanner, unit-alias lookup and magnitude-based formatter. Original
runtime code exists only in test controls. [fixture.json](fixture.json) pins the
full upstream repository archive by commit and SHA256.

```sh
npm --prefix scripts/ms-conformance ci --ignore-scripts
node scripts/ms-conformance/run.cjs --upstream
node scripts/ms-conformance/run.cjs
bun scripts/ms-conformance/run.cjs --upstream
bun scripts/ms-conformance/run.cjs
```

All 49 original assertions pass unchanged on both runtimes, for upstream and VPM.
Ten focused tests preserve the earlier VPM corrections: symmetric negative
half-unit rounding, consistent plurals and stable non-coercing TypeErrors.
They cover all aliases, 3,000 generated ordinary inputs and 78,428 generated
numeric-grammar cases. No tests are skipped or adapted.

[Isolated benchmarks](../../packages/vms/bench/README.md) record process orders,
controls, raw samples and hashes. The shared HTTP archive and integration gates
also exercise duration strings in real static-file and JWT callers.
[verification.json](verification.json) records the tests, source hashes and benchmarks.
Release and application adoption remain separate work.
