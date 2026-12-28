# vopen measurements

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

Recorded 2026-12-28T02:24:05.488Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Xcode workspace | 232 | 343 | 46.2% | 46.2% | 46.3% | 0.6% | higher time in every pair, beyond control spread |
| Android Studio bundle | 261 | 358 | 36% | 35.8% | 36.9% | 2.2% | higher time in every pair, beyond control spread |
| Android Studio executable | 260 | 348 | 34.2% | 33.5% | 34.3% | 1.9% | higher time in every pair, beyond control spread |
| Default browser | 234 | 352 | 50.1% | 48.7% | 50.7% | 0.7% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-28T02:24:22.034Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Xcode workspace | 218 | 218 | -0.5% | -4.1% | 136.1% | 5.1% | unestablished at this precision |
| Android Studio bundle | 243 | 235 | -3.2% | -3.2% | 73.4% | 3.4% | unestablished at this precision |
| Android Studio executable | 248 | 236 | -4.6% | 33% | -6% | 4.9% | unestablished at this precision |
| Default browser | 226 | 241 | 7.6% | 147.1% | 7.6% | 7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vopen/bench/results/node-isolated.json node packages/vopen/bench/compare.cjs
OUTPUT=packages/vopen/bench/results/bun-isolated.json bun packages/vopen/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vopen results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
