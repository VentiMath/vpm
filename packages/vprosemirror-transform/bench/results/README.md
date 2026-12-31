# vprosemirror-transform measurements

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

Recorded 2026-12-31T08:18:29.753Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| compose formatting and replacement ranges | 117 | 50 | -57.3% | -56.3% | -59.3% | 2.7% | lower time in every pair, beyond control spread |
| map a position through 32 edits | 154 | 152 | -1% | -1% | 17.5% | 1.9% | unestablished at this precision |
| recover a mirrored deletion | 49 | 24 | -52.3% | -50.3% | -52.3% | 3.2% | lower time in every pair, beyond control spread |
| insert text and map selection | 1183 | 698 | -41.3% | -39.2% | -43% | 3.3% | lower time in every pair, beyond control spread |
| apply and invert overlapping marks | 3541 | 2595 | -22.3% | -16.1% | -31.2% | 29.3% | unestablished at this precision |
| split and join a paragraph | 3324 | 2817 | -16.8% | -24.5% | -16.1% | 16.9% | unestablished at this precision |
| wrap and lift two paragraphs | 2907 | 2911 | 1% | 7.4% | -7.7% | 6.7% | unestablished at this precision |
| fit an open cross-block paste | 2483 | 1326 | -46.7% | -47.1% | -46.2% | 4.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T08:19:02.494Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| compose formatting and replacement ranges | 76 | 50 | -35.1% | -40.2% | -30.4% | 5.2% | lower time in every pair, beyond control spread |
| map a position through 32 edits | 232 | 249 | 6.5% | 7.1% | 6.5% | 1.3% | higher time in every pair, beyond control spread |
| recover a mirrored deletion | 36 | 34 | -5.9% | -4.5% | -7.6% | 1% | unestablished at this precision |
| insert text and map selection | 709 | 533 | -25.2% | -25.7% | -24.7% | 5.5% | lower time in every pair, beyond control spread |
| apply and invert overlapping marks | 1577 | 1356 | -13.3% | -14.8% | -13.3% | 11% | unestablished at this precision |
| split and join a paragraph | 1519 | 1438 | -4.7% | -7.1% | -1.9% | 4.5% | unestablished at this precision |
| wrap and lift two paragraphs | 1208 | 1752 | 43.6% | 32.6% | 53.5% | 3.2% | higher time in every pair, beyond control spread |
| fit an open cross-block paste | 1784 | 1217 | -31.5% | -34.7% | -30.2% | 8.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprosemirror-transform/bench/results/node-isolated.json node packages/vprosemirror-transform/bench/compare.cjs
OUTPUT=packages/vprosemirror-transform/bench/results/bun-isolated.json bun packages/vprosemirror-transform/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-transform results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
