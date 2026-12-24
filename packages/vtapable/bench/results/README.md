# vtapable measurements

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

Recorded 2026-12-24T08:26:08.492Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register four resolver taps | 189 | 220 | 14.4% | 11.7% | 16.2% | 6.5% | higher time in every pair, beyond control spread |
| Resolve step | 6 | 7 | 7.6% | 25.4% | -7.4% | 16.6% | unestablished at this precision |
| Bail on third callback | 17 | 43 | 153.2% | 154.6% | 152.6% | 7.5% | higher time in every pair, beyond control spread |
| Async series result | 139 | 201 | 43.9% | 43.9% | 45.5% | 9.9% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T08:26:24.063Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register four resolver taps | 260 | 176 | -35.1% | -31.9% | -37.6% | 3.4% | lower time in every pair, beyond control spread |
| Resolve step | 5 | 5 | -2.3% | 3.4% | -3.3% | 0.8% | unestablished at this precision |
| Bail on third callback | 40 | 61 | 46.1% | 34.7% | 51.5% | 15% | higher time in every pair, beyond control spread |
| Async series result | 135 | 275 | 103.8% | 87.9% | 104.8% | 1.6% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtapable/bench/results/node-isolated.json node packages/vtapable/bench/compare.cjs
OUTPUT=packages/vtapable/bench/results/bun-isolated.json bun packages/vtapable/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtapable results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
