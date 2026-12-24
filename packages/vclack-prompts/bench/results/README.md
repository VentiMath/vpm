# vclack-prompts measurements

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

Recorded 2026-12-24T20:22:52.152Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Two status lines | 2318 | 389 | -83.1% | -83.3% | -82.9% | 1.1% | lower time in every pair, beyond control spread |
| Setup note with wrapped path | 16275 | 1729 | -89.4% | -89.8% | -89.1% | 2% | lower time in every pair, beyond control spread |
| Choose next template and submit | 143333 | 35040 | -75.4% | -77% | -73.3% | 1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T20:23:09.391Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Two status lines | 348 | 98 | -71.5% | -72.4% | -71.3% | 1% | lower time in every pair, beyond control spread |
| Setup note with wrapped path | 10616 | 1124 | -89.3% | -89.9% | -88.8% | 5.5% | lower time in every pair, beyond control spread |
| Choose next template and submit | 72649 | 13794 | -81.2% | -82% | -80.4% | 11.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vclack-prompts/bench/results/node-isolated.json node packages/vclack-prompts/bench/compare.cjs
OUTPUT=packages/vclack-prompts/bench/results/bun-isolated.json bun packages/vclack-prompts/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vclack-prompts results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
