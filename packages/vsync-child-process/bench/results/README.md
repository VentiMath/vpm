# vsync-child-process measurements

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

Recorded 2026-12-24T19:02:01.127Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Binary child round trip, 128 bytes | 42802 | 44915 | -2.7% | -2.7% | 30.8% | 8.5% | unestablished at this precision |
| Binary child round trip, 4096 bytes | 43763 | 47592 | 15.3% | 15.3% | 16.8% | 13.9% | unestablished at this precision |
| Warm Sass 2.3 nested stylesheet | 191576 | 227453 | 8.3% | 8.3% | 61.7% | 16.8% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-24T19:02:17.692Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Binary child round trip, 128 bytes | 45963 | 37017 | -16.5% | -11.5% | -42.8% | 11.7% | unestablished at this precision |
| Binary child round trip, 4096 bytes | 53793 | 47993 | -10.7% | -10.3% | -10.7% | 16.6% | unestablished at this precision |
| Warm Sass 2.3 nested stylesheet | 179867 | 161622 | -17.2% | -1.7% | -50% | 18.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vsync-child-process/bench/results/node-isolated.json node packages/vsync-child-process/bench/compare.cjs
OUTPUT=packages/vsync-child-process/bench/results/bun-isolated.json bun packages/vsync-child-process/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vsync-child-process results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
