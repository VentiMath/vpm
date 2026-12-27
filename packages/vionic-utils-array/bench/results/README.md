# vionic-utils-array measurements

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

Recorded 2026-12-27T18:37:14.410Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 24 PATH candidates, two hits | 2363 | 1309 | -44.9% | -43.5% | -44.9% | 1.9% | lower time in every pair, beyond control spread |
| 24 PATH candidates, no hits | 2210 | 1188 | -46% | -44.8% | -46.6% | 0.8% | lower time in every pair, beyond control spread |
| Four suffixes over 24 PATH entries | 9786 | 5311 | -45.4% | -43.9% | -46.8% | 1.5% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T18:37:26.929Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 24 PATH candidates, two hits | 2335 | 950 | -59.1% | -59.7% | -59.1% | 0.6% | lower time in every pair, beyond control spread |
| 24 PATH candidates, no hits | 2274 | 913 | -60.1% | -59.3% | -61% | 9% | lower time in every pair, beyond control spread |
| Four suffixes over 24 PATH entries | 10802 | 4034 | -62.7% | -61.6% | -63.3% | 1.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vionic-utils-array/bench/results/node-isolated.json node packages/vionic-utils-array/bench/compare.cjs
OUTPUT=packages/vionic-utils-array/bench/results/bun-isolated.json bun packages/vionic-utils-array/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vionic-utils-array results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
