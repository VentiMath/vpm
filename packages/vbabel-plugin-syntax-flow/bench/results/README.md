# vbabel-plugin-syntax-flow measurements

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

Recorded 2026-12-29T04:48:07.118Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Enable Flow with JSX | 30 | 27 | -12.5% | -12.5% | 18.5% | 79.2% | unestablished at this precision |
| Defer to TypeScript | 18 | 14 | -20.2% | -14.6% | -25.9% | 24.5% | unestablished at this precision |
| Configure and parse a transform | 5815 | 6390 | 2.6% | 7.6% | -4% | 20.6% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T04:48:23.506Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Enable Flow with JSX | 27 | 23 | -5.2% | -22.3% | 1.5% | 22.3% | unestablished at this precision |
| Defer to TypeScript | 37 | 18 | -51.7% | -61.5% | -34% | 11.8% | lower time in every pair, beyond control spread |
| Configure and parse a transform | 16552 | 19700 | 23.6% | -15.7% | 122.1% | 41.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-plugin-syntax-flow/bench/results/node-isolated.json node packages/vbabel-plugin-syntax-flow/bench/compare.cjs
OUTPUT=packages/vbabel-plugin-syntax-flow/bench/results/bun-isolated.json bun packages/vbabel-plugin-syntax-flow/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-plugin-syntax-flow results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
