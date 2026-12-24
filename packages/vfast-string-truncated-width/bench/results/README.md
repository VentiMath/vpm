# vfast-string-truncated-width measurements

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

Recorded 2026-12-24T19:08:44.608Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Plain component labels | 288 | 114 | -60.7% | -60.9% | -60.7% | 9.1% | lower time in every pair, beyond control spread |
| Styled prompt lines | 4140 | 1571 | -62% | -65.4% | -62% | 3.4% | lower time in every pair, beyond control spread |
| Mixed scripts and emoji | 1073 | 826 | -22.8% | -22.4% | -22.8% | 2.8% | lower time in every pair, beyond control spread |
| Prefix with ellipsis | 1436 | 759 | -46.5% | -46.5% | -48% | 0.4% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T19:09:02.574Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Plain component labels | 432 | 67 | -84.6% | -84.7% | -84.6% | 10% | lower time in every pair, beyond control spread |
| Styled prompt lines | 3334 | 1032 | -68.9% | -69% | -68.8% | 1.7% | lower time in every pair, beyond control spread |
| Mixed scripts and emoji | 841 | 598 | -30.4% | -30.9% | -18.2% | 0.7% | lower time in every pair, beyond control spread |
| Prefix with ellipsis | 1353 | 723 | -47.4% | -47.8% | -45.6% | 4.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfast-string-truncated-width/bench/results/node-isolated.json node packages/vfast-string-truncated-width/bench/compare.cjs
OUTPUT=packages/vfast-string-truncated-width/bench/results/bun-isolated.json bun packages/vfast-string-truncated-width/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfast-string-truncated-width results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
