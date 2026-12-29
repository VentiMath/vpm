# vimmutable measurements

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

Recorded 2026-12-29T11:06:39.898Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Sass startup hash calls | 449 | 397 | -14.1% | 5.6% | -20.5% | 26.7% | unestablished at this precision |
| Compound unit cancellation | 208 | 156 | -25.8% | -25.8% | -25.8% | 13.6% | lower time in every pair, beyond control spread |
| Sass list conversion | 335 | 141 | -57.6% | -54.3% | -64.6% | 5.7% | lower time in every pair, beyond control spread |
| Ordered Sass key lookup | 2006 | 967 | -49.9% | -49.9% | -45.1% | 5.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T11:07:00.250Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Sass startup hash calls | 241 | 263 | 8.1% | 8.1% | 6.9% | 20.9% | unestablished at this precision |
| Compound unit cancellation | 193 | 120 | -35.9% | -35.9% | -41.4% | 15.6% | lower time in every pair, beyond control spread |
| Sass list conversion | 312 | 92 | -70% | -75.8% | -70% | 29.5% | lower time in every pair, beyond control spread |
| Ordered Sass key lookup | 1766 | 336 | -80.7% | -79.6% | -82% | 57.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vimmutable/bench/results/node-isolated.json node packages/vimmutable/bench/compare.cjs
OUTPUT=packages/vimmutable/bench/results/bun-isolated.json bun packages/vimmutable/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vimmutable results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
