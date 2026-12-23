# vtesting-library-dom measurements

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

Recorded 2026-12-23T10:29:15.436Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Button by role and name | 1742383 | 1265496 | -27.5% | -14.1% | -32% | 3.6% | lower time in every pair, beyond control spread |
| Exact text | 152244 | 45029 | -69.7% | -67.8% | -70.5% | 1.8% | lower time in every pair, beyond control spread |
| Associated label | 61952 | 60493 | -3.4% | -3.9% | 3% | 3.6% | unestablished at this precision |
| Form change | 4511 | 4497 | 0.4% | 0.4% | 11.3% | 8.2% | unestablished at this precision |
| Scoped paper list | 374295 | 40278 | -89.3% | -89.4% | -87.3% | 4.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T10:29:44.421Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Button by role and name | 1047013 | 680594 | -34.4% | -42.2% | -28.5% | 3.5% | lower time in every pair, beyond control spread |
| Exact text | 85088 | 30290 | -65.3% | -70.5% | -60.8% | 1.4% | lower time in every pair, beyond control spread |
| Associated label | 45604 | 44289 | -4.3% | -17.7% | -4.3% | 16.5% | unestablished at this precision |
| Form change | 1478 | 1418 | -1.6% | -12.8% | 3.6% | 4.5% | unestablished at this precision |
| Scoped paper list | 227008 | 27173 | -88.2% | -88.2% | -88.1% | 14.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtesting-library-dom/bench/results/node-isolated.json node packages/vtesting-library-dom/bench/compare.cjs
OUTPUT=packages/vtesting-library-dom/bench/results/bun-isolated.json bun packages/vtesting-library-dom/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtesting-library-dom results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
