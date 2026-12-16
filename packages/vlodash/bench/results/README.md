# vlodash measurements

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

Recorded 2026-12-16T12:37:00.707Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Find navigation item | 147 | 125 | -19.1% | -34.5% | -14.9% | 9.2% | lower time in every pair, beyond control spread |
| Merge layout settings | 3338 | 1411 | -57.7% | -58.1% | -57.7% | 1.8% | lower time in every pair, beyond control spread |
| Compare unchanged form | 6577 | 3984 | -39.4% | -43% | -38.7% | 1.1% | lower time in every pair, beyond control spread |
| Sort notifications | 6123 | 5704 | -6.2% | -7.2% | -5.8% | 0.7% | lower time in every pair, beyond control spread |
| Clone chart data | 28709 | 13453 | -53.1% | -52.7% | -53.9% | 6.8% | lower time in every pair, beyond control spread |
| Normalize search text | 234 | 192 | -17.9% | -18.4% | -16.7% | 5.8% | lower time in every pair, beyond control spread |
| Toggle a label | 203 | 55 | -73% | -73% | -73.5% | 8.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-16T12:37:29.475Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Find navigation item | 133 | 62 | -53.3% | -53.2% | -53.3% | 1.8% | lower time in every pair, beyond control spread |
| Merge layout settings | 1959 | 879 | -55.2% | -55.2% | -55.1% | 1.8% | lower time in every pair, beyond control spread |
| Compare unchanged form | 3943 | 1841 | -53% | -53% | -52.8% | 3.5% | lower time in every pair, beyond control spread |
| Sort notifications | 5134 | 4420 | -14% | -14% | -13.9% | 3.5% | lower time in every pair, beyond control spread |
| Clone chart data | 24281 | 8871 | -63.3% | -64.1% | -63.3% | 1% | lower time in every pair, beyond control spread |
| Normalize search text | 166 | 119 | -28.7% | -28.7% | -30.4% | 3.4% | lower time in every pair, beyond control spread |
| Toggle a label | 166 | 29 | -82.2% | -82.9% | -81.9% | 3.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vlodash/bench/results/node-isolated.json node packages/vlodash/bench/compare.cjs
OUTPUT=packages/vlodash/bench/results/bun-isolated.json bun packages/vlodash/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vlodash results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
