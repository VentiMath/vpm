# vmoment measurements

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

Recorded 2026-12-31T22:37:37.869Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Coming-soon date | 2167 | 576 | -73.5% | -73.6% | -73.5% | 1.5% | lower time in every pair, beyond control spread |
| Documentation date | 2181 | 571 | -73.7% | -73.7% | -69.5% | 2.9% | lower time in every pair, beyond control spread |
| Live countdown tick | 1110 | 109 | -90.1% | -90.1% | -90.1% | 4.1% | lower time in every pair, beyond control spread |
| Zero before expiry | 1090 | 106 | -90.3% | -90.1% | -90.4% | 3.2% | lower time in every pair, beyond control spread |
| Completion tick | 814 | 48 | -94.1% | -94.3% | -94.1% | 1.2% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T22:36:11.160Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Coming-soon date | 1251 | 287 | -77.5% | -78.7% | -77% | 2% | lower time in every pair, beyond control spread |
| Documentation date | 1371 | 230 | -82.2% | -85.1% | -82% | 23.1% | lower time in every pair, beyond control spread |
| Live countdown tick | 671 | 92 | -86.7% | -88.2% | -86.3% | 2.2% | lower time in every pair, beyond control spread |
| Zero before expiry | 716 | 62 | -91.4% | -91.2% | -91.4% | 14.3% | lower time in every pair, beyond control spread |
| Completion tick | 490 | 19 | -96.1% | -96.4% | -95.2% | 5.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/application.cjs:

```sh
OUTPUT=packages/vmoment/bench/application/node-isolated.json node packages/vmoment/bench/application.cjs
OUTPUT=packages/vmoment/bench/application/bun-isolated.json bun packages/vmoment/bench/application.cjs
node scripts/render-bench-report.cjs packages/vmoment application application.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
