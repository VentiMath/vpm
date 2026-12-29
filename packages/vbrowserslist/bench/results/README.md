# vbrowserslist measurements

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

Recorded 2026-12-29T07:13:27.320Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Production usage and exclusions | 92099 | 9931 | -89.3% | -89.5% | -88.5% | 14.7% | lower time in every pair, beyond control spread |
| Development recent versions | 34017 | 2936 | -91.3% | -91% | -91.3% | 12.1% | lower time in every pair, beyond control spread |
| Global coverage to 90% | 169110 | 6343 | -96.2% | -95.7% | -96.2% | 45.2% | lower time in every pair, beyond control spread |
| Baseline 2024 mobile targets | 331859 | 238240 | -26.1% | -27.9% | -26.1% | 4.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T07:13:58.599Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Production usage and exclusions | 69036 | 6028 | -91.2% | -92.3% | -91% | 4.2% | lower time in every pair, beyond control spread |
| Development recent versions | 23801 | 1614 | -93.2% | -93.9% | -93% | 2.1% | lower time in every pair, beyond control spread |
| Global coverage to 90% | 109461 | 4074 | -96.3% | -96.5% | -96.2% | 6% | lower time in every pair, beyond control spread |
| Baseline 2024 mobile targets | 238601 | 151708 | -37.1% | -37.1% | -37.4% | 2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbrowserslist/bench/results/node-isolated.json node packages/vbrowserslist/bench/compare.cjs
OUTPUT=packages/vbrowserslist/bench/results/bun-isolated.json bun packages/vbrowserslist/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbrowserslist results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
