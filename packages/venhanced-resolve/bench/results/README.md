# venhanced-resolve measurements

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

Recorded 2026-12-24T08:32:33.254Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Local stylesheet | 18307 | 1430 | -92.2% | -92.5% | -92.1% | 7% | lower time in every pair, beyond control spread |
| Package export | 25462 | 7269 | -71.5% | -71.8% | -70.9% | 5.4% | lower time in every pair, beyond control spread |
| Plugin entry | 73711 | 7910 | -89.2% | -89.7% | -83.1% | 9.7% | lower time in every pair, beyond control spread |
| Eleven warm requests | 354654 | 48312 | -86.4% | -86.7% | -85.9% | 6.8% | lower time in every pair, beyond control spread |
| Two fresh resolvers and eleven requests | 2124696 | 696972 | -67.2% | -67.7% | -66.8% | 37.2% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T08:33:21.828Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Local stylesheet | 17758 | 596 | -96.7% | -96.7% | -93% | 4.8% | lower time in every pair, beyond control spread |
| Package export | 26024 | 2933 | -88.3% | -89.2% | -87.7% | 6.1% | lower time in every pair, beyond control spread |
| Plugin entry | 75996 | 2983 | -95.9% | -96.1% | -93.3% | 24.7% | lower time in every pair, beyond control spread |
| Eleven warm requests | 373043 | 21802 | -94.2% | -94.6% | -89.8% | 2.7% | lower time in every pair, beyond control spread |
| Two fresh resolvers and eleven requests | 1963006 | 396753 | -79% | -80.1% | -76.3% | 7.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/venhanced-resolve/bench/results/node-isolated.json node packages/venhanced-resolve/bench/compare.cjs
OUTPUT=packages/venhanced-resolve/bench/results/bun-isolated.json bun packages/venhanced-resolve/bench/compare.cjs
node scripts/render-bench-report.cjs packages/venhanced-resolve results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
