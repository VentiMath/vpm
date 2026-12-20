# vfirebase-auth measurements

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

Recorded 2026-12-20T19:56:01.805Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| get cached ID token | 246 | 162 | -34.6% | -34.6% | -33.8% | 3.5% | lower time in every pair, beyond control spread |
| read account preview claim | 6459 | 2909 | -55.1% | -54.8% | -55.3% | 1.1% | lower time in every pair, beyond control spread |
| force ID token refresh on loopback | 146366 | 136570 | -4.7% | -9% | -2.8% | 17.3% | unestablished at this precision |
| email sign-in and lookup on loopback | 295551 | 273880 | -7.1% | -7.1% | -7% | 19% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-20T19:56:19.550Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| get cached ID token | 206 | 89 | -57% | -56.4% | -57% | 2.5% | lower time in every pair, beyond control spread |
| read account preview claim | 4530 | 969 | -78.7% | -78.4% | -78.7% | 0.6% | lower time in every pair, beyond control spread |
| force ID token refresh on loopback | 69863 | 70941 | 2% | -0.6% | 3.3% | 2.4% | unestablished at this precision |
| email sign-in and lookup on loopback | 146005 | 135775 | -7.1% | -8.1% | -5.8% | 1.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfirebase-auth/bench/results/node-isolated.json node packages/vfirebase-auth/bench/compare.cjs
OUTPUT=packages/vfirebase-auth/bench/results/bun-isolated.json bun packages/vfirebase-auth/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfirebase-auth results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
