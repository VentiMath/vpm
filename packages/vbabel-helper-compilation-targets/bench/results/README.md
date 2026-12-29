# vbabel-helper-compilation-targets measurements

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

Recorded 2026-12-29T07:16:01.883Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Repeat production query | 1841 | 313 | -83% | -83.1% | -82.9% | 1.7% | lower time in every pair, beyond control spread |
| Repeat development query | 1078 | 389 | -64% | -63.8% | -64% | 2.2% | lower time in every pair, beyond control spread |
| Select transforms for production | 2095579 | 275160 | -86.7% | -86.9% | -86.7% | 4.3% | lower time in every pair, beyond control spread |
| Explain resource management | 17500 | 2938 | -82.6% | -84.3% | -81.3% | 3.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T07:16:20.157Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Repeat production query | 1127 | 175 | -84.5% | -84.8% | -84.1% | 1.1% | lower time in every pair, beyond control spread |
| Repeat development query | 551 | 184 | -66.4% | -67.4% | -65.4% | 2% | lower time in every pair, beyond control spread |
| Select transforms for production | 327087 | 192362 | -40.9% | -40.9% | -41.1% | 1.6% | lower time in every pair, beyond control spread |
| Explain resource management | 3208 | 2226 | -30.7% | -31.3% | -30.6% | 5.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helper-compilation-targets/bench/results/node-isolated.json node packages/vbabel-helper-compilation-targets/bench/compare.cjs
OUTPUT=packages/vbabel-helper-compilation-targets/bench/results/bun-isolated.json bun packages/vbabel-helper-compilation-targets/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helper-compilation-targets results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
