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

Recorded 2026-12-22T02:46:20.389Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Three contest links | 1816 | 791 | -54.8% | -59.6% | -54.8% | 13.3% | lower time in every pair, beyond control spread |
| Absent title | 575 | 324 | -49.7% | 27.4% | -53.4% | 9.3% | unestablished at this precision |
| Wrong link report | 2115 | 1094 | -50.2% | -37.7% | -54.2% | 25.1% | unestablished at this precision |
| Missing title report | 1403 | 910 | -34.1% | -5.5% | -38.4% | 14.4% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T02:46:44.510Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Three contest links | 816 | 364 | -55.9% | -49.4% | -64.3% | 102.1% | unestablished at this precision |
| Absent title | 321 | 122 | -57.6% | -67.4% | -57.6% | 20.6% | lower time in every pair, beyond control spread |
| Wrong link report | 1553 | 569 | -61.3% | -65.1% | -59.9% | 8.4% | lower time in every pair, beyond control spread |
| Missing title report | 1320 | 559 | -53.1% | -75.8% | -48.2% | 12.4% | lower time in every pair, beyond control spread |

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
