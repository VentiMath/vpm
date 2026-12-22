# vset-cookie-parser measurements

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

Recorded 2026-12-22T12:06:14.926Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Single response cookie | 319 | 25 | -92.2% | -77.1% | -92.3% | 1.6% | lower time in every pair, beyond control spread |
| Combined with expiry | 1187 | 152 | -87.1% | -81.7% | -87.4% | 0.4% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-22T12:06:33.849Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Single response cookie | 273 | 5 | -98.2% | -98.4% | -98% | 4.3% | lower time in every pair, beyond control spread |
| Combined with expiry | 981 | 97 | -90% | -90.5% | -89.8% | 0.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vset-cookie-parser/bench/results/node-isolated.json node packages/vset-cookie-parser/bench/compare.cjs
OUTPUT=packages/vset-cookie-parser/bench/results/bun-isolated.json bun packages/vset-cookie-parser/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vset-cookie-parser results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
