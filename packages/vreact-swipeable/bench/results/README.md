# vreact-swipeable measurements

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

Recorded 2026-12-31T21:10:58.016Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ten-move touch gesture | 1467 | 935 | -38.2% | -32.3% | -39.7% | 13.4% | lower time in every pair, beyond control spread |
| rotated directional touch gesture | 2020 | 1690 | -16.4% | -12.1% | -16.4% | 3% | unestablished at this precision |
| mouse drag and cleanup | 1997 | 2119 | 8.4% | 30.1% | 8.4% | 14.2% | unestablished at this precision |
| panel close with direction guard | 1321 | 825 | -34.4% | -34% | -34.4% | 4.4% | lower time in every pair, beyond control spread |
| hook callback rerender with unchanged listeners | 418 | 145 | -65.3% | -72.2% | -64.1% | 5.6% | lower time in every pair, beyond control spread |
| actual React server hook initialization | 1919 | 1447 | -19.1% | -24.8% | 0.1% | 34.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T21:11:23.721Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ten-move touch gesture | 1545 | 483 | -68.7% | -67.9% | -70.3% | 5.1% | lower time in every pair, beyond control spread |
| rotated directional touch gesture | 2542 | 1542 | -39.4% | -41.5% | -36.6% | 12.3% | lower time in every pair, beyond control spread |
| mouse drag and cleanup | 2043 | 1058 | -48.1% | -48.1% | -48.1% | 1% | lower time in every pair, beyond control spread |
| panel close with direction guard | 1261 | 339 | -73.2% | -73.2% | -73.6% | 2.3% | lower time in every pair, beyond control spread |
| hook callback rerender with unchanged listeners | 352 | 123 | -65.3% | -64.3% | -65.4% | 5.7% | lower time in every pair, beyond control spread |
| actual React server hook initialization | 1522 | 1164 | -22.8% | -26.5% | -22.8% | 4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vreact-swipeable/bench/results/node-isolated.json node packages/vreact-swipeable/bench/compare.cjs
OUTPUT=packages/vreact-swipeable/bench/results/bun-isolated.json bun packages/vreact-swipeable/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vreact-swipeable results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
