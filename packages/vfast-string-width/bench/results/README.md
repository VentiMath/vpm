# vfast-string-width measurements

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

Recorded 2026-12-24T19:17:10.210Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Plain component labels | 355 | 147 | -56.8% | -60.7% | -56.8% | 2.5% | lower time in every pair, beyond control spread |
| Styled menu rows | 4776 | 1562 | -65.6% | -67.9% | -65.2% | 9.6% | lower time in every pair, beyond control spread |
| Mixed scripts and emoji | 1308 | 1041 | -16.8% | -26.9% | 10.1% | 8.9% | unestablished at this precision |
| Custom columns | 1251 | 976 | -38.3% | -19.6% | -51.7% | 5.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-24T19:17:29.979Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Plain component labels | 635 | 90 | -85.7% | -85.7% | -88.8% | 35.5% | lower time in every pair, beyond control spread |
| Styled menu rows | 3605 | 1070 | -71.5% | -71.5% | -70.1% | 16.9% | lower time in every pair, beyond control spread |
| Mixed scripts and emoji | 914 | 658 | -26.8% | -5.8% | -40.8% | 3.5% | unestablished at this precision |
| Custom columns | 1029 | 556 | -48.7% | -48.7% | -43% | 22.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfast-string-width/bench/results/node-isolated.json node packages/vfast-string-width/bench/compare.cjs
OUTPUT=packages/vfast-string-width/bench/results/bun-isolated.json bun packages/vfast-string-width/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfast-string-width results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
