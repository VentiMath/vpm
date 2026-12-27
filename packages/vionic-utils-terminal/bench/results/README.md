# vionic-utils-terminal measurements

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

Recorded 2026-12-27T18:04:24.308Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Device list, 12 rows | 119982 | 37559 | -69% | -68.3% | -69.1% | 70.3% | unestablished at this precision |
| Wrap a tagged build warning | 61457 | 1777 | -97.1% | -97.1% | -97.2% | 4.5% | lower time in every pair, beyond control spread |
| Display web asset directory | 1191 | 606 | -50.6% | -54.9% | -47.7% | 121.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-27T18:04:43.062Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Device list, 12 rows | 50975 | 10639 | -79.1% | -81.6% | -76% | 25.7% | lower time in every pair, beyond control spread |
| Wrap a tagged build warning | 22633 | 1469 | -93.3% | -92.1% | -93.4% | 41.6% | lower time in every pair, beyond control spread |
| Display web asset directory | 547 | 178 | -67.5% | -70.2% | -67.5% | 51.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vionic-utils-terminal/bench/results/node-isolated.json node packages/vionic-utils-terminal/bench/compare.cjs
OUTPUT=packages/vionic-utils-terminal/bench/results/bun-isolated.json bun packages/vionic-utils-terminal/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vionic-utils-terminal results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
