# vbabel-plugin-transform-typescript measurements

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

Recorded 2026-12-28T21:59:49.314Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Type imports and assertions | 337003 | 364771 | 23.3% | 23.3% | 0.3% | 4.3% | unestablished at this precision |
| Generic TSX component | 461357 | 393181 | -14.1% | 16.3% | -36.3% | 30.8% | unestablished at this precision |
| Derived parameter properties | 334669 | 399478 | 34.6% | -0.7% | 125.9% | 54% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T22:00:11.543Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Type imports and assertions | 248588 | 244040 | 0.4% | 16.5% | -5.2% | 180.3% | unestablished at this precision |
| Generic TSX component | 410068 | 267804 | -16.8% | -44.7% | 27.9% | 22% | unestablished at this precision |
| Derived parameter properties | 366567 | 341285 | -7.5% | -7.5% | 32.2% | 77.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-plugin-transform-typescript/bench/results/node-isolated.json node packages/vbabel-plugin-transform-typescript/bench/compare.cjs
OUTPUT=packages/vbabel-plugin-transform-typescript/bench/results/bun-isolated.json bun packages/vbabel-plugin-transform-typescript/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-plugin-transform-typescript results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
