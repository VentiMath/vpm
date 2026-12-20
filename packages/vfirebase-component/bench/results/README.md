# vfirebase-component measurements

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

Recorded 2026-12-20T03:51:18.460Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| register and initialize app service | 131 | 117 | -10.3% | -10.7% | -8.2% | 2.8% | lower time in every pair, beyond control spread |
| resolve cached service | 24 | 15 | -36.5% | -34.5% | -39.3% | 5.7% | lower time in every pair, beyond control spread |
| resolve named database | 15 | 10 | -35.7% | -30.4% | -38.6% | 7.6% | lower time in every pair, beyond control spread |
| clear and recreate | 98 | 66 | -32.4% | -32.2% | -32.7% | 1.2% | lower time in every pair, beyond control spread |
| pending request before registration | 204 | 237 | 16.2% | 16.1% | 17.3% | 2.9% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-20T03:51:38.376Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| register and initialize app service | 89 | 86 | -2.4% | -4% | -1.1% | 5% | unestablished at this precision |
| resolve cached service | 12 | 18 | 50.3% | 49.9% | 52.2% | 3.5% | higher time in every pair, beyond control spread |
| resolve named database | 10 | 8 | -17.3% | -16.3% | -17.3% | 1.6% | lower time in every pair, beyond control spread |
| clear and recreate | 67 | 50 | -24.8% | -25.3% | -24.3% | 0.1% | lower time in every pair, beyond control spread |
| pending request before registration | 188 | 176 | -6.1% | -4.5% | -6.5% | 0.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfirebase-component/bench/results/node-isolated.json node packages/vfirebase-component/bench/compare.cjs
OUTPUT=packages/vfirebase-component/bench/results/bun-isolated.json bun packages/vfirebase-component/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfirebase-component results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
