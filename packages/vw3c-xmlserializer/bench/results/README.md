# vw3c-xmlserializer measurements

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

Recorded 2026-12-22T11:16:34.361Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Inline VLX power | 43242 | 12218 | -71.7% | -71.3% | -71.9% | 55.1% | lower time in every pair, beyond control spread |
| Display VLX sum | 96127 | 25936 | -72.7% | -74.6% | -72.7% | 11.3% | lower time in every pair, beyond control spread |
| Strict VLX fraction | 91919 | 28572 | -68.9% | -69% | -68.9% | 3.5% | lower time in every pair, beyond control spread |
| jsdom SVG round trip | 672318 | 582972 | -6.4% | -12.8% | -5.5% | 4.4% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T11:16:56.047Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Inline VLX power | 20014 | 5367 | -73.7% | -72.2% | -74.4% | 7.8% | lower time in every pair, beyond control spread |
| Display VLX sum | 46578 | 13150 | -72.5% | -69.2% | -73.7% | 17.6% | lower time in every pair, beyond control spread |
| Strict VLX fraction | 45674 | 21661 | -53.3% | -50.9% | -54.5% | 29% | lower time in every pair, beyond control spread |
| jsdom SVG round trip | 335149 | 299114 | -5.8% | -13.6% | 5.6% | 11.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vw3c-xmlserializer/bench/results/node-isolated.json node packages/vw3c-xmlserializer/bench/compare.cjs
OUTPUT=packages/vw3c-xmlserializer/bench/results/bun-isolated.json bun packages/vw3c-xmlserializer/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vw3c-xmlserializer results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
