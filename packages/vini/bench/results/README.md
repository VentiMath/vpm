# vini measurements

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

Recorded 2026-12-27T14:34:40.410Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Read AVD index | 2263 | 706 | -68.8% | -68.8% | -69% | 1.9% | lower time in every pair, beyond control spread |
| Read 139 device settings | 87813 | 27902 | -68.2% | -68.9% | -68% | 1.4% | lower time in every pair, beyond control spread |
| Write 139 device settings | 57773 | 36142 | -37.4% | -37.4% | -37.1% | 1.5% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T14:34:54.089Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Read AVD index | 2836 | 648 | -77% | -78.4% | -75.8% | 3.5% | lower time in every pair, beyond control spread |
| Read 139 device settings | 143251 | 34047 | -76.3% | -78.1% | -74.1% | 1.7% | lower time in every pair, beyond control spread |
| Write 139 device settings | 39408 | 20028 | -49.4% | -49% | -49.4% | 0.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vini/bench/results/node-isolated.json node packages/vini/bench/compare.cjs
OUTPUT=packages/vini/bench/results/bun-isolated.json bun packages/vini/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vini results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
