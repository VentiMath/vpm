# vdetect-libc measurements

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

Recorded 2026-12-29T12:21:26.289Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fresh glibc detector | 886 | 471 | -46.9% | -46.5% | -47.4% | 5.8% | lower time in every pair, beyond control spread |
| Fresh musl detector | 878 | 466 | -46.9% | -46.9% | -49.7% | 23.5% | lower time in every pair, beyond control spread |
| Reuse Linux family | 11 | 8 | -31.9% | -26.8% | -38.7% | 6.7% | lower time in every pair, beyond control spread |
| Current host lookup | 18 | 5 | -70.1% | -67.4% | -71.7% | 0% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T12:21:39.052Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fresh glibc detector | 614 | 671 | 9% | 7% | 10.6% | 3.2% | higher time in every pair, beyond control spread |
| Fresh musl detector | 651 | 707 | 8.7% | 8.2% | 10.3% | 6.1% | higher time in every pair, beyond control spread |
| Reuse Linux family | 6 | 3 | -45.6% | -51.6% | -44.8% | 20.4% | lower time in every pair, beyond control spread |
| Current host lookup | 0 | 1 | 150% | 153.4% | 150% | 1.1% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vdetect-libc/bench/results/node-isolated.json node packages/vdetect-libc/bench/compare.cjs
OUTPUT=packages/vdetect-libc/bench/results/bun-isolated.json bun packages/vdetect-libc/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vdetect-libc results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
