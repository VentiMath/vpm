# vyargs-parser measurements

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

Recorded 2026-12-27T05:25:57.259Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Discover command | 7343 | 781 | -89.3% | -89.4% | -89.2% | 0.1% | lower time in every pair, beyond control spread |
| Parse worker options | 14675 | 2847 | -80.3% | -83.9% | -77.5% | 5% | lower time in every pair, beyond control spread |
| Decline and preserve literal tail | 8667 | 1915 | -77.9% | -78% | -77.7% | 1.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T05:26:10.682Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Discover command | 3441 | 841 | -75.4% | -75.9% | -75% | 14.8% | lower time in every pair, beyond control spread |
| Parse worker options | 6679 | 2815 | -57.8% | -57.8% | -58.3% | 8.6% | lower time in every pair, beyond control spread |
| Decline and preserve literal tail | 4343 | 2319 | -47.5% | -48% | -47.2% | 0.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vyargs-parser/bench/results/node-isolated.json node packages/vyargs-parser/bench/compare.cjs
OUTPUT=packages/vyargs-parser/bench/results/bun-isolated.json bun packages/vyargs-parser/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vyargs-parser results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
