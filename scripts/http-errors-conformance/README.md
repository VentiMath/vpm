# Independent HTTP error verification

[fixture.json](fixture.json) pins the full original http-errors 2.0.1 source by
commit and SHA256. Original runtime is only a test control. The VPM implementation
uses native Error construction, an independent registry and explicit argument,
status and property rules. Its only runtime dependency is `vstatuses/legacy`.

```sh
npm --prefix scripts/http-errors-conformance ci --ignore-scripts
node scripts/http-errors-conformance/run.cjs --upstream
node scripts/http-errors-conformance/run.cjs
bun scripts/http-errors-conformance/run.cjs --upstream
bun scripts/http-errors-conformance/run.cjs
```

The original suite has 53 cases. Node 24.22.1 runs 52 and uses upstream’s own
skip for removed `util.isError`; Bun 1.4.4 runs all 53. Four expectations in the
single status-300 scenario change to the existing VPM 500-normalization policy.
No other assertions change or tests are skipped by VPM. `--unadapted` exposes
those four differences; the upstream controls use no adaptations.

Thirteen focused tests preserve all aliases/constructors, message/name descriptors,
stack boundaries, custom 4xx/5xx codes, inherited/unsafe property rejection,
excluded getters, strict status integrity, subclass prototypes and export-mutation
isolation. They add 800 generated factory shapes and genuine cross-realm Error
identity without trusting spoofed tags. No upstream runtime is loaded by VPM.

[Benchmarks](../../packages/vhttp-errors/bench/README.md) use the full installed
upstream dependency stack with separate worker processes, paired orders and
same-implementation controls. Release/adoption remains separate.

[verification.json](verification.json) records acceptance, source hashes and measurements.

The complete HTTP/SDK gate passes on Node and Bun, including 246 HTTP checks and
six Functions Framework startup checks. Forty exact HTTP archives pass fresh and
frozen npm/Bun installs, 618 tests per installed runtime, TS7 consumers and the
browser logger gate. Current named imports and the legacy subpath both work from
the installed package. Express passes all 1,261 Node cases and 1,255 Bun cases
with its six pre-existing runtime skips.
