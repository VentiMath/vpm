# vbabel-helper-member-expression-to-functions measurements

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

Recorded 2026-12-28T19:39:27.563Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Private read and call | 1032753 | 904777 | -10.4% | 10.7% | -24.3% | 96.9% | unestablished at this precision |
| Computed receiver updates | 1133600 | 1466956 | 33% | 35.7% | 17.1% | 30.6% | unestablished at this precision |
| Optional private access | 784251 | 751431 | 9.3% | 14.3% | -21.6% | 51.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T19:39:45.574Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Private read and call | 695197 | 785288 | 9% | 147.4% | -31.6% | 38.7% | unestablished at this precision |
| Computed receiver updates | 1016288 | 1258283 | 6.8% | 6.8% | 25.8% | 47.3% | unestablished at this precision |
| Optional private access | 767513 | 1005200 | 33% | 66.3% | 17.6% | 13.9% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helper-member-expression-to-functions/bench/results/node-isolated.json node packages/vbabel-helper-member-expression-to-functions/bench/compare.cjs
OUTPUT=packages/vbabel-helper-member-expression-to-functions/bench/results/bun-isolated.json bun packages/vbabel-helper-member-expression-to-functions/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helper-member-expression-to-functions results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
