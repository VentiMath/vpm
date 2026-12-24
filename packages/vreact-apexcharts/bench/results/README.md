# vreact-apexcharts measurements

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

Recorded 2026-12-24T06:59:09.874Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent rerender | 3188 | 2943 | -7.7% | -6.5% | -18.1% | 3.1% | lower time in every pair, beyond control spread |
| Cloned series | 18371 | 9668 | -47.8% | -46.7% | -48.2% | 49.6% | unestablished at this precision |
| Learner change | 4767 | 8040 | 67.4% | 72.5% | 39.4% | 18.3% | unestablished at this precision |
| Theme update | 5569 | 4658 | -14.6% | -2.4% | -35.5% | 23.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-24T06:59:35.079Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent rerender | 1950 | 1960 | -2.4% | -8.3% | 126.4% | 4.3% | unestablished at this precision |
| Cloned series | 15685 | 5082 | -69.2% | -69.2% | -74.6% | 6.3% | lower time in every pair, beyond control spread |
| Learner change | 4710 | 4161 | -6.5% | -2.9% | -13.3% | 19.2% | unestablished at this precision |
| Theme update | 4048 | 3640 | -5.8% | -7.8% | 12.2% | 13.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vreact-apexcharts/bench/results/node-isolated.json node packages/vreact-apexcharts/bench/compare.cjs
OUTPUT=packages/vreact-apexcharts/bench/results/bun-isolated.json bun packages/vreact-apexcharts/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vreact-apexcharts results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
