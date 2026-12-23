# vasamuzakjp-dom-selector measurements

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

Recorded 2026-12-23T09:22:49.382Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Style hit | 2015 | 271 | -86.5% | -86.8% | -86.5% | 2% | lower time in every pair, beyond control spread |
| Style miss | 2728 | 142 | -94.9% | -94.8% | -94.9% | 2.6% | lower time in every pair, beyond control spread |
| Direction rule across page | 1567190 | 21202 | -98.6% | -98.6% | -98.6% | 3.1% | lower time in every pair, beyond control spread |
| Closest ancestor | 964 | 348 | -63.8% | -63.9% | -63.4% | 4.7% | lower time in every pair, beyond control spread |
| First calendar day | 22009 | 7170 | -67.2% | -67.9% | -67% | 5% | lower time in every pair, beyond control spread |
| Enabled days | 94991 | 17758 | -81.4% | -81.6% | -80.9% | 4% | lower time in every pair, beyond control spread |
| Accessible controls | 88087 | 29537 | -66.2% | -65.9% | -66.2% | 1.4% | lower time in every pair, beyond control spread |
| Clear and recheck | 873 | 214 | -75.4% | -75.3% | -75.4% | 1.3% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T09:24:09.452Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Style hit | 914 | 127 | -86.1% | -86.4% | -85.9% | 3.9% | lower time in every pair, beyond control spread |
| Style miss | 1184 | 65 | -94.5% | -94.7% | -94.3% | 2.5% | lower time in every pair, beyond control spread |
| Direction rule across page | 782864 | 7384 | -99% | -99.1% | -99% | 3.1% | lower time in every pair, beyond control spread |
| Closest ancestor | 468 | 136 | -71% | -70.4% | -72.9% | 6.7% | lower time in every pair, beyond control spread |
| First calendar day | 8278 | 3354 | -59% | -60.2% | -59% | 8.5% | lower time in every pair, beyond control spread |
| Enabled days | 44946 | 8589 | -81.1% | -81.3% | -80.7% | 1.9% | lower time in every pair, beyond control spread |
| Accessible controls | 39513 | 13109 | -66.9% | -65.5% | -67.5% | 4.4% | lower time in every pair, beyond control spread |
| Clear and recheck | 435 | 104 | -76.2% | -76% | -76.3% | 3.1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vasamuzakjp-dom-selector/bench/results/node-isolated.json node packages/vasamuzakjp-dom-selector/bench/compare.cjs
OUTPUT=packages/vasamuzakjp-dom-selector/bench/results/bun-isolated.json bun packages/vasamuzakjp-dom-selector/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vasamuzakjp-dom-selector results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
