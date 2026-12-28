# vpirates measurements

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

Recorded 2026-12-28T22:33:13.453Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and revert eight extensions | 700 | 1565 | 125.7% | 128.3% | 119.7% | 3.6% | higher time in every pair, beyond control spread |
| Single register hook | 452 | 122 | -72.9% | -72.9% | -72.9% | 0.2% | lower time in every pair, beyond control spread |
| Stacked hooks | 1411 | 618 | -55.9% | -55.6% | -56.2% | 2.5% | lower time in every pair, beyond control spread |
| Ignore dependencies | 790 | 655 | -17% | -17% | -16.8% | 0.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-28T22:33:29.436Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and revert eight extensions | 7685 | 6616 | -14.5% | -13.5% | -16% | 2.8% | lower time in every pair, beyond control spread |
| Single register hook | 271 | 133 | -50.8% | -50.1% | -51.6% | 4.5% | lower time in every pair, beyond control spread |
| Stacked hooks | 793 | 336 | -57.6% | -58.4% | -57% | 2% | lower time in every pair, beyond control spread |
| Ignore dependencies | 366 | 290 | -21.5% | -21.5% | -20.2% | 2.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpirates/bench/results/node-isolated.json node packages/vpirates/bench/compare.cjs
OUTPUT=packages/vpirates/bench/results/bun-isolated.json bun packages/vpirates/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpirates results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
