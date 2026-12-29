# vtesting-library-jest-dom measurements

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

Recorded 2026-12-29T13:59:40.037Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Three contest links | 1514 | 724 | -52.2% | -51.4% | -53.3% | 1.2% | lower time in every pair, beyond control spread |
| Absent title | 545 | 266 | -51% | -50.6% | -51.9% | 2.4% | lower time in every pair, beyond control spread |
| Wrong link report | 1528 | 774 | -48.6% | -49.5% | -44.8% | 4.3% | lower time in every pair, beyond control spread |
| Missing title report | 1364 | 725 | -46.6% | -47.4% | -46.6% | 3.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-29T13:59:59.265Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Three contest links | 620 | 266 | -56.8% | -56.8% | -53.5% | 8.8% | lower time in every pair, beyond control spread |
| Absent title | 232 | 105 | -54.5% | -54.2% | -55.2% | 3.2% | lower time in every pair, beyond control spread |
| Wrong link report | 1050 | 526 | -49.9% | -47.5% | -52.1% | 3.1% | lower time in every pair, beyond control spread |
| Missing title report | 948 | 496 | -47.7% | -47.7% | -47.6% | 2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtesting-library-jest-dom/bench/results/node-isolated.json node packages/vtesting-library-jest-dom/bench/compare.cjs
OUTPUT=packages/vtesting-library-jest-dom/bench/results/bun-isolated.json bun packages/vtesting-library-jest-dom/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtesting-library-jest-dom results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
