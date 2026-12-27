# vyoctocolors-cjs measurements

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

Recorded 2026-12-27T01:59:49.309Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Setup question, plain output | 12 | 15 | 29.8% | 31.6% | 28.6% | 5.9% | higher time in every pair, beyond control spread |
| Setup question, color | 67 | 72 | 8.7% | 9.4% | 7.3% | 4.6% | higher time in every pair, beyond control spread |
| Completion answer | 32 | 31 | -2.2% | 1.2% | -4.3% | 1% | unestablished at this precision |
| Help key with nested emphasis | 112 | 124 | 9.3% | 8.2% | 10.7% | 14.9% | unestablished at this precision |
| Restore nested foreground | 142 | 147 | 2.4% | 3.6% | 2.4% | 7.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-27T02:00:08.145Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Setup question, plain output | 5 | 5 | -2.8% | 4.7% | -17.2% | 8.1% | unestablished at this precision |
| Setup question, color | 44 | 44 | 0.4% | 0.4% | -0.9% | 6.4% | unestablished at this precision |
| Completion answer | 17 | 17 | 3.6% | 3.6% | 20.3% | 4.3% | unestablished at this precision |
| Help key with nested emphasis | 96 | 95 | -1.7% | -0.6% | -2.6% | 12.4% | unestablished at this precision |
| Restore nested foreground | 131 | 132 | 2.1% | -0.3% | 2.1% | 7.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vyoctocolors-cjs/bench/results/node-isolated.json node packages/vyoctocolors-cjs/bench/compare.cjs
OUTPUT=packages/vyoctocolors-cjs/bench/results/bun-isolated.json bun packages/vyoctocolors-cjs/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vyoctocolors-cjs results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
