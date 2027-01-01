# vretry measurements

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

Recorded 2027-01-01T12:31:41.865Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| default ten-delay schedule | 274 | 109 | -60.1% | -59.4% | -60.5% | 6.6% | lower time in every pair, beyond control spread |
| capped five-delay schedule | 205 | 163 | -20.4% | -20.4% | -21.6% | 4.9% | lower time in every pair, beyond control spread |
| configured operation creation | 377 | 265 | -29.3% | -29.3% | -29.9% | 3.8% | lower time in every pair, beyond control spread |
| reset reusable operation | 17 | 32 | 91.2% | 96.1% | 87.5% | 11.3% | higher time in every pair, beyond control spread |
| count 32 error messages | 474 | 778 | 63.8% | 58.7% | 75.8% | 1.2% | higher time in every pair, beyond control spread |
| wrap one callback method | 38 | 586 | 1451.1% | 1451.1% | 1438.7% | 5.1% | higher time in every pair, beyond control spread |
| wrapped successful call | 539 | 409 | -24.5% | -24.8% | -24.4% | 1.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T12:32:26.090Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| default ten-delay schedule | 273 | 43 | -79.6% | -62.8% | -90% | 49.8% | lower time in every pair, beyond control spread |
| capped five-delay schedule | 277 | 44 | -80.7% | -78.5% | -84% | 15.3% | lower time in every pair, beyond control spread |
| configured operation creation | 463 | 237 | -54.9% | -36.5% | -59.9% | 86.9% | unestablished at this precision |
| reset reusable operation | 14 | 31 | 119.2% | 114.3% | 119.2% | 49.6% | unestablished at this precision |
| count 32 error messages | 240 | 1081 | 358.3% | 358.3% | 326.9% | 19.6% | higher time in every pair, beyond control spread |
| wrap one callback method | 47 | 496 | 1157.2% | 1255.6% | 900.3% | 141.7% | higher time in every pair, beyond control spread |
| wrapped successful call | 436 | 570 | 7.2% | 22.6% | 7.2% | 83.7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vretry/bench/isolated/node-isolated.json node packages/vretry/bench/compare.cjs
OUTPUT=packages/vretry/bench/isolated/bun-isolated.json bun packages/vretry/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vretry isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
