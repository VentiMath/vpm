# vpkg-dir measurements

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

Recorded 2026-12-29T01:02:44.536Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Sync at package root | 3937 | 3913 | -0.7% | -1% | 1.4% | 7.7% | unestablished at this precision |
| Sync four levels below | 40135 | 12445 | -68.8% | -70.5% | -68.6% | 5.2% | lower time in every pair, beyond control spread |
| Async at package root | 22845 | 12016 | -46.2% | -49.2% | -41.5% | 15.8% | lower time in every pair, beyond control spread |
| Async four levels below | 95294 | 56961 | -37.1% | -43.5% | -35% | 4.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T01:03:02.134Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Sync at package root | 2940 | 3859 | 34% | 27.1% | 84.7% | 25.5% | unestablished at this precision |
| Sync four levels below | 19507 | 13217 | -27.4% | -42.4% | -27.4% | 12.1% | lower time in every pair, beyond control spread |
| Async at package root | 33499 | 24197 | -38.9% | 5% | -38.9% | 427.8% | unestablished at this precision |
| Async four levels below | 161004 | 104790 | -42.8% | 81.3% | -42.8% | 73.7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpkg-dir/bench/results/node-isolated.json node packages/vpkg-dir/bench/compare.cjs
OUTPUT=packages/vpkg-dir/bench/results/bun-isolated.json bun packages/vpkg-dir/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpkg-dir results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
