# vmin-indent measurements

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

Recorded 2026-12-22T01:27:49.473Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Unindented link | 76 | 15 | -80.9% | -80.5% | -81.2% | 6.8% | lower time in every pair, beyond control spread |
| Matcher detail | 161 | 176 | 9.3% | 11.1% | 6.8% | 3.8% | higher time in every pair, beyond control spread |
| 96 indented lines | 2123 | 2201 | 3.7% | 6.5% | 0.2% | 2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T01:28:02.931Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Unindented link | 74 | 13 | -82.2% | -81.8% | -82.6% | 3.6% | lower time in every pair, beyond control spread |
| Matcher detail | 169 | 108 | -36.1% | -36.1% | -36.9% | 2.6% | lower time in every pair, beyond control spread |
| 96 indented lines | 2793 | 1335 | -52% | -52.6% | -51.3% | 6.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmin-indent/bench/results/node-isolated.json node packages/vmin-indent/bench/compare.cjs
OUTPUT=packages/vmin-indent/bench/results/bun-isolated.json bun packages/vmin-indent/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmin-indent results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
