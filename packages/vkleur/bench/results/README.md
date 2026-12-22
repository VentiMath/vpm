# vkleur measurements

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

Recorded 2026-12-22T21:02:47.291Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Capacitor asset path | 23 | 15 | -34.5% | -11.4% | -34.8% | 2.5% | unestablished at this precision |
| Plain log output | 7 | 13 | 84.9% | 101.7% | 70% | 9.9% | higher time in every pair, beyond control spread |
| Nested warning | 102 | 113 | 11.2% | 8.9% | 12.6% | 2.1% | higher time in every pair, beyond control spread |
| Prompt highlight | 187 | 67 | -64.2% | -64.2% | -64.2% | 0.2% | lower time in every pair, beyond control spread |
| Varying missing-build messages | 122 | 110 | -9.8% | -10.7% | -9.8% | 2.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-22T21:03:07.641Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Capacitor asset path | 4 | 7 | 73.4% | 73.4% | 77.9% | 8% | higher time in every pair, beyond control spread |
| Plain log output | 2 | 2 | -13.9% | -14.1% | -12.1% | 2.9% | lower time in every pair, beyond control spread |
| Nested warning | 98 | 77 | -16.6% | 8.3% | -40.3% | 53.4% | unestablished at this precision |
| Prompt highlight | 288 | 35 | -87.7% | -85.5% | -89.6% | 2.8% | lower time in every pair, beyond control spread |
| Varying missing-build messages | 98 | 44 | -54.3% | -30.7% | -58.8% | 2.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vkleur/bench/results/node-isolated.json node packages/vkleur/bench/compare.cjs
OUTPUT=packages/vkleur/bench/results/bun-isolated.json bun packages/vkleur/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vkleur results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
