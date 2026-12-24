# vprop-types measurements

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

Recorded 2026-12-24T06:48:50.607Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Chart declarations | 775 | 96 | -87.2% | -88.3% | -87.2% | 1.1% | lower time in every pair, beyond control spread |
| Chart props | 633 | 199 | -68.7% | -69.9% | -67.8% | 2.5% | lower time in every pair, beyond control spread |
| Picker fields | 463 | 182 | -60.7% | -60.9% | -59.9% | 5.2% | lower time in every pair, beyond control spread |
| Nested values | 2546 | 1410 | -44.7% | -44.3% | -44.7% | 5.8% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T06:49:09.790Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Chart declarations | 147 | 113 | -23.4% | -25.1% | -22.1% | 1.4% | lower time in every pair, beyond control spread |
| Chart props | 410 | 59 | -85.7% | -85.5% | -86.1% | 1.9% | lower time in every pair, beyond control spread |
| Picker fields | 322 | 80 | -74.9% | -74.9% | -76% | 2.6% | lower time in every pair, beyond control spread |
| Nested values | 1228 | 488 | -60.2% | -60.3% | -60.2% | 3.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprop-types/bench/results/node-isolated.json node packages/vprop-types/bench/compare.cjs
OUTPUT=packages/vprop-types/bench/results/bun-isolated.json bun packages/vprop-types/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprop-types results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
