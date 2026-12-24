# vslice-ansi measurements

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

Recorded 2026-12-24T21:51:54.870Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Ionic fill padding vs 4.0.0 | 3276 | 49 | -98.5% | -98.6% | -98.5% | 1.2% | lower time in every pair, beyond control spread |
| Clip a colored platform name | 2437 | 538 | -77.9% | -77.4% | -78.7% | 0.6% | lower time in every pair, beyond control spread |
| Clip a combined and wide label | 8971 | 4666 | -46.4% | -59.9% | -31.9% | 12.6% | lower time in every pair, beyond control spread |
| Retain an active terminal link | 3257 | 582 | -82.2% | -82.8% | -82.2% | 4.2% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T21:52:26.057Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Ionic fill padding vs 4.0.0 | 1588 | 31 | -98.1% | -98.1% | -97.8% | 6.3% | lower time in every pair, beyond control spread |
| Clip a colored platform name | 1632 | 447 | -72.6% | -72.6% | -70.7% | 6.2% | lower time in every pair, beyond control spread |
| Clip a combined and wide label | 6549 | 2889 | -55.2% | -55.9% | -55.2% | 19.9% | lower time in every pair, beyond control spread |
| Retain an active terminal link | 2523 | 839 | -65.7% | -62.1% | -69.4% | 7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vslice-ansi/bench/results/node-isolated.json node packages/vslice-ansi/bench/compare.cjs
OUTPUT=packages/vslice-ansi/bench/results/bun-isolated.json bun packages/vslice-ansi/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vslice-ansi results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
