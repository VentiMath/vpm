# vbabel-helper-plugin-utils measurements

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

Recorded 2026-12-28T05:10:22.377Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| React JSX self | 3770 | 3824 | 1.9% | 1.9% | 0.1% | 2.8% | unestablished at this precision |
| TypeScript syntax | 6989 | 6981 | 1.2% | 0.3% | 1.2% | 1.6% | unestablished at this precision |
| TypeScript transform | 4934 | 4562 | -3.9% | -20.9% | 13.4% | 2.2% | unestablished at this precision |
| TypeScript preset | 12931 | 8978 | -31.5% | -29% | -31.8% | 11% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-28T05:10:39.225Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| React JSX self | 2655 | 2758 | 3.1% | 8.1% | -4.4% | 2.6% | unestablished at this precision |
| TypeScript syntax | 4882 | 5008 | 2.3% | 5.2% | -1% | 1.9% | unestablished at this precision |
| TypeScript transform | 3190 | 3204 | 0.5% | 1% | 0.4% | 2% | unestablished at this precision |
| TypeScript preset | 3495 | 5133 | 45% | 46.2% | 45% | 1.6% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helper-plugin-utils/bench/results/node-isolated.json node packages/vbabel-helper-plugin-utils/bench/compare.cjs
OUTPUT=packages/vbabel-helper-plugin-utils/bench/results/bun-isolated.json bun packages/vbabel-helper-plugin-utils/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helper-plugin-utils results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
