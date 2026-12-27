# vsplit2 measurements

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

Recorded 2026-12-27T14:40:04.302Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ADB failure, no final LF | 1087 | 995 | -7.9% | -6.8% | -8.8% | 5.1% | lower time in every pair, beyond control spread |
| Emulator, 17-byte writes | 3284 | 2431 | -25.7% | -25.8% | -25.5% | 2.8% | lower time in every pair, beyond control spread |
| Emulator, 128-line burst | 10330 | 9361 | -10.5% | -9.1% | -10.9% | 1.3% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T14:40:15.909Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ADB failure, no final LF | 895 | 808 | -10% | -10% | -9.8% | 1.2% | lower time in every pair, beyond control spread |
| Emulator, 17-byte writes | 2986 | 2272 | -23.8% | -23.3% | -26.2% | 1.3% | lower time in every pair, beyond control spread |
| Emulator, 128-line burst | 9202 | 7909 | -14% | -13.1% | -15.3% | 3.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vsplit2/bench/results/node-isolated.json node packages/vsplit2/bench/compare.cjs
OUTPUT=packages/vsplit2/bench/results/bun-isolated.json bun packages/vsplit2/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vsplit2 results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
