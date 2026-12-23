# vcsstools-css-color-parser measurements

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

Recorded 2026-12-23T00:54:25.349Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calendar chip | 209 | 105 | -49.7% | -48.4% | -50.5% | 3.7% | lower time in every pair, beyond control spread |
| RGB with opacity | 670 | 485 | -28.2% | -27.8% | -29.5% | 1.4% | lower time in every pair, beyond control spread |
| OKLCH | 365 | 265 | -27% | -27% | -27.1% | 1.4% | lower time in every pair, beyond control spread |
| Relative channel | 2574 | 2086 | -19.4% | -23.1% | -16.5% | 5.1% | lower time in every pair, beyond control spread |
| Mix with white | 1400 | 676 | -51% | -67.9% | -47.4% | 0.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T00:54:45.613Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calendar chip | 144 | 97 | -33.6% | -33.2% | -33.6% | 3.5% | lower time in every pair, beyond control spread |
| RGB with opacity | 386 | 287 | -24% | -22.1% | -27.4% | 10.9% | lower time in every pair, beyond control spread |
| OKLCH | 240 | 165 | -34.1% | -34.9% | -30.3% | 9.6% | lower time in every pair, beyond control spread |
| Relative channel | 2061 | 1955 | -4% | -4% | -3.2% | 2.7% | unestablished at this precision |
| Mix with white | 1083 | 641 | -41% | -40.7% | -43.1% | 5.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcsstools-css-color-parser/bench/results/node-isolated.json node packages/vcsstools-css-color-parser/bench/compare.cjs
OUTPUT=packages/vcsstools-css-color-parser/bench/results/bun-isolated.json bun packages/vcsstools-css-color-parser/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcsstools-css-color-parser results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
