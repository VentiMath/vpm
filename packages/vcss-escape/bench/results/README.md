# vcss-escape measurements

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

Recorded 2026-12-22T02:37:15.328Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Unescaped form names | 86 | 23 | -73% | -73% | -73% | 2% | lower time in every pair, beyond control spread |
| Punctuation and digit prefixes | 89 | 58 | -35.3% | -35.3% | -35.3% | 2.6% | lower time in every pair, beyond control spread |
| Unicode and controls | 110 | 98 | -11.3% | -10.5% | -11.9% | 1.3% | lower time in every pair, beyond control spread |
| Jest DOM form value lookup | 27021 | 27037 | 0.4% | -0.4% | 0.7% | 1.7% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T02:37:35.471Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Unescaped form names | 74 | 16 | -78.7% | -77.9% | -79.4% | 4.9% | lower time in every pair, beyond control spread |
| Punctuation and digit prefixes | 69 | 28 | -59.6% | -58.7% | -61.2% | 1.3% | lower time in every pair, beyond control spread |
| Unicode and controls | 47 | 37 | -22.3% | -21.1% | -23.4% | 2.2% | lower time in every pair, beyond control spread |
| Jest DOM form value lookup | 15203 | 15079 | -0.9% | -1.3% | -0.9% | 2.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcss-escape/bench/results/node-isolated.json node packages/vcss-escape/bench/compare.cjs
OUTPUT=packages/vcss-escape/bench/results/bun-isolated.json bun packages/vcss-escape/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcss-escape results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
