# vzod measurements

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

Recorded 2026-12-29T23:50:29.809Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| validate a CLI callback | 26 | 36 | 40.4% | 27.6% | 48.4% | 62.4% | unestablished at this precision |
| construct twenty-field form schema | 72764 | 4654 | -93.7% | -92.2% | -94.3% | 42.4% | lower time in every pair, beyond control spread |
| valid twenty-field form | 649 | 1423 | 124.8% | 88.3% | 159.6% | 21.2% | higher time in every pair, beyond control spread |
| invalid twenty-field form | 2168 | 1767 | -19.6% | -13.8% | -26.6% | 45% | unestablished at this precision |
| recursive presentation document | 4088 | 13362 | 216.1% | 216.1% | 225.7% | 24.7% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-29T23:50:55.864Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| validate a CLI callback | 36 | 90 | 179.5% | 146.8% | 198.9% | 36.2% | higher time in every pair, beyond control spread |
| construct twenty-field form schema | 45151 | 5952 | -87.2% | -88.7% | -86.3% | 41.3% | lower time in every pair, beyond control spread |
| valid twenty-field form | 779 | 1187 | 56.9% | 44% | 66.8% | 73.5% | unestablished at this precision |
| invalid twenty-field form | 1652 | 2185 | 37.9% | 45.2% | 34.2% | 31.1% | unestablished at this precision |
| recursive presentation document | 5208 | 18888 | 243.4% | 223.1% | 243.4% | 33.7% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/run.cjs:

```sh
OUTPUT=packages/vzod/bench/results/node-isolated.json node packages/vzod/bench/run.cjs
OUTPUT=packages/vzod/bench/results/bun-isolated.json bun packages/vzod/bench/run.cjs
node scripts/render-bench-report.cjs packages/vzod results run.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
