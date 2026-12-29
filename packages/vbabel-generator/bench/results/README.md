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

Recorded 2026-12-29T07:34:18.597Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CLI handlers | 26466 | 13326 | -49.6% | -50.1% | -48.1% | 0.8% | lower time in every pair, beyond control spread |
| Typed document writes with map | 80141 | 65407 | -17.6% | -15.1% | -21.4% | 1.8% | lower time in every pair, beyond control spread |
| JSX with nested callbacks | 5491 | 4328 | -21.4% | -19.9% | -22.4% | 3.3% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T07:34:32.210Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CLI handlers | 21139 | 7227 | -65.7% | -65.8% | -65.6% | 3.3% | lower time in every pair, beyond control spread |
| Typed document writes with map | 59138 | 43914 | -27.4% | -27.4% | -26.6% | 6.6% | lower time in every pair, beyond control spread |
| JSX with nested callbacks | 4162 | 2035 | -50.6% | -51.3% | -50.6% | 9.3% | lower time in every pair, beyond control spread |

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
