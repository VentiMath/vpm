# vfirebase-logger measurements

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

Recorded 2026-12-20T03:32:50.743Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| debug below console threshold | 2 | 3 | 30.6% | 27.5% | 31% | 4.8% | higher time in every pair, beyond control spread |
| custom handler | 6 | 13 | 130.1% | 132.9% | 128.1% | 1.1% | higher time in every pair, beyond control spread |
| suppressed diagnostic | 237 | 21 | -91.2% | -91.1% | -91.3% | 2.5% | lower time in every pair, beyond control spread |
| delivered diagnostic | 253 | 206 | -19% | -18% | -20.5% | 0.5% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-20T03:33:06.940Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| debug below console threshold | 4 | 4 | -1.6% | 0.4% | -2.9% | 3.6% | unestablished at this precision |
| custom handler | 1 | 3 | 217.5% | 124.6% | 218.6% | 198.4% | unestablished at this precision |
| suppressed diagnostic | 128 | 6 | -95.6% | -95.5% | -95.6% | 5.5% | lower time in every pair, beyond control spread |
| delivered diagnostic | 146 | 148 | 1.6% | 3.2% | 0.4% | 3.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfirebase-logger/bench/results/node-isolated.json node packages/vfirebase-logger/bench/compare.cjs
OUTPUT=packages/vfirebase-logger/bench/results/bun-isolated.json bun packages/vfirebase-logger/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfirebase-logger results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
