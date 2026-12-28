# vbabel-plugin-transform-modules-commonjs measurements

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

Recorded 2026-12-28T10:31:08.216Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Default and named imports | 784722 | 711571 | -3.4% | 2.3% | -3.4% | 16.3% | unestablished at this precision |
| Live counter | 223559 | 152755 | -31.7% | -32% | -29.7% | 12.5% | lower time in every pair, beyond control spread |
| Re-export and namespace | 676965 | 547461 | -19.1% | -19.1% | -24.2% | 14.8% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-28T10:31:22.715Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Default and named imports | 612188 | 548684 | -6% | -12.1% | -6% | 14.4% | unestablished at this precision |
| Live counter | 165507 | 119398 | -28.4% | -20.7% | -31.8% | 1.3% | lower time in every pair, beyond control spread |
| Re-export and namespace | 565486 | 451062 | -20.6% | -18.8% | -20.6% | 18% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-plugin-transform-modules-commonjs/bench/results/node-isolated.json node packages/vbabel-plugin-transform-modules-commonjs/bench/compare.cjs
OUTPUT=packages/vbabel-plugin-transform-modules-commonjs/bench/results/bun-isolated.json bun packages/vbabel-plugin-transform-modules-commonjs/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-plugin-transform-modules-commonjs results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
