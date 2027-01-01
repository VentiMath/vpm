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

Recorded 2027-01-01T08:17:50.168Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fresh glibc detector | 778 | 449 | -41.9% | -40.6% | -41.9% | 0.3% | lower time in every pair, beyond control spread |
| Fresh musl detector | 793 | 453 | -42.9% | -41.5% | -44.5% | 9.6% | lower time in every pair, beyond control spread |
| Reuse Linux family | 11 | 7 | -34% | -28.4% | -40.1% | 8.9% | lower time in every pair, beyond control spread |
| Current host lookup | 17 | 5 | -69.1% | -66.2% | -71.5% | 1.1% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T08:18:03.627Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fresh glibc detector | 554 | 587 | 6.1% | 4.5% | 6.1% | 57.8% | unestablished at this precision |
| Fresh musl detector | 562 | 602 | 7.4% | 6.5% | 7.4% | 21.7% | unestablished at this precision |
| Reuse Linux family | 6 | 3 | -45.9% | -45.7% | -46.3% | 2.6% | lower time in every pair, beyond control spread |
| Current host lookup | 0 | 1 | 146.1% | 146.5% | 145.6% | 12.7% | higher time in every pair, beyond control spread |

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
