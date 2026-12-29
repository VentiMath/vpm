# vkind-of measurements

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

Recorded 2026-12-29T00:13:59.413Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Classify worker values | 188 | 94 | -49.2% | -45.5% | -50.4% | 25.7% | lower time in every pair, beyond control spread |
| Classify collections and views | 499 | 184 | -63% | -63% | -63.2% | 19.6% | lower time in every pair, beyond control spread |
| Clone worker options | 1958 | 1008 | -48% | -48% | -50.8% | 9.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T00:14:11.373Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Classify worker values | 72 | 87 | 23.3% | 23.3% | 22.3% | 19% | unestablished at this precision |
| Classify collections and views | 211 | 118 | -43.1% | -45.4% | -42.6% | 27.5% | lower time in every pair, beyond control spread |
| Clone worker options | 892 | 785 | -12% | -10.2% | -13.4% | 4.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vkind-of/bench/results/node-isolated.json node packages/vkind-of/bench/compare.cjs
OUTPUT=packages/vkind-of/bench/results/bun-isolated.json bun packages/vkind-of/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vkind-of results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
