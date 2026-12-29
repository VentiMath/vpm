# vbabel-parser measurements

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

Recorded 2026-12-29T11:42:53.638Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CLI handlers | 39966 | 58051 | 45.4% | 38.2% | 54.2% | 5.9% | higher time in every pair, beyond control spread |
| Typed document writes | 58775 | 75513 | 27.6% | 30.4% | 26.7% | 13.1% | higher time in every pair, beyond control spread |
| JSX with nested callbacks | 9712 | 11438 | 16.4% | 15.8% | 16.4% | 1.5% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T11:43:07.003Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CLI handlers | 49173 | 60651 | 25.7% | 20.3% | 25.7% | 3.9% | higher time in every pair, beyond control spread |
| Typed document writes | 93921 | 85156 | -9.9% | 11.5% | -9.9% | 18.9% | unestablished at this precision |
| JSX with nested callbacks | 15467 | 13352 | -14.5% | -16.7% | -7.4% | 11.9% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-parser/bench/results/node-isolated.json node packages/vbabel-parser/bench/compare.cjs
OUTPUT=packages/vbabel-parser/bench/results/bun-isolated.json bun packages/vbabel-parser/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-parser results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
