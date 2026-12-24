# vcommander measurements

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

Recorded 2026-12-24T21:00:23.217Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register a CLI and route a theme build | 8403 | 3909 | -47.9% | -66.9% | -47.9% | 31% | lower time in every pair, beyond control spread |
| Register and parse platform sync | 4135 | 1843 | -51.6% | -57.3% | -43.4% | 30% | lower time in every pair, beyond control spread |
| Render command help | 9020 | 2632 | -70.7% | -71.2% | -68% | 57.3% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T21:00:37.192Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register a CLI and route a theme build | 11082 | 2802 | -75% | -77.9% | -66.4% | 86% | unestablished at this precision |
| Register and parse platform sync | 4763 | 1756 | -62% | -62% | -52.7% | 59.4% | unestablished at this precision |
| Render command help | 6519 | 4208 | -32.7% | -26.7% | -44.8% | 13.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcommander/bench/results/node-isolated.json node packages/vcommander/bench/compare.cjs
OUTPUT=packages/vcommander/bench/results/bun-isolated.json bun packages/vcommander/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcommander results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
