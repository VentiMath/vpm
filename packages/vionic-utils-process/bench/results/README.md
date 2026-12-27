# vionic-utils-process measurements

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

Recorded 2026-12-27T19:23:07.345Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Host environment with PATH override | 77 | 70 | -9.3% | -8.7% | -9.3% | 1.2% | lower time in every pair, beyond control spread |
| Dictionary source with PATH override | 9760 | 5732 | -40.3% | -40.3% | -41.2% | 2.2% | lower time in every pair, beyond control spread |
| Windows Path override (simulated) | 8270 | 10786 | 29.5% | 34.1% | 25.7% | 5.6% | higher time in every pair, beyond control spread |
| 24 PATH entries | 480 | 460 | -4.7% | -4.7% | -6% | 0.8% | lower time in every pair, beyond control spread |
| Windows PATHEXT (simulated) | 49 | 33 | -31.9% | -31.9% | -31.9% | 4.7% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T19:23:26.763Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Host environment with PATH override | 88 | 79 | -9.6% | -10.6% | -9.5% | 1.7% | lower time in every pair, beyond control spread |
| Dictionary source with PATH override | 516 | 473 | -8.6% | -6.7% | -8.6% | 2% | lower time in every pair, beyond control spread |
| Windows Path override (simulated) | 5721 | 6261 | 8.7% | 9.8% | 8.1% | 1.4% | higher time in every pair, beyond control spread |
| 24 PATH entries | 376 | 373 | -1.1% | -0.7% | -1.6% | 0.5% | unestablished at this precision |
| Windows PATHEXT (simulated) | 13 | 11 | -19.5% | -20.9% | -17.6% | 2.1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vionic-utils-process/bench/results/node-isolated.json node packages/vionic-utils-process/bench/compare.cjs
OUTPUT=packages/vionic-utils-process/bench/results/bun-isolated.json bun packages/vionic-utils-process/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vionic-utils-process results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
