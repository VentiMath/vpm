# varia-query measurements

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

Recorded 2026-12-22T00:14:02.150Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Eight role and state filters | 535 | 139 | -74.1% | -74.9% | -73% | 5.7% | lower time in every pair, beyond control spread |
| Implicit tag selectors for four roles | 380 | 327 | -13.8% | -12.6% | -15.9% | 1.6% | lower time in every pair, beyond control spread |
| Scratchpad Undo by role and name | 730566 | 732869 | 0.3% | -0.9% | 11.7% | 4.9% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T00:14:22.473Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Eight role and state filters | 775 | 64 | -91.8% | -91.8% | -92% | 1.1% | lower time in every pair, beyond control spread |
| Implicit tag selectors for four roles | 514 | 282 | -45.1% | -45.1% | -44.6% | 2.6% | lower time in every pair, beyond control spread |
| Scratchpad Undo by role and name | 434867 | 441403 | 0.1% | 2.2% | -3.1% | 3.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/varia-query/bench/results/node-isolated.json node packages/varia-query/bench/compare.cjs
OUTPUT=packages/varia-query/bench/results/bun-isolated.json bun packages/varia-query/bench/compare.cjs
node scripts/render-bench-report.cjs packages/varia-query results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
