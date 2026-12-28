# vbabel-helper-annotate-as-pure measurements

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

Recorded 2026-12-28T08:02:21.718Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| New expression | 22 | 9 | -61% | -59.7% | -62.3% | 49.3% | lower time in every pair, beyond control spread |
| Call with an existing comment | 114 | 32 | -71.9% | -70.3% | -72.2% | 3.5% | lower time in every pair, beyond control spread |
| Already annotated path | 37 | 36 | -2.6% | 0.9% | -5.1% | 14.9% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T08:02:35.315Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| New expression | 9 | 9 | -16.6% | -16.6% | -3.5% | 10.2% | unestablished at this precision |
| Call with an existing comment | 66 | 32 | -48.9% | -47.6% | -48.9% | 30% | lower time in every pair, beyond control spread |
| Already annotated path | 32 | 18 | -39.5% | -18.1% | -47.3% | 17.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helper-annotate-as-pure/bench/results/node-isolated.json node packages/vbabel-helper-annotate-as-pure/bench/compare.cjs
OUTPUT=packages/vbabel-helper-annotate-as-pure/bench/results/bun-isolated.json bun packages/vbabel-helper-annotate-as-pure/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helper-annotate-as-pure results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
