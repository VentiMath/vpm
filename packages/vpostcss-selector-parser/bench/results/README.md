# vpostcss-selector-parser measurements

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

Recorded 2026-12-21T04:09:18.711Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Typography 350 selector pass | 751312 | 102943 | -85.2% | -86% | -85% | 79.2% | lower time in every pair, beyond control spread |
| Shared list marker | 5079 | 939 | -81.4% | -81.3% | -81.7% | 121.4% | unestablished at this precision |
| Nested list and attribute | 14906 | 773 | -94.8% | -94.9% | -94.8% | 62.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-21T04:09:35.509Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Typography 350 selector pass | 1167348 | 169548 | -84.7% | -87.2% | -80.2% | 12.9% | lower time in every pair, beyond control spread |
| Shared list marker | 8821 | 1807 | -79.5% | -84% | -76.4% | 6.5% | lower time in every pair, beyond control spread |
| Nested list and attribute | 12860 | 1320 | -89.5% | -90.5% | -88.4% | 6.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpostcss-selector-parser/bench/results/node-isolated.json node packages/vpostcss-selector-parser/bench/compare.cjs
OUTPUT=packages/vpostcss-selector-parser/bench/results/bun-isolated.json bun packages/vpostcss-selector-parser/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpostcss-selector-parser results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
