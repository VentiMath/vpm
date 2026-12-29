# vbabel-plugin-transform-flow-strip-types measurements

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

Recorded 2026-12-29T04:51:08.935Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Compile a typed transform | 309750 | 282236 | -10.7% | -0.6% | -15.2% | 17.2% | unestablished at this precision |
| Compile a plain JavaScript transform | 201870 | 197380 | -5.6% | -7% | -0.7% | 33.8% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T04:51:19.077Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Compile a typed transform | 201392 | 198910 | -0.7% | 8.6% | -6.7% | 4.5% | unestablished at this precision |
| Compile a plain JavaScript transform | 138069 | 132564 | -4.2% | -3.7% | -6.7% | 5.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-plugin-transform-flow-strip-types/bench/results/node-isolated.json node packages/vbabel-plugin-transform-flow-strip-types/bench/compare.cjs
OUTPUT=packages/vbabel-plugin-transform-flow-strip-types/bench/results/bun-isolated.json bun packages/vbabel-plugin-transform-flow-strip-types/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-plugin-transform-flow-strip-types results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
