# vcliui measurements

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

Recorded 2026-12-27T05:29:48.910Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| MSW top-level help at 80 columns | 95892 | 6052 | -93.6% | -93.8% | -93.5% | 6.6% | lower time in every pair, beyond control spread |
| Worker setup help at 80 columns | 197642 | 11471 | -94.2% | -94.5% | -93.9% | 1.3% | lower time in every pair, beyond control spread |
| Worker setup help at 24 columns | 224045 | 16205 | -92.8% | -93% | -92.6% | 1.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T05:30:05.872Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| MSW top-level help at 80 columns | 40888 | 5782 | -85.9% | -86.7% | -85.4% | 6.2% | lower time in every pair, beyond control spread |
| Worker setup help at 80 columns | 87032 | 11904 | -86.4% | -86.4% | -86.4% | 1% | lower time in every pair, beyond control spread |
| Worker setup help at 24 columns | 98155 | 17157 | -82.4% | -82.3% | -82.5% | 5.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcliui/bench/results/node-isolated.json node packages/vcliui/bench/compare.cjs
OUTPUT=packages/vcliui/bench/results/bun-isolated.json bun packages/vcliui/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcliui results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
