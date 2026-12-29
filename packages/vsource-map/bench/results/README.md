# vsource-map measurements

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

Recorded 2026-12-29T01:15:43.384Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Recast print and map | 235381 | 160286 | -33.1% | -33.6% | -29.9% | 4.6% | lower time in every pair, beyond control spread |
| Recast map composition | 843707 | 176400 | -79.1% | -78.1% | -80.3% | 1.7% | lower time in every pair, beyond control spread |
| First mapped stack position | 183706 | 23019 | -87.5% | -86.6% | -87.8% | 3% | lower time in every pair, beyond control spread |
| Warm mapped stack position | 334 | 41 | -87.8% | -87.7% | -87.8% | 4.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T01:16:03.563Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Recast print and map | 138266 | 125089 | -10.2% | -8.7% | -10.2% | 10.1% | unestablished at this precision |
| Recast map composition | 525697 | 146924 | -72.1% | -71.6% | -72.1% | 8.6% | lower time in every pair, beyond control spread |
| First mapped stack position | 133515 | 15245 | -88.5% | -84.6% | -88.5% | 0.6% | lower time in every pair, beyond control spread |
| Warm mapped stack position | 161 | 33 | -79.5% | -79.8% | -79.5% | 1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vsource-map/bench/results/node-isolated.json node packages/vsource-map/bench/compare.cjs
OUTPUT=packages/vsource-map/bench/results/bun-isolated.json bun packages/vsource-map/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vsource-map results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
