# vbaseline-browser-mapping measurements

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

Recorded 2026-12-29T06:49:33.034Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Select 2024 core browser minimums | 45465 | 197 | -99.6% | -99.6% | -99.5% | 2.4% | lower time in every pair, beyond control spread |
| Select dated minimums with downstream browsers | 44516 | 994 | -97.8% | -97.9% | -97.6% | 2.2% | lower time in every pair, beyond control spread |
| Resolve the production browser query | 87960 | 87887 | 0% | -5.4% | 5.3% | 2.6% | unestablished at this precision |
| Resolve the development browser query | 32469 | 31789 | -2.5% | -7% | 2.4% | 1.8% | unestablished at this precision |
| Resolve Baseline 2024 through Browserslist | 238889 | 184508 | -22.7% | -25.9% | -19.8% | 0.3% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T06:51:12.788Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Select 2024 core browser minimums | 35165 | 209 | -99.4% | -99.4% | -99.4% | 1.3% | lower time in every pair, beyond control spread |
| Select dated minimums with downstream browsers | 34841 | 545 | -98.4% | -98.5% | -98.4% | 1.9% | lower time in every pair, beyond control spread |
| Resolve the production browser query | 65457 | 63619 | -3.6% | 0% | -5.2% | 2.3% | unestablished at this precision |
| Resolve the development browser query | 23330 | 23693 | 1.7% | 2.6% | -0.9% | 6.1% | unestablished at this precision |
| Resolve Baseline 2024 through Browserslist | 166339 | 124663 | -23.9% | -23% | -26.6% | 0.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbaseline-browser-mapping/bench/results/node-isolated.json node packages/vbaseline-browser-mapping/bench/compare.cjs
OUTPUT=packages/vbaseline-browser-mapping/bench/results/bun-isolated.json bun packages/vbaseline-browser-mapping/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbaseline-browser-mapping results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
