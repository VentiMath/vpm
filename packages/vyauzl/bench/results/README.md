# vyauzl measurements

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

Recorded 2026-12-27T17:50:54.646Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 128 entries in memory | 3540005 | 113811 | -96.8% | -96.8% | -96.8% | 4.9% | lower time in every pair, beyond control spread |
| APK manifest from disk | 306510 | 156163 | -49.5% | -49.6% | -45.5% | 3.4% | lower time in every pair, beyond control spread |
| 128 KiB IPA item in memory | 167687 | 109102 | -34.5% | -33.6% | -34.9% | 8.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T17:51:06.962Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 128 entries in memory | 195560 | 73857 | -62.3% | -63.2% | -61.5% | 25.1% | lower time in every pair, beyond control spread |
| APK manifest from disk | 405936 | 170934 | -56.7% | -58.2% | -56% | 27.7% | lower time in every pair, beyond control spread |
| 128 KiB IPA item in memory | 163799 | 121629 | -26.2% | -27.3% | -25.2% | 4.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vyauzl/bench/results/node-isolated.json node packages/vyauzl/bench/compare.cjs
OUTPUT=packages/vyauzl/bench/results/bun-isolated.json bun packages/vyauzl/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vyauzl results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
