# vjsdom measurements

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

Recorded 2026-12-29T14:32:11.036Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create and close a test window | 2585637 | 290805 | -87.9% | -89.5% | -87.3% | 15.5% | lower time in every pair, beyond control spread |
| Replace and query 12 questions | 645980 | 78822 | -87.6% | -85.9% | -87.6% | 1.7% | lower time in every pair, beyond control spread |
| Delegated click and DOM update | 11013 | 2847 | -74.3% | -74.4% | -74.3% | 7.8% | lower time in every pair, beyond control spread |
| Compute visibility | 60180 | 1691 | -97.2% | -97.2% | -97.2% | 2.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-29T14:32:44.651Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create and close a test window | 1925096 | 143018 | -92.2% | -94.1% | -90.7% | 14.8% | lower time in every pair, beyond control spread |
| Replace and query 12 questions | 371256 | 63969 | -82.6% | -83.7% | -81.7% | 3.2% | lower time in every pair, beyond control spread |
| Delegated click and DOM update | 4869 | 1175 | -75.9% | -74.2% | -77.1% | 1.5% | lower time in every pair, beyond control spread |
| Compute visibility | 30254 | 1314 | -95.6% | -95.8% | -95.5% | 1.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vjsdom/bench/results/node-isolated.json node packages/vjsdom/bench/compare.cjs
OUTPUT=packages/vjsdom/bench/results/bun-isolated.json bun packages/vjsdom/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vjsdom results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
