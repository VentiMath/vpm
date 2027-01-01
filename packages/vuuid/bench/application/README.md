# vuuid measurements

Each timed
implementation runs alone in a fresh process. Four comparison pairs use
balanced upstream-first / VPM-first order; two further pairs run identical
upstream code in separate processes as controls. Warmup lasts at least 150 ms
per case, followed by recalibration on warmed code, four warmup blocks and 12
recorded blocks. Both workers in a pair use the same iteration count, targeting
10 ms blocks with a one-million-operation cap. Results are retained and checked
outside timing. All samples are kept, including outliers.

The comparison units are per-process medians. The change column is the median
of four process-pair percentage changes; the two order columns expose order
sensitivity. The nanosecond columns are medians of the four process medians.
They need not produce exactly the percentage in the change column.

A direction is unestablished when it reverses across processes or any pair
overlaps the largest absolute control difference (with a minimum 2% floor).
This is a conservative descriptive check, not a confidence interval. Process
isolation reduces shared JIT feedback; environmental noise and GC remain.
Negative changes mean less time; these are local workload measurements, not
application throughput or latency guarantees.

## Node 24.22.1

Recorded 2027-01-01T06:12:00.690Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Generate v4 | 172 | 184 | -0.6% | 32.9% | -6.1% | 23.2% | unestablished at this precision |
| Create mock row | 176 | 217 | 19.3% | 51.9% | 15.4% | 19% | unestablished at this precision |
| Mixed batch of 16 rows | 1697 | 1580 | -9.3% | -9.3% | -6.5% | 22.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T06:12:14.832Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Generate v4 | 47 | 46 | -5% | -9.8% | -5% | 20.6% | unestablished at this precision |
| Create mock row | 78 | 65 | -14.6% | 27.5% | -14.6% | 3.1% | unestablished at this precision |
| Mixed batch of 16 rows | 672 | 778 | 5.3% | 23.4% | -11.6% | 7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/application.cjs:

```sh
OUTPUT=packages/vuuid/bench/application/node-isolated.json node packages/vuuid/bench/application.cjs
OUTPUT=packages/vuuid/bench/application/bun-isolated.json bun packages/vuuid/bench/application.cjs
node scripts/render-bench-report.cjs packages/vuuid application application.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
