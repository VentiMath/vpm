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

Recorded 2026-12-24T05:43:10.563Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Role configuration | 16167 | 8253 | -48.9% | -49.3% | -48.3% | 1.2% | lower time in every pair, beyond control spread |
| Settings JSON | 143558 | 90788 | -35.6% | -32.9% | -37.1% | 2.4% | lower time in every pair, beyond control spread |
| JSX example | 18154 | 3788 | -79.1% | -79.4% | -78.8% | 0.5% | lower time in every pair, beyond control spread |
| Setup commands | 4917 | 2190 | -55.6% | -55.8% | -55.3% | 5.2% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T05:43:29.959Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Role configuration | 14686 | 4829 | -67.1% | -66.5% | -67.4% | 131.2% | unestablished at this precision |
| Settings JSON | 110349 | 53992 | -51.1% | -50% | -52.5% | 37.4% | lower time in every pair, beyond control spread |
| JSX example | 19458 | 2655 | -86.4% | -87.6% | -86.3% | 4.5% | lower time in every pair, beyond control spread |
| Setup commands | 4608 | 1546 | -66.5% | -66.3% | -66.5% | 32.2% | lower time in every pair, beyond control spread |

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
