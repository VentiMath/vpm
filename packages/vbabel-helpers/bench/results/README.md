# vbabel-helpers measurements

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

Recorded 2026-12-29T08:25:09.337Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Public field | 41366 | 14870 | -63.3% | -63.3% | -64% | 4.9% | lower time in every pair, beyond control spread |
| Private fields | 23234 | 12836 | -45.2% | -45.2% | -37.3% | 5.9% | lower time in every pair, beyond control spread |
| Module imports | 31697 | 16007 | -51.3% | -51.3% | -49.8% | 15.3% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T08:25:23.313Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Public field | 23678 | 10552 | -55.3% | -55.2% | -55.3% | 42.1% | unestablished at this precision |
| Private fields | 14107 | 9925 | -25.1% | -22.9% | -29.9% | 26.3% | unestablished at this precision |
| Module imports | 16703 | 9269 | -42.6% | -43.8% | -39.5% | 23.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helpers/bench/results/node-isolated.json node packages/vbabel-helpers/bench/compare.cjs
OUTPUT=packages/vbabel-helpers/bench/results/bun-isolated.json bun packages/vbabel-helpers/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helpers results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
