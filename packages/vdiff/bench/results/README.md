# vdiff measurements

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

Recorded 2026-12-20T03:26:59.805Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| short problem wording | 3983 | 1718 | -56.2% | -56.7% | -56.2% | 2.4% | lower time in every pair, beyond control spread |
| contest statement with TeX | 5403 | 2673 | -50.6% | -50.6% | -50.5% | 0.6% | lower time in every pair, beyond control spread |
| long single-word correction | 236573 | 120564 | -49.4% | -49.5% | -48.6% | 0.7% | lower time in every pair, beyond control spread |
| unchanged problem | 2554 | 664 | -74% | -74% | -73.8% | 2.1% | lower time in every pair, beyond control spread |
| space-aware edit | 6827 | 3123 | -54.3% | -53.9% | -54.5% | 3.9% | lower time in every pair, beyond control spread |
| disjoint word replacement | 10841038 | 36099 | -99.7% | -99.7% | -99.7% | 2% | lower time in every pair, beyond control spread |
| section line replacement | 1931 | 691 | -64.4% | -64.8% | -64.1% | 5.7% | lower time in every pair, beyond control spread |
| 201-line section with one edit | 24354 | 10164 | -58% | -58.5% | -51.7% | 1.4% | lower time in every pair, beyond control spread |
| disjoint 300-line sections | 9247429 | 36934 | -99.6% | -99.6% | -99.6% | 0.3% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-20T03:31:33.410Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| short problem wording | 3194 | 1474 | -54.3% | -53.9% | -54.3% | 9.7% | lower time in every pair, beyond control spread |
| contest statement with TeX | 4678 | 2590 | -42.8% | -42.8% | -40.1% | 8.5% | lower time in every pair, beyond control spread |
| long single-word correction | 281435 | 123598 | -55.5% | -55.5% | -54.1% | 6.4% | lower time in every pair, beyond control spread |
| unchanged problem | 3199 | 625 | -80.4% | -78.9% | -81.4% | 16% | lower time in every pair, beyond control spread |
| space-aware edit | 3898 | 2713 | -30.8% | -30.1% | -30.8% | 4.2% | lower time in every pair, beyond control spread |
| disjoint word replacement | 14105859 | 40108 | -99.7% | -99.7% | -99.7% | 7.2% | lower time in every pair, beyond control spread |
| section line replacement | 956 | 679 | -27.9% | -27.9% | -28.2% | 13% | lower time in every pair, beyond control spread |
| 201-line section with one edit | 33940 | 10357 | -70.2% | -70.2% | -70.5% | 2.3% | lower time in every pair, beyond control spread |
| disjoint 300-line sections | 11818522 | 33384 | -99.7% | -99.8% | -99.7% | 19.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vdiff/bench/results/node-isolated.json node packages/vdiff/bench/compare.cjs
OUTPUT=packages/vdiff/bench/results/bun-isolated.json bun packages/vdiff/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vdiff results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
