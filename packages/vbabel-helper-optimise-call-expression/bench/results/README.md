# vbabel-helper-optimise-call-expression measurements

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

Recorded 2026-12-28T10:34:21.519Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Two arguments | 246 | 34 | -85.8% | -84.7% | -85.8% | 106.6% | unestablished at this precision |
| Forward arguments | 237 | 34 | -86% | -89.5% | -85.6% | 60.3% | lower time in every pair, beyond control spread |
| Optional spread | 291 | 37 | -86.9% | -86.4% | -87.3% | 26.7% | lower time in every pair, beyond control spread |
| Class transform with private calls | 2601461 | 1751096 | -27.3% | -12.7% | -32.6% | 64.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T10:34:49.673Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Two arguments | 214 | 47 | -76.9% | -82.3% | -75.7% | 8.1% | lower time in every pair, beyond control spread |
| Forward arguments | 205 | 30 | -86.7% | -86.7% | -85.4% | 38% | lower time in every pair, beyond control spread |
| Optional spread | 239 | 48 | -82.5% | -82.5% | -79.5% | 41.4% | lower time in every pair, beyond control spread |
| Class transform with private calls | 1948712 | 2400328 | 24% | 22.9% | 63% | 139.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helper-optimise-call-expression/bench/results/node-isolated.json node packages/vbabel-helper-optimise-call-expression/bench/compare.cjs
OUTPUT=packages/vbabel-helper-optimise-call-expression/bench/results/bun-isolated.json bun packages/vbabel-helper-optimise-call-expression/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helper-optimise-call-expression results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
