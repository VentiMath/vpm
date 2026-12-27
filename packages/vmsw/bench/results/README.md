# vmsw measurements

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

Recorded 2026-12-27T08:53:00.706Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Read a named record with query | 32203 | 9128 | -72.3% | -73% | -70.1% | 4.4% | lower time in every pair, beyond control spread |
| Update a named record with JSON | 35951 | 10204 | -69.6% | -75.4% | -65.6% | 36% | lower time in every pair, beyond control spread |
| Create JSON response with custom header | 5191 | 3304 | -34.5% | -38.6% | -27.1% | 17.8% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-27T08:53:15.373Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Read a named record with query | 11031 | 2098 | -81% | -83.3% | -81% | 5.5% | lower time in every pair, beyond control spread |
| Update a named record with JSON | 12355 | 2418 | -80.3% | -77.4% | -80.3% | 13.3% | lower time in every pair, beyond control spread |
| Create JSON response with custom header | 995 | 729 | -26.7% | -21.3% | -30% | 4.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmsw/bench/results/node-isolated.json node packages/vmsw/bench/compare.cjs
OUTPUT=packages/vmsw/bench/results/bun-isolated.json bun packages/vmsw/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmsw results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
