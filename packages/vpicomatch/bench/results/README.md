# vpicomatch measurements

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

Recorded 2027-01-01T08:19:18.910Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Rollup SVG filter | 3215 | 1423 | -54% | -55.9% | -46.5% | 9.8% | lower time in every pair, beyond control spread |
| Source extensions | 1115 | 410 | -63.4% | -63.4% | -63.4% | 3.8% | lower time in every pair, beyond control spread |
| Vite file exclusions | 3875 | 2398 | -38.1% | -37.6% | -38.8% | 2.2% | lower time in every pair, beyond control spread |
| Directory scan parts | 232 | 238 | 2.5% | 2.5% | 2.4% | 4% | unestablished at this precision |
| Nested glob | 781 | 760 | -2.2% | 19.8% | -3.4% | 0.3% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T08:19:39.958Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Rollup SVG filter | 1079 | 954 | -12.7% | -13.8% | -9.6% | 2.4% | lower time in every pair, beyond control spread |
| Source extensions | 1313 | 337 | -74.3% | -74.3% | -74.3% | 0.8% | lower time in every pair, beyond control spread |
| Vite file exclusions | 8087 | 1861 | -77.1% | -77.5% | -76.7% | 1.1% | lower time in every pair, beyond control spread |
| Directory scan parts | 241 | 180 | -23.9% | -25.3% | -23.9% | 2% | lower time in every pair, beyond control spread |
| Nested glob | 706 | 615 | -14.3% | -11.7% | -15.2% | 2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpicomatch/bench/results/node-isolated.json node packages/vpicomatch/bench/compare.cjs
OUTPUT=packages/vpicomatch/bench/results/bun-isolated.json bun packages/vpicomatch/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpicomatch results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
