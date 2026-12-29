# vsource-map-support measurements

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

Recorded 2026-12-29T02:23:10.776Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Babel in-memory lookup | 337 | 32 | -90.3% | -90.3% | -89.6% | 10.9% | lower time in every pair, beyond control spread |
| Unmapped worker frame | 16 | 16 | 5.8% | 11.7% | -17.8% | 14.8% | unestablished at this precision |
| Error stack with a mapped frame | 22059 | 7691 | -64.8% | -64.5% | -65.1% | 25% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T02:23:24.845Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Babel in-memory lookup | 179 | 31 | -82.8% | -85.7% | -81.6% | 1% | lower time in every pair, beyond control spread |
| Unmapped worker frame | 11 | 11 | 5.6% | -8.2% | 5.6% | 1.7% | unestablished at this precision |
| Error stack with a mapped frame | 5050 | 2680 | -46.1% | -52.3% | -46.1% | 3.1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vsource-map-support/bench/results/node-isolated.json node packages/vsource-map-support/bench/compare.cjs
OUTPUT=packages/vsource-map-support/bench/results/bun-isolated.json bun packages/vsource-map-support/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vsource-map-support results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
