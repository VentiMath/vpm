# vexodus-bytes measurements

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

Recorded 2026-12-23T09:30:48.343Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| UTF-8 document labels | 21 | 5 | -77.9% | -77.5% | -78.1% | 5% | lower time in every pair, beyond control spread |
| Whitespace and case | 125 | 90 | -27.9% | -25.6% | -30.2% | 1.9% | lower time in every pair, beyond control spread |
| BOM at view offset | 8 | 7 | -7.8% | 1.6% | -12.9% | 8.6% | unestablished at this precision |
| UTF-8 markup | 1653 | 1618 | -2% | -2% | -1.9% | 0.5% | unestablished at this precision |
| UTF-16 file | 185 | 156 | -15.4% | -15.4% | -15.5% | 3.4% | lower time in every pair, beyond control spread |
| Legacy punctuation | 353 | 305 | -13.3% | -15.1% | -12.5% | 1.7% | lower time in every pair, beyond control spread |
| Split text | 2260 | 2195 | -2.6% | -4.1% | -2.1% | 2.1% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-23T09:31:16.661Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| UTF-8 document labels | 15 | 2 | -84.5% | -84.4% | -84.6% | 0.6% | lower time in every pair, beyond control spread |
| Whitespace and case | 127 | 109 | -14.5% | -13.9% | -14.5% | 5.6% | lower time in every pair, beyond control spread |
| BOM at view offset | 8 | 8 | -6.5% | -5.9% | -6.5% | 0.6% | lower time in every pair, beyond control spread |
| UTF-8 markup | 1811 | 1795 | -0.9% | 0.4% | -2.6% | 1.9% | unestablished at this precision |
| UTF-16 file | 133 | 199 | 49.1% | 47.7% | 50% | 0.4% | higher time in every pair, beyond control spread |
| Legacy punctuation | 335 | 54 | -84% | -84% | -83.6% | 2% | lower time in every pair, beyond control spread |
| Split text | 2361 | 1924 | -19.4% | -19.4% | -18.5% | 1.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vexodus-bytes/bench/results/node-isolated.json node packages/vexodus-bytes/bench/compare.cjs
OUTPUT=packages/vexodus-bytes/bench/results/bun-isolated.json bun packages/vexodus-bytes/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vexodus-bytes results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
