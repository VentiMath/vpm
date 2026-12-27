# vyargs measurements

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

Recorded 2026-12-27T08:30:45.405Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and dispatch msw init | 574338 | 3928 | -99.3% | -98.8% | -99.3% | 15.4% | lower time in every pair, beyond control spread |
| Worker directory and save flag | 573070 | 6559 | -98.9% | -99% | -98.7% | 8.4% | lower time in every pair, beyond control spread |
| Worker help at 80 columns | 503692 | 16839 | -96.7% | -96.8% | -96.4% | 6.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T08:31:39.187Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and dispatch msw init | 281881 | 3649 | -98.7% | -99.2% | -98.6% | 7.3% | lower time in every pair, beyond control spread |
| Worker directory and save flag | 307517 | 5670 | -98.1% | -98.4% | -98.1% | 28.4% | lower time in every pair, beyond control spread |
| Worker help at 80 columns | 274094 | 21861 | -92.2% | -92.5% | -91.7% | 9.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vyargs/bench/results/node-isolated.json node packages/vyargs/bench/compare.cjs
OUTPUT=packages/vyargs/bench/results/bun-isolated.json bun packages/vyargs/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vyargs results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
