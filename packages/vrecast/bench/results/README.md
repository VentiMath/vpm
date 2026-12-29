# vrecast measurements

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

Recorded 2026-12-29T05:30:00.766Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Round trip one TSX component | 132754 | 41774 | -68.5% | -68.5% | -67.1% | 3.9% | lower time in every pair, beyond control spread |
| Rename one JSX prop | 234135 | 62066 | -73.5% | -74.4% | -72.9% | 5.6% | lower time in every pair, beyond control spread |
| Rename props in 12 components | 1968524 | 511181 | -74% | -72.8% | -74.4% | 4.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T05:30:17.599Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Round trip one TSX component | 103252 | 31892 | -68.6% | -67.8% | -75.5% | 9.7% | lower time in every pair, beyond control spread |
| Rename one JSX prop | 197737 | 52665 | -74.3% | -73% | -75.5% | 91.2% | unestablished at this precision |
| Rename props in 12 components | 1463241 | 367448 | -77.3% | -77.7% | -74.7% | 10.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vrecast/bench/results/node-isolated.json node packages/vrecast/bench/compare.cjs
OUTPUT=packages/vrecast/bench/results/bun-isolated.json bun packages/vrecast/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vrecast results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
