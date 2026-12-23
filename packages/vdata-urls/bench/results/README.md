# vdata-urls measurements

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

Recorded 2026-12-23T09:49:57.106Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Short text | 6147 | 742 | -88.2% | -88% | -88.2% | 6.1% | lower time in every pair, beyond control spread |
| Escaped formula | 16355 | 1155 | -92.9% | -93.1% | -92.9% | 14.7% | lower time in every pair, beyond control spread |
| SVG from record | 2086 | 706 | -66.6% | -67.8% | -65.2% | 1% | lower time in every pair, beyond control spread |
| Image bytes (4 KiB) | 1747501 | 15201 | -99.1% | -99.1% | -99.1% | 4.6% | lower time in every pair, beyond control spread |
| Media type | 7313 | 944 | -87.1% | -87.1% | -87% | 6.6% | lower time in every pair, beyond control spread |
| Reject bad padding | 10429 | 704 | -93.2% | -93.2% | -93.2% | 1.2% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T09:50:46.196Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Short text | 1719 | 490 | -71.5% | -71.7% | -71.5% | 2.9% | lower time in every pair, beyond control spread |
| Escaped formula | 6005 | 792 | -86.7% | -87.8% | -86% | 1.7% | lower time in every pair, beyond control spread |
| SVG from record | 936 | 491 | -47.5% | -48.3% | -46.4% | 1% | lower time in every pair, beyond control spread |
| Image bytes (4 KiB) | 602006 | 8679 | -98.6% | -98.7% | -98.5% | 4.7% | lower time in every pair, beyond control spread |
| Media type | 2767 | 719 | -74% | -73.8% | -74.4% | 1.5% | lower time in every pair, beyond control spread |
| Reject bad padding | 2712 | 517 | -81% | -81.4% | -80.5% | 1.1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vdata-urls/bench/results/node-isolated.json node packages/vdata-urls/bench/compare.cjs
OUTPUT=packages/vdata-urls/bench/results/bun-isolated.json bun packages/vdata-urls/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vdata-urls results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
