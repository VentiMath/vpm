# vbabel-generator measurements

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

Recorded 2026-12-29T08:27:57.587Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CLI handlers | 27409 | 13819 | -50.6% | -53.5% | -46.8% | 0.9% | lower time in every pair, beyond control spread |
| Typed document writes with map | 79895 | 72248 | -8.6% | -20.7% | 5.5% | 10.7% | unestablished at this precision |
| JSX with nested callbacks | 5385 | 4793 | -12.6% | -13.9% | -7% | 3.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T08:28:11.188Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CLI handlers | 22400 | 7522 | -67.4% | -66.4% | -67.6% | 1.1% | lower time in every pair, beyond control spread |
| Typed document writes with map | 62504 | 46014 | -26.3% | -24.1% | -27.6% | 3.8% | lower time in every pair, beyond control spread |
| JSX with nested callbacks | 4310 | 2014 | -53.2% | -50.7% | -54% | 2.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-generator/bench/results/node-isolated.json node packages/vbabel-generator/bench/compare.cjs
OUTPUT=packages/vbabel-generator/bench/results/bun-isolated.json bun packages/vbabel-generator/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-generator results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
