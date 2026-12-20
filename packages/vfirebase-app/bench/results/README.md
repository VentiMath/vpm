# vfirebase-app measurements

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

Recorded 2026-12-20T04:06:53.516Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| look up the default app | 6 | 6 | 1.8% | 8.2% | -4.2% | 10.4% | unestablished at this precision |
| repeat initialization | 215 | 159 | -26.1% | -26.2% | -25.9% | 1% | lower time in every pair, beyond control spread |
| create and delete a named app | 2130 | 2116 | -0.2% | 2.7% | -2.4% | 3.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-20T04:07:04.287Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| look up the default app | 1 | 1 | -1.7% | -45.8% | 0% | 0.7% | unestablished at this precision |
| repeat initialization | 121 | 32 | -73.6% | -75% | -73.6% | 1.9% | lower time in every pair, beyond control spread |
| create and delete a named app | 1987 | 1659 | -16.5% | -19.4% | -15.9% | 2.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfirebase-app/bench/results/node-isolated.json node packages/vfirebase-app/bench/compare.cjs
OUTPUT=packages/vfirebase-app/bench/results/bun-isolated.json bun packages/vfirebase-app/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfirebase-app results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
