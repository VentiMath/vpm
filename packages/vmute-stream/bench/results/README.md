# vmute-stream measurements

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

Recorded 2026-12-25T00:21:40.842Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Inquirer output setup and end | 99 | 103 | 5.4% | 16.7% | -6.6% | 28.9% | unestablished at this precision |
| Suppress a line of echo | 7 | 7 | 2.5% | 17.4% | -12.7% | 17% | unestablished at this precision |
| Redraw and mute again | 20 | 14 | -27.6% | -26.2% | -30.9% | 4.6% | lower time in every pair, beyond control spread |
| Optional masking of changing input | 141 | 65 | -54.3% | -55.3% | -54.3% | 2.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-25T00:21:55.758Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Inquirer output setup and end | 36 | 34 | -4.1% | -4.6% | -2.5% | 17.8% | unestablished at this precision |
| Suppress a line of echo | 7 | 7 | 2.7% | 2.3% | 3.7% | 1.3% | higher time in every pair, beyond control spread |
| Redraw and mute again | 4 | 4 | 7% | 6.8% | 7.1% | 1.3% | higher time in every pair, beyond control spread |
| Optional masking of changing input | 110 | 36 | -66.6% | -66.8% | -66.5% | 5.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmute-stream/bench/results/node-isolated.json node packages/vmute-stream/bench/compare.cjs
OUTPUT=packages/vmute-stream/bench/results/bun-isolated.json bun packages/vmute-stream/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmute-stream results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
