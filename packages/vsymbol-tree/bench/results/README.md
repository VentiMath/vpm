# vsymbol-tree measurements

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

Recorded 2026-12-22T10:13:55.578Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent lookup | 5 | 11 | 126.3% | 127.8% | 124.2% | 3.7% | higher time in every pair, beyond control spread |
| Direct child iteration | 66 | 32 | -51% | -50.2% | -51% | 1% | lower time in every pair, beyond control spread |
| Walk 341 nodes | 7257 | 3695 | -48.6% | -54.3% | -46.2% | 2.4% | lower time in every pair, beyond control spread |
| Move last to first and read ranks | 768 | 273 | -64.5% | -65% | -64.1% | 1% | lower time in every pair, beyond control spread |
| jsdom move and live children | 4610 | 2960 | -35.6% | -35.6% | -37.2% | 4% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-22T10:14:18.274Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent lookup | 4 | 3 | -21.1% | 3.2% | -21.1% | 2.5% | unestablished at this precision |
| Direct child iteration | 66 | 44 | -32.9% | -29.4% | -35.3% | 8.2% | lower time in every pair, beyond control spread |
| Walk 341 nodes | 3338 | 2231 | -33.2% | -39.1% | -33.2% | 1.5% | lower time in every pair, beyond control spread |
| Move last to first and read ranks | 229 | 178 | -22.3% | -21.5% | -22.4% | 0.6% | lower time in every pair, beyond control spread |
| jsdom move and live children | 2362 | 1839 | -23% | -25.6% | -23% | 3.1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vsymbol-tree/bench/results/node-isolated.json node packages/vsymbol-tree/bench/compare.cjs
OUTPUT=packages/vsymbol-tree/bench/results/bun-isolated.json bun packages/vsymbol-tree/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vsymbol-tree results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
