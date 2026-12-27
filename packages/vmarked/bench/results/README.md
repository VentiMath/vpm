# vmarked measurements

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

Recorded 2026-12-27T08:35:53.842Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Guide with forward reference | 26232 | 10834 | -59.4% | -60.8% | -57.7% | 27.8% | lower time in every pair, beyond control spread |
| Twelve-row GFM table | 46176 | 22236 | -51.8% | -53.3% | -51.4% | 10.3% | lower time in every pair, beyond control spread |
| TypeScript fence with Prism | 20814 | 15576 | -25.2% | -24% | -26.4% | 3.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T08:36:05.993Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Guide with forward reference | 13098 | 5972 | -54.2% | -54.2% | -54.5% | 1.4% | lower time in every pair, beyond control spread |
| Twelve-row GFM table | 33513 | 21350 | -36.3% | -40.1% | -31.9% | 10.9% | lower time in every pair, beyond control spread |
| TypeScript fence with Prism | 16388 | 15902 | -3% | -5.6% | -0.7% | 2.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmarked/bench/results/node-isolated.json node packages/vmarked/bench/compare.cjs
OUTPUT=packages/vmarked/bench/results/bun-isolated.json bun packages/vmarked/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmarked results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
