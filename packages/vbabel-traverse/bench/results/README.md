# vbabel-traverse measurements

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

Recorded 2026-12-29T07:55:15.867Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parse and traverse · CLI handlers | 234490 | 215859 | -8.6% | -8.2% | -8.6% | 2.8% | lower time in every pair, beyond control spread |
| Repeat traversal · Typed document writes | 146423 | 104667 | -29.4% | -31.1% | -28.3% | 2.1% | lower time in every pair, beyond control spread |
| Parse and traverse · JSX with nested callbacks | 60292 | 58837 | -2.8% | -2.8% | -2.4% | 5.6% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T07:55:29.320Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parse and traverse · CLI handlers | 187890 | 178233 | -5.1% | -5.1% | -6.9% | 2.4% | lower time in every pair, beyond control spread |
| Repeat traversal · Typed document writes | 87023 | 55197 | -36.4% | -36.3% | -38% | 4.6% | lower time in every pair, beyond control spread |
| Parse and traverse · JSX with nested callbacks | 52456 | 51213 | -2.4% | 2.1% | -4% | 3.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-traverse/bench/results/node-isolated.json node packages/vbabel-traverse/bench/compare.cjs
OUTPUT=packages/vbabel-traverse/bench/results/bun-isolated.json bun packages/vbabel-traverse/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-traverse results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
