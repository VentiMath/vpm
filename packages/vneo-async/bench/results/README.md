# vneo-async measurements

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

Recorded 2026-12-29T02:28:52.235Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Empty batch | 16 | 18 | 11.1% | 14.7% | 7.1% | 4.2% | higher time in every pair, beyond control spread |
| 24 inline callbacks | 170 | 171 | -0.1% | 1.6% | -0.2% | 9.3% | unestablished at this precision |
| 50 inline callbacks | 346 | 357 | 3.2% | 3.2% | 3.2% | 2.5% | unestablished at this precision |
| 50 queued callbacks | 2294 | 2253 | -1.5% | -1.3% | -2.6% | 2.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T02:29:07.978Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Empty batch | 8 | 2 | -79.6% | -78.8% | -80.6% | 13.7% | lower time in every pair, beyond control spread |
| 24 inline callbacks | 306 | 184 | -39.6% | -38.7% | -41.4% | 9.7% | lower time in every pair, beyond control spread |
| 50 inline callbacks | 459 | 390 | -13.8% | -11.9% | -15.4% | 14.4% | unestablished at this precision |
| 50 queued callbacks | 1930 | 1848 | -7.3% | -8.9% | -2.3% | 72.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vneo-async/bench/results/node-isolated.json node packages/vneo-async/bench/compare.cjs
OUTPUT=packages/vneo-async/bench/results/bun-isolated.json bun packages/vneo-async/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vneo-async results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
