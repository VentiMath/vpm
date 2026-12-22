# vstrict-event-emitter measurements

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

Recorded 2026-12-22T12:10:16.392Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Dispatch request | 130 | 11 | -91.7% | -91.7% | -91.5% | 3.8% | lower time in every pair, beyond control spread |
| Subscribe once and deliver | 771 | 239 | -68.9% | -69.1% | -68.9% | 0.4% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-22T12:10:29.092Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Dispatch request | 122 | 2 | -98.4% | -98.4% | -98.4% | 16.9% | lower time in every pair, beyond control spread |
| Subscribe once and deliver | 708 | 154 | -78.7% | -78.7% | -78.5% | 14% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vstrict-event-emitter/bench/results/node-isolated.json node packages/vstrict-event-emitter/bench/compare.cjs
OUTPUT=packages/vstrict-event-emitter/bench/results/bun-isolated.json bun packages/vstrict-event-emitter/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vstrict-event-emitter results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
