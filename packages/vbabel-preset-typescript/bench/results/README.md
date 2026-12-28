# vbabel-preset-typescript measurements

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

Recorded 2026-12-28T22:26:21.970Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Type imports and assertions | 188317 | 190005 | 3.1% | -0.9% | 3.2% | 21.7% | unestablished at this precision |
| Generic TSX component | 260201 | 246957 | -3.4% | -7.9% | 0.4% | 10.1% | unestablished at this precision |
| Derived parameter properties | 263135 | 263086 | -1.8% | 5.7% | -9% | 10.1% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T22:26:36.433Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Type imports and assertions | 152778 | 148543 | -2.7% | 0% | -5.6% | 28.2% | unestablished at this precision |
| Generic TSX component | 175920 | 166234 | -7.1% | -0.7% | -9.4% | 28.7% | unestablished at this precision |
| Derived parameter properties | 251968 | 229911 | -8.4% | -4.6% | -11.4% | 95.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-preset-typescript/bench/results/node-isolated.json node packages/vbabel-preset-typescript/bench/compare.cjs
OUTPUT=packages/vbabel-preset-typescript/bench/results/bun-isolated.json bun packages/vbabel-preset-typescript/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-preset-typescript results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
