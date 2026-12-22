# vwhatwg-mimetype measurements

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

Recorded 2026-12-22T07:50:26.018Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| HTML window | 276 | 87 | -68.8% | -68.9% | -68.7% | 1.8% | lower time in every pair, beyond control spread |
| XML and charset | 604 | 237 | -60.6% | -60.3% | -61.5% | 5.4% | lower time in every pair, beyond control spread |
| Quoted fields | 1241 | 681 | -45.3% | -45.3% | -45.5% | 4.3% | lower time in every pair, beyond control spread |
| SVG data URL | 15656 | 16432 | 5.4% | 0.8% | 6.7% | 6% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T07:50:42.685Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| HTML window | 204 | 118 | -42% | -42% | -41.9% | 3.6% | lower time in every pair, beyond control spread |
| XML and charset | 542 | 260 | -51.6% | -53.2% | -50.9% | 2.8% | lower time in every pair, beyond control spread |
| Quoted fields | 1274 | 633 | -50.1% | -48.1% | -65.5% | 0.9% | lower time in every pair, beyond control spread |
| SVG data URL | 5014 | 4652 | -6.9% | -3.3% | -16.8% | 1.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vwhatwg-mimetype/bench/results/node-isolated.json node packages/vwhatwg-mimetype/bench/compare.cjs
OUTPUT=packages/vwhatwg-mimetype/bench/results/bun-isolated.json bun packages/vwhatwg-mimetype/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vwhatwg-mimetype results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
