# vrolldown-pluginutils measurements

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

Recorded 2026-12-29T12:13:44.059Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build hook rules | 33 | 26 | -20.1% | -23.1% | -17.7% | 23.3% | unestablished at this precision |
| Check 32 module IDs | 2341 | 2572 | 10.1% | 10.1% | 10.2% | 41.4% | unestablished at this precision |
| Extend query matchers | 309 | 295 | -4.4% | -3.2% | -5.6% | 1.3% | lower time in every pair, beyond control spread |
| Virtual runtime ID | 279 | 108 | -61.2% | -61.1% | -61.4% | 13.2% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T12:14:00.145Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build hook rules | 59 | 50 | -15.6% | -15.1% | -15.6% | 15.2% | unestablished at this precision |
| Check 32 module IDs | 1780 | 1780 | 0.9% | 4.8% | 0.9% | 10.7% | unestablished at this precision |
| Extend query matchers | 265 | 254 | -4.7% | -1.3% | -5.2% | 6.2% | unestablished at this precision |
| Virtual runtime ID | 34 | 32 | -5.2% | -9.2% | -5.2% | 5.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vrolldown-pluginutils/bench/results/node-isolated.json node packages/vrolldown-pluginutils/bench/compare.cjs
OUTPUT=packages/vrolldown-pluginutils/bench/results/bun-isolated.json bun packages/vrolldown-pluginutils/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vrolldown-pluginutils results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
