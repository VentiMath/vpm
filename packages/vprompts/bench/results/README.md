# vprompts measurements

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

Recorded 2026-12-28T02:20:23.921Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Select device 2 of 8 | 49893 | 22872 | -54.4% | -54.4% | -54% | 1.3% | lower time in every pair, beyond control spread |
| Accept app ID | 27788 | 19465 | -28.9% | -30.3% | -27.6% | 2.3% | lower time in every pair, beyond control spread |
| Edit web directory | 32615 | 19876 | -38.4% | -37.1% | -39.3% | 4.7% | lower time in every pair, beyond control spread |
| Decline migration | 25265 | 19392 | -23.7% | -23.7% | -23.7% | 1.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-28T02:20:41.209Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Select device 2 of 8 | 16224 | 5047 | -69.1% | -69.9% | -68.4% | 4.7% | lower time in every pair, beyond control spread |
| Accept app ID | 8022 | 3843 | -53.4% | -53.4% | -52.3% | 1.4% | lower time in every pair, beyond control spread |
| Edit web directory | 14005 | 4830 | -64.3% | -64.3% | -66.2% | 3.3% | lower time in every pair, beyond control spread |
| Decline migration | 7520 | 4070 | -45.4% | -45.4% | -45.4% | 2.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprompts/bench/results/node-isolated.json node packages/vprompts/bench/compare.cjs
OUTPUT=packages/vprompts/bench/results/bun-isolated.json bun packages/vprompts/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprompts results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
