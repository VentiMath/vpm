# vclone-deep measurements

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

Recorded 2026-12-29T00:37:41.970Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Worker options | 1677 | 847 | -49.4% | -49.4% | -49.6% | 2% | lower time in every pair, beyond control spread |
| Nested plugin options | 3207 | 2516 | -22% | -22% | -21.3% | 5.2% | lower time in every pair, beyond control spread |
| Ignore patterns | 611 | 367 | -39.7% | -39.7% | -39.8% | 7.9% | lower time in every pair, beyond control spread |
| Plugin callbacks | 273 | 41 | -84.9% | -84.6% | -85.2% | 11.7% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T00:37:59.170Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Worker options | 711 | 462 | -34.9% | -34.6% | -38.9% | 7.3% | lower time in every pair, beyond control spread |
| Nested plugin options | 1556 | 1253 | -20.3% | -20.6% | -18.3% | 1.6% | lower time in every pair, beyond control spread |
| Ignore patterns | 812 | 186 | -76.7% | -75.7% | -76.7% | 11.9% | lower time in every pair, beyond control spread |
| Plugin callbacks | 102 | 37 | -63.5% | -63.4% | -64.4% | 2.1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vclone-deep/bench/results/node-isolated.json node packages/vclone-deep/bench/compare.cjs
OUTPUT=packages/vclone-deep/bench/results/bun-isolated.json bun packages/vclone-deep/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vclone-deep results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
