# vstyleq measurements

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

Recorded 2026-12-21T00:22:53.546Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| repeated layout | 183 | 269 | 46.7% | 50% | 44.1% | 0.7% | higher time in every pair, beyond control spread |
| conditional button | 218 | 245 | 13.1% | 12.1% | 13.1% | 2.9% | higher time in every pair, beyond control spread |
| fresh dynamic pair | 137 | 154 | 11.3% | 13% | 9.2% | 2.4% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-21T00:23:05.701Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| repeated layout | 174 | 144 | -17% | -17% | -17.7% | 0.6% | lower time in every pair, beyond control spread |
| conditional button | 197 | 156 | -20.7% | -20.7% | -22.3% | 1.2% | lower time in every pair, beyond control spread |
| fresh dynamic pair | 124 | 100 | -20% | -20% | -23.7% | 3.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vstyleq/bench/results/node-isolated.json node packages/vstyleq/bench/compare.cjs
OUTPUT=packages/vstyleq/bench/results/bun-isolated.json bun packages/vstyleq/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vstyleq results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
