# vcssstyle measurements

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

Recorded 2027-01-01T04:18:21.722Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Scroll axis declarations | 969 | 541 | -44.9% | -45.4% | -43.2% | 2.7% | lower time in every pair, beyond control spread |
| Calendar chip | 2456 | 613 | -75% | -70.8% | -75% | 2.7% | lower time in every pair, beyond control spread |
| Grid and transform | 1846 | 726 | -60.8% | -62% | -60.8% | 5.6% | lower time in every pair, beyond control spread |
| Paragraph declarations | 12517 | 3286 | -73.9% | -73.9% | -73.5% | 1.3% | lower time in every pair, beyond control spread |
| Theme variables | 3568 | 2841 | -18.1% | -26.4% | -18.1% | 3.5% | lower time in every pair, beyond control spread |
| Opacity toggle | 1339 | 381 | -71.9% | -74.9% | -69.8% | 8% | lower time in every pair, beyond control spread |
| Changing widths | 577 | 169 | -71% | -71% | -70% | 1.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T04:18:52.424Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Scroll axis declarations | 359 | 194 | -46.3% | -46.3% | -46.4% | 3.8% | lower time in every pair, beyond control spread |
| Calendar chip | 1121 | 266 | -76.6% | -76.6% | -76.1% | 9.8% | lower time in every pair, beyond control spread |
| Grid and transform | 858 | 277 | -67.5% | -67.4% | -67.9% | 2.3% | lower time in every pair, beyond control spread |
| Paragraph declarations | 6939 | 2526 | -63.4% | -63.3% | -63.8% | 3% | lower time in every pair, beyond control spread |
| Theme variables | 1895 | 1334 | -30.2% | -30.7% | -28% | 3.9% | lower time in every pair, beyond control spread |
| Opacity toggle | 542 | 194 | -64.3% | -66.7% | -63.7% | 1.8% | lower time in every pair, beyond control spread |
| Changing widths | 281 | 129 | -55% | -60.6% | -48.8% | 1.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcssstyle/bench/results/node-isolated.json node packages/vcssstyle/bench/compare.cjs
OUTPUT=packages/vcssstyle/bench/results/bun-isolated.json bun packages/vcssstyle/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcssstyle results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
