# vy18n measurements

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

Recorded 2026-12-27T07:37:33.323Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fresh language fallback | 34893 | 30002 | -13.6% | -13.6% | -13.7% | 3.1% | lower time in every pair, beyond control spread |
| Cached worker help labels | 1001 | 88 | -91.3% | -91.5% | -91.2% | 6.5% | lower time in every pair, beyond control spread |
| Formatted command error | 342 | 207 | -38.7% | -37.8% | -40.6% | 2.3% | lower time in every pair, beyond control spread |
| Switch cached languages | 337 | 99 | -70.8% | -71.4% | -69.3% | 1.7% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T07:37:51.819Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fresh language fallback | 23789 | 21599 | -12% | -20.4% | -0.2% | 11.6% | unestablished at this precision |
| Cached worker help labels | 293 | 47 | -83.6% | -84% | -83.3% | 17% | lower time in every pair, beyond control spread |
| Formatted command error | 1410 | 1363 | -4.6% | -2.9% | -5.4% | 2.7% | unestablished at this precision |
| Switch cached languages | 147 | 28 | -80.9% | -80.6% | -81.3% | 1.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vy18n/bench/results/node-isolated.json node packages/vy18n/bench/compare.cjs
OUTPUT=packages/vy18n/bench/results/bun-isolated.json bun packages/vy18n/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vy18n results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
