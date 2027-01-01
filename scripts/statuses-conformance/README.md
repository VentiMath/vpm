# Independent status utility verification

[fixture.json](fixture.json) pins statuses 3.0.0 and 2.0.2 source archives by
commit and SHA256. Runtime code is independently written; protocol phrase data
is attributed. Existing HTTP callers explicitly select `vstatuses/legacy`.

```sh
npm --prefix scripts/statuses-conformance ci --ignore-scripts
node scripts/statuses-conformance/run.cjs --upstream
node scripts/statuses-conformance/run.cjs
node scripts/statuses-conformance/run.cjs --legacy --upstream
node scripts/statuses-conformance/run.cjs --legacy
```

The same commands work with Bun. Current upstream source tests are loaded into
Mocha with Chai’s original assertion API; only the Vitest imports and `it.each`
registration are bridged, identically for control and VPM. All 35 cases pass.
Two expectations deliberately change: codes and message data are immutable.
`--unadapted` exposes those original expectations. The 23 legacy tests pass
unchanged; no tests are skipped in either suite.

Nine focused tests cover every phrase/flag, 2,000 generated valid legacy inputs,
all 0–999 unknown codes, mutation/prototype/coercion safety, exact current data,
and predicates across -1 through 1000. The current and legacy entries deliberately
differ in code 104, phrases 413/422 and the redirect classification of 305.
The runtime has zero dependencies; HTTP callers retain their original behavior.

[Benchmarks](../../packages/vstatuses/bench/README.md) use isolated processes,
paired orders, controls and source hashes. Release/adoption is separate.

[verification.json](verification.json) records acceptance, source hashes and measurements.

The complete HTTP/SDK gate passes on Node and Bun, including 246 HTTP checks and
six Functions Framework startup checks. Forty exact HTTP archives pass fresh and
frozen npm/Bun installs, 618 tests per installed runtime, TS7 consumers and the
browser logger gate. Current named imports and the legacy subpath both work from
the installed package. Express passes all 1,261 Node cases and 1,255 Bun cases
with its six pre-existing runtime skips.

The mock worker release check resolves `vstatuses` from the installed
`vmsw` entry. It runs both upstream suites on Node and Bun, then verifies
the status text on successful, created, unauthorized, missing and failed
JSON responses. It also checks empty bodies, custom reason phrases and a
code without a registered phrase.
