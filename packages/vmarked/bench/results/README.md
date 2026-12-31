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

Recorded 2026-12-31T23:06:51.185Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Guide with forward reference | 26105 | 10796 | -58.3% | -58.2% | -58.8% | 2.2% | lower time in every pair, beyond control spread |
| Twelve-row GFM table | 46608 | 22243 | -52.1% | -53% | -51% | 11.6% | lower time in every pair, beyond control spread |
| TypeScript fence with Prism | 20454 | 15317 | -25.1% | -25.1% | -25.2% | 2.5% | lower time in every pair, beyond control spread |
| Complete guide, table and highlighted example | 87057 | 53497 | -39.2% | -38.4% | -39.6% | 3.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T23:07:07.300Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Guide with forward reference | 12644 | 5815 | -54.4% | -52.7% | -56.1% | 2.6% | lower time in every pair, beyond control spread |
| Twelve-row GFM table | 32189 | 19648 | -38.2% | -39.5% | -36.9% | 2.9% | lower time in every pair, beyond control spread |
| TypeScript fence with Prism | 15653 | 15387 | -2% | -2.6% | -0.4% | 3.6% | unestablished at this precision |
| Complete guide, table and highlighted example | 67538 | 46418 | -31.5% | -32.2% | -30.4% | 5.6% | lower time in every pair, beyond control spread |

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
