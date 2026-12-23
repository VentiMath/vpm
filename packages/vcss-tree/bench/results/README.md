# vcss-tree measurements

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

Recorded 2026-12-23T04:44:12.662Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Button selector | 2987 | 2387 | -21.4% | -22.1% | -19.4% | 3.9% | lower time in every pair, beyond control spread |
| Calendar grid | 3912 | 5142 | 32.5% | 32.3% | 32.6% | 6.6% | higher time in every pair, beyond control spread |
| Chip color | 678 | 632 | -6% | -6% | -6.9% | 1.5% | lower time in every pair, beyond control spread |
| Declaration list | 3617 | 1854 | -49% | -49% | -53.5% | 4% | lower time in every pair, beyond control spread |
| Invalid width | 16200 | 4706 | -70.9% | -70.9% | -70.5% | 7.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T04:44:33.113Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Button selector | 2399 | 2011 | -16.2% | -16.2% | -18.2% | 18.9% | unestablished at this precision |
| Calendar grid | 3144 | 3907 | 25.9% | 21.9% | 27.6% | 6.6% | higher time in every pair, beyond control spread |
| Chip color | 542 | 606 | 10.4% | 6.8% | 13.4% | 3.7% | higher time in every pair, beyond control spread |
| Declaration list | 2501 | 1929 | -20.9% | -22.8% | -20.9% | 11.6% | lower time in every pair, beyond control spread |
| Invalid width | 4911 | 981 | -79.9% | -81.8% | -78.9% | 2.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcss-tree/bench/results/node-isolated.json node packages/vcss-tree/bench/compare.cjs
OUTPUT=packages/vcss-tree/bench/results/bun-isolated.json bun packages/vcss-tree/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcss-tree results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
