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

Recorded 2027-01-01T06:07:08.296Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent rerender | 3099 | 2822 | -7.6% | -8.2% | -7.6% | 5.7% | unestablished at this precision |
| Cloned series | 17692 | 9499 | -46.3% | -47.1% | -45.6% | 0.9% | lower time in every pair, beyond control spread |
| Learner change | 4418 | 7038 | 59.9% | 59.9% | 60.1% | 3.5% | higher time in every pair, beyond control spread |
| Theme update | 4700 | 4431 | -5.4% | -5.9% | -5.4% | 2.2% | lower time in every pair, beyond control spread |
| Family learner with sparse targets | 4493 | 5308 | 15.3% | -18.1% | 17.3% | 1.9% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T06:07:33.431Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent rerender | 1797 | 1724 | -4% | -4.8% | -3.3% | 1.9% | lower time in every pair, beyond control spread |
| Cloned series | 14819 | 4672 | -68.5% | -68.5% | -68.4% | 2.3% | lower time in every pair, beyond control spread |
| Learner change | 4483 | 3734 | -16% | -17.8% | -15.3% | 3.4% | lower time in every pair, beyond control spread |
| Theme update | 3438 | 2860 | -15.6% | -15.6% | -15.1% | 3.1% | lower time in every pair, beyond control spread |
| Family learner with sparse targets | 5202 | 3593 | -30.3% | -55.3% | -23.2% | 3.4% | lower time in every pair, beyond control spread |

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
