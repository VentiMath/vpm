# vasamuzakjp-css-color measurements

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

Recorded 2026-12-23T01:03:58.819Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calendar background | 951 | 144 | -84.9% | -85.4% | -84.5% | 3.6% | lower time in every pair, beyond control spread |
| Inline text | 948 | 152 | -84.2% | -84.1% | -84.2% | 3% | lower time in every pair, beyond control spread |
| RGB with opacity | 972 | 173 | -82.1% | -82.5% | -81.9% | 2.8% | lower time in every pair, beyond control spread |
| Gradient | 552 | 204 | -62.8% | -63.1% | -62.7% | 7.2% | lower time in every pair, beyond control spread |
| Border shorthand | 610 | 157 | -74.4% | -74.7% | -74.2% | 7.4% | lower time in every pair, beyond control spread |
| Layout calculation | 459 | 168 | -63.8% | -64.8% | -62.7% | 1.1% | lower time in every pair, beyond control spread |
| Rotating hex palette | 3997 | 982 | -75.2% | -77.3% | -73.8% | 7% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T01:05:01.617Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calendar background | 436 | 13 | -97% | -97.1% | -96.9% | 4.5% | lower time in every pair, beyond control spread |
| Inline text | 439 | 13 | -97% | -97% | -97% | 7.9% | lower time in every pair, beyond control spread |
| RGB with opacity | 452 | 13 | -97% | -97% | -97% | 18.4% | lower time in every pair, beyond control spread |
| Gradient | 246 | 50 | -79.4% | -79.4% | -79.4% | 7.9% | lower time in every pair, beyond control spread |
| Border shorthand | 327 | 59 | -81.8% | -81.5% | -82.5% | 6.2% | lower time in every pair, beyond control spread |
| Layout calculation | 201 | 52 | -74.4% | -74.4% | -74.9% | 4.8% | lower time in every pair, beyond control spread |
| Rotating hex palette | 2285 | 766 | -66.5% | -66.1% | -67.6% | 1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vasamuzakjp-css-color/bench/results/node-isolated.json node packages/vasamuzakjp-css-color/bench/compare.cjs
OUTPUT=packages/vasamuzakjp-css-color/bench/results/bun-isolated.json bun packages/vasamuzakjp-css-color/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vasamuzakjp-css-color results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
