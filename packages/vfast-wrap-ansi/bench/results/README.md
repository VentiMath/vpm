# vfast-wrap-ansi measurements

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

Recorded 2026-12-24T19:22:02.377Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| One-line selection | 1741 | 104 | -94% | -94.2% | -93.9% | 2.8% | lower time in every pair, beyond control spread |
| Narrow setup note | 1327 | 510 | -61.3% | -61.4% | -61.3% | 0.9% | lower time in every pair, beyond control spread |
| Color spanning rows | 1559 | 1190 | -23.6% | -24.6% | -22.1% | 0.9% | lower time in every pair, beyond control spread |
| Component path | 3720 | 352 | -90.5% | -90.6% | -90.4% | 1.8% | lower time in every pair, beyond control spread |
| Linked menu item | 1630 | 741 | -54.6% | -54.3% | -54.9% | 1.7% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T19:22:34.222Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| One-line selection | 1398 | 89 | -93.6% | -93.8% | -93.3% | 11.7% | lower time in every pair, beyond control spread |
| Narrow setup note | 1675 | 343 | -79.9% | -80.2% | -79.4% | 13.9% | lower time in every pair, beyond control spread |
| Color spanning rows | 1814 | 775 | -57.3% | -56.6% | -57.9% | 3.8% | lower time in every pair, beyond control spread |
| Component path | 5192 | 232 | -95.5% | -96.1% | -94.9% | 11.9% | lower time in every pair, beyond control spread |
| Linked menu item | 2683 | 699 | -74.1% | -74.2% | -71.2% | 3.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfast-wrap-ansi/bench/results/node-isolated.json node packages/vfast-wrap-ansi/bench/compare.cjs
OUTPUT=packages/vfast-wrap-ansi/bench/results/bun-isolated.json bun packages/vfast-wrap-ansi/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfast-wrap-ansi results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
