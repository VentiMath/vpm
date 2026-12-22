# vcsstools-css-parser-algorithms measurements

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

Recorded 2026-12-22T21:28:07.583Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Chart color | 434 | 198 | -53.3% | -57.8% | -49.3% | 52.5% | unestablished at this precision |
| Theme fallback | 680 | 275 | -59.5% | -59.5% | -59.7% | 23.1% | lower time in every pair, beyond control spread |
| Sizing expression | 1133 | 465 | -59.1% | -60.8% | -59.1% | 11.2% | lower time in every pair, beyond control spread |
| Layered values | 5818 | 2518 | -56.6% | -57.3% | -55.9% | 48.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-22T21:28:24.041Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Chart color | 321 | 198 | -39% | -40.9% | -37.1% | 9.9% | lower time in every pair, beyond control spread |
| Theme fallback | 527 | 320 | -39.3% | -39.3% | -37.3% | 17% | lower time in every pair, beyond control spread |
| Sizing expression | 880 | 547 | -38.3% | -38.6% | -36.1% | 11.5% | lower time in every pair, beyond control spread |
| Layered values | 5456 | 3272 | -39.7% | -38.1% | -43.6% | 28.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcsstools-css-parser-algorithms/bench/results/node-isolated.json node packages/vcsstools-css-parser-algorithms/bench/compare.cjs
OUTPUT=packages/vcsstools-css-parser-algorithms/bench/results/bun-isolated.json bun packages/vcsstools-css-parser-algorithms/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcsstools-css-parser-algorithms results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
