# vbabel-core measurements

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

Recorded 2026-12-29T08:30:35.829Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Migration visitor | 320546 | 289309 | -9.7% | -16.7% | -9.7% | 17.4% | unestablished at this precision |
| Typed writes with maps | 429342 | 467475 | 10% | 14.4% | 10% | 27.3% | unestablished at this precision |
| Fast Refresh with maps | 218797 | 217830 | -0.2% | -16.2% | 5.1% | 7.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T08:30:51.030Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Migration visitor | 296441 | 228683 | -24.6% | -24.6% | -27.5% | 4.2% | lower time in every pair, beyond control spread |
| Typed writes with maps | 415187 | 448260 | 2.9% | 9.1% | -1.6% | 3.2% | unestablished at this precision |
| Fast Refresh with maps | 219510 | 194888 | -10.9% | -13.2% | -10.5% | 5.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-core/bench/results/node-isolated.json node packages/vbabel-core/bench/compare.cjs
OUTPUT=packages/vbabel-core/bench/results/bun-isolated.json bun packages/vbabel-core/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-core results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
