# vreact-google-maps-api measurements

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

Recorded 2026-12-31T00:52:13.748Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Server render before loading | 1560 | 1132 | -26.5% | -27.4% | -26.5% | 2.1% | lower time in every pair, beyond control spread |
| Rerender unchanged map | 1698 | 1189 | -30.2% | -29.6% | -31% | 1.2% | lower time in every pair, beyond control spread |
| Move center and marker | 2458 | 1492 | -39.4% | -38.5% | -43% | 1.2% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T00:52:26.925Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Server render before loading | 1038 | 830 | -19.3% | -19.4% | -18.8% | 3.1% | lower time in every pair, beyond control spread |
| Rerender unchanged map | 1057 | 877 | -16.6% | -16.6% | -16.6% | 4.7% | lower time in every pair, beyond control spread |
| Move center and marker | 1468 | 1267 | -13.5% | -14.1% | -11.8% | 0.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vreact-google-maps-api/bench/results/node-isolated.json node packages/vreact-google-maps-api/bench/compare.cjs
OUTPUT=packages/vreact-google-maps-api/bench/results/bun-isolated.json bun packages/vreact-google-maps-api/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vreact-google-maps-api results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
