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

Recorded 2027-01-01T06:17:49.870Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent rerender | 3207 | 2936 | -8.4% | -5.2% | -10% | 1.5% | lower time in every pair, beyond control spread |
| Cloned series | 18486 | 10439 | -43.8% | -36.4% | -54.6% | 5.7% | lower time in every pair, beyond control spread |
| Learner change | 4797 | 8293 | 76.4% | 76.4% | 38.1% | 10.8% | unestablished at this precision |
| Theme update | 5027 | 4692 | -4% | -1.5% | -19.9% | 31.1% | unestablished at this precision |
| Family learner with sparse targets | 4589 | 5600 | 22.1% | 23.7% | 14.2% | 35.2% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T06:18:16.112Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent rerender | 1813 | 1706 | -5.2% | -9.2% | -4.5% | 1.7% | lower time in every pair, beyond control spread |
| Cloned series | 15166 | 4981 | -68.3% | -75.3% | -66.5% | 4.8% | lower time in every pair, beyond control spread |
| Learner change | 4566 | 3895 | -17.9% | -24.4% | 22.9% | 9.1% | unestablished at this precision |
| Theme update | 3499 | 3131 | -15.2% | -11.1% | -16.5% | 12.7% | unestablished at this precision |
| Family learner with sparse targets | 4935 | 3191 | -33.9% | -33.9% | -33.7% | 44.3% | unestablished at this precision |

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
