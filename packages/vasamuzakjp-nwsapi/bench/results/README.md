# vasamuzakjp-nwsapi measurements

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

Recorded 2026-12-23T08:54:42.520Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calendar style match | 312 | 249 | -19.4% | -17.1% | -21.9% | 5.6% | lower time in every pair, beyond control spread |
| Unrelated style | 163 | 125 | -23.3% | -20.7% | -26.7% | 3.5% | lower time in every pair, beyond control spread |
| Closest day | 357 | 229 | -35.8% | -35.2% | -37% | 2.7% | lower time in every pair, beyond control spread |
| Toolbar buttons | 67541 | 47343 | -29.7% | -30.8% | -27.6% | 3.5% | lower time in every pair, beyond control spread |
| Table math | 6736 | 8116 | 21.4% | 21.4% | 20.6% | 2.2% | higher time in every pair, beyond control spread |
| Calendar cells | 7611 | 7232 | -4.6% | -4.6% | -4.6% | 4% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-23T08:55:09.369Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calendar style match | 154 | 118 | -23.7% | -23.3% | -23.9% | 3.1% | lower time in every pair, beyond control spread |
| Unrelated style | 75 | 57 | -21.2% | -21.2% | -19% | 6.3% | lower time in every pair, beyond control spread |
| Closest day | 169 | 118 | -30% | -27.4% | -31.6% | 6.2% | lower time in every pair, beyond control spread |
| Toolbar buttons | 59709 | 25229 | -58.4% | -58% | -58.6% | 6.7% | lower time in every pair, beyond control spread |
| Table math | 3509 | 2390 | -32.2% | -35.4% | -30.5% | 21.6% | lower time in every pair, beyond control spread |
| Calendar cells | 9972 | 3718 | -62.6% | -64.6% | -61.6% | 9.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vasamuzakjp-nwsapi/bench/results/node-isolated.json node packages/vasamuzakjp-nwsapi/bench/compare.cjs
OUTPUT=packages/vasamuzakjp-nwsapi/bench/results/bun-isolated.json bun packages/vasamuzakjp-nwsapi/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vasamuzakjp-nwsapi results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
