# vpicomatch measurements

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

Recorded 2026-12-24T02:08:45.699Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Rollup SVG filter | 4236 | 1905 | -51.5% | -51.5% | -52.8% | 58.9% | unestablished at this precision |
| Source extensions | 1089 | 1267 | 6.4% | 0.9% | 16% | 25.6% | unestablished at this precision |
| Vite file exclusions | 3153 | 4316 | 56.9% | 68% | 37.7% | 38.9% | unestablished at this precision |
| Directory scan parts | 314 | 265 | -8.5% | -5.4% | -16.1% | 7.6% | unestablished at this precision |
| Nested glob | 934 | 839 | 0.2% | 17.1% | -20.9% | 24.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-24T02:09:09.155Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Rollup SVG filter | 2373 | 1814 | -28.2% | -38.5% | 5.1% | 33.4% | unestablished at this precision |
| Source extensions | 2080 | 1756 | -23.9% | -37.1% | -15.3% | 53.5% | unestablished at this precision |
| Vite file exclusions | 8919 | 7708 | -19.1% | -10% | -19.1% | 48.3% | unestablished at this precision |
| Directory scan parts | 591 | 352 | -51% | -16.3% | -51% | 29.2% | unestablished at this precision |
| Nested glob | 1134 | 1133 | 2.2% | 8.1% | -6.9% | 33.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpicomatch/bench/results/node-isolated.json node packages/vpicomatch/bench/compare.cjs
OUTPUT=packages/vpicomatch/bench/results/bun-isolated.json bun packages/vpicomatch/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpicomatch results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
