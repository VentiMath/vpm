# vpirates measurements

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

Recorded 2026-12-29T01:43:50.740Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and revert eight extensions | 769 | 1682 | 118.9% | 118.9% | 74.3% | 2.6% | higher time in every pair, beyond control spread |
| Single register hook | 480 | 133 | -72.4% | -73% | -71.8% | 3.2% | lower time in every pair, beyond control spread |
| Stacked hooks | 1498 | 652 | -56% | -56.6% | -55.4% | 3.5% | lower time in every pair, beyond control spread |
| Ignore dependencies | 856 | 685 | -18.2% | -20.2% | -11.1% | 1.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T01:44:06.740Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and revert eight extensions | 7884 | 6873 | -13.6% | -13.6% | -13.1% | 0.6% | lower time in every pair, beyond control spread |
| Single register hook | 274 | 143 | -47.8% | -48.1% | -47.6% | 1.6% | lower time in every pair, beyond control spread |
| Stacked hooks | 820 | 351 | -57.1% | -57.5% | -56.6% | 3.2% | lower time in every pair, beyond control spread |
| Ignore dependencies | 370 | 297 | -19.8% | -19.8% | -19.8% | 2.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpirates/bench/results/node-isolated.json node packages/vpirates/bench/compare.cjs
OUTPUT=packages/vpirates/bench/results/bun-isolated.json bun packages/vpirates/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpirates results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
