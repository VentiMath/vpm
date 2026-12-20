# vfirebase-storage measurements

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

Recorded 2026-12-20T10:52:43.089Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| service lookup on the active client | 1183 | 18 | -98.5% | -98.5% | -98.5% | 1.4% | lower time in every pair, beyond control spread |
| boarding pass reference | 131 | 135 | 3.3% | 0.8% | 3.8% | 0.4% | unestablished at this precision |
| upload 64 KiB over loopback | 2083066 | 341507 | -83.3% | -82.4% | -84.4% | 3.1% | lower time in every pair, beyond control spread |
| upload 1024 KiB over loopback | 11548884 | 1115610 | -90.3% | -91.5% | -89.2% | 5.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-20T10:53:30.010Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| service lookup on the active client | 542 | 8 | -98.5% | -98.5% | -98.5% | 1.1% | lower time in every pair, beyond control spread |
| boarding pass reference | 81 | 69 | -14.6% | -17.7% | -14.6% | 0.2% | lower time in every pair, beyond control spread |
| upload 64 KiB over loopback | 2114662 | 182259 | -90.7% | -89.5% | -91.6% | 15.5% | lower time in every pair, beyond control spread |
| upload 1024 KiB over loopback | 13907046 | 996244 | -93% | -94% | -92% | 24.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfirebase-storage/bench/results/node-isolated.json node packages/vfirebase-storage/bench/compare.cjs
OUTPUT=packages/vfirebase-storage/bench/results/bun-isolated.json bun packages/vfirebase-storage/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfirebase-storage results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
