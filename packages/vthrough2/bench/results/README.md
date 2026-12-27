# vthrough2 measurements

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

Recorded 2026-12-27T14:47:04.114Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ADB install failure | 807 | 661 | -18.3% | -20% | -18.3% | 1.9% | lower time in every pair, beyond control spread |
| Emulator startup | 2410 | 1766 | -26.5% | -27.3% | -21.9% | 1.9% | lower time in every pair, beyond control spread |
| Verbose output, 128 lines | 32710 | 22144 | -32.7% | -30.5% | -32.7% | 0.4% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T14:47:16.405Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ADB install failure | 781 | 741 | -4.6% | -1.4% | -7.9% | 1.6% | unestablished at this precision |
| Emulator startup | 2377 | 2103 | -11.8% | -19.9% | -11% | 1% | lower time in every pair, beyond control spread |
| Verbose output, 128 lines | 37346 | 34844 | -7.4% | -8.5% | -4.7% | 2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vthrough2/bench/results/node-isolated.json node packages/vthrough2/bench/compare.cjs
OUTPUT=packages/vthrough2/bench/results/bun-isolated.json bun packages/vthrough2/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vthrough2 results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
