# vprismjs measurements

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

Recorded 2026-12-31T20:35:53.277Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Role configuration | 17113 | 9208 | -49.3% | -49.3% | -46.3% | 1% | lower time in every pair, beyond control spread |
| Settings JSON | 150954 | 94028 | -36.8% | -47.3% | -23.4% | 1.3% | lower time in every pair, beyond control spread |
| JSX example | 19026 | 4572 | -78.8% | -78.8% | -63% | 4% | lower time in every pair, beyond control spread |
| Setup commands | 4936 | 2407 | -54.6% | -56.4% | -49.1% | 5.4% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T20:36:12.562Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Role configuration | 14285 | 4654 | -67.7% | -68.7% | -67.3% | 3.5% | lower time in every pair, beyond control spread |
| Settings JSON | 107414 | 51532 | -52.3% | -53.4% | -51.7% | 1.3% | lower time in every pair, beyond control spread |
| JSX example | 18699 | 2428 | -86.9% | -86.8% | -87% | 2.2% | lower time in every pair, beyond control spread |
| Setup commands | 5031 | 1254 | -75.6% | -73% | -75.8% | 4.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprismjs/bench/results/node-isolated.json node packages/vprismjs/bench/compare.cjs
OUTPUT=packages/vprismjs/bench/results/bun-isolated.json bun packages/vprismjs/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprismjs results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
