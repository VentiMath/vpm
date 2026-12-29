# vjscodeshift measurements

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

Recorded 2026-12-29T05:36:11.270Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| JSX toolbar migration | 267803 | 71702 | -71.7% | -75.4% | -71.7% | 48.6% | lower time in every pair, beyond control spread |
| TSX toolbar migration | 239376 | 69910 | -73.2% | -73.2% | -71.6% | 36.4% | lower time in every pair, beyond control spread |
| TSX migration over 12 toolbars | 1697227 | 434531 | -75% | -73.1% | -75% | 3.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T05:36:25.826Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| JSX toolbar migration | 149798 | 39323 | -73.7% | -76.6% | -70.4% | 3.1% | lower time in every pair, beyond control spread |
| TSX toolbar migration | 166997 | 41070 | -75.4% | -76.4% | -74.2% | 4.3% | lower time in every pair, beyond control spread |
| TSX migration over 12 toolbars | 1122059 | 314337 | -72.7% | -75.7% | -69.9% | 8.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vjscodeshift/bench/results/node-isolated.json node packages/vjscodeshift/bench/compare.cjs
OUTPUT=packages/vjscodeshift/bench/results/bun-isolated.json bun packages/vjscodeshift/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vjscodeshift results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
