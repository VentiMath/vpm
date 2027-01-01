# vxml-naming measurements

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

Recorded 2027-01-01T19:32:47.158Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| direct ASCII QName | 24 | 24 | 1.2% | 2.9% | -0.6% | 5.6% | unestablished at this precision |
| direct BMP QName | 39 | 44 | 11.9% | 10.5% | 13.8% | 2.5% | higher time in every pair, beyond control spread |
| factory plus first check | 58 | 58 | 0.6% | 0.6% | 1.7% | 0.3% | unestablished at this precision |
| cached QName vocabulary | 12 | 12 | 1.5% | 1.5% | -1.8% | 5.9% | unestablished at this precision |
| unique QName after cache cap | 89 | 85 | -4.9% | -4.4% | -4.9% | 8.4% | unestablished at this precision |
| diagnostic invalid local start | 71 | 38 | -46.1% | -45.5% | -46.2% | 1.8% | lower time in every pair, beyond control spread |
| sanitize valid ASCII name | 49 | 32 | -34.7% | -33.7% | -36.6% | 4.7% | lower time in every pair, beyond control spread |
| sanitize invalid ASCII name | 90 | 105 | 16.8% | 16.5% | 16.8% | 3.2% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T19:33:19.304Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| direct ASCII QName | 11 | 18 | 67.8% | 66.9% | 70.5% | 1.5% | higher time in every pair, beyond control spread |
| direct BMP QName | 15 | 21 | 43.6% | 43.6% | 45.6% | 2.5% | higher time in every pair, beyond control spread |
| factory plus first check | 62 | 54 | -11.4% | -11.4% | -9.6% | 3.8% | lower time in every pair, beyond control spread |
| cached QName vocabulary | 8 | 8 | 6.7% | 3.2% | 10% | 3.5% | unestablished at this precision |
| unique QName after cache cap | 82 | 83 | -0.3% | -0.3% | 0.5% | 1.3% | unestablished at this precision |
| diagnostic invalid local start | 37 | 39 | 4.3% | 10.6% | -0.5% | 3.8% | unestablished at this precision |
| sanitize valid ASCII name | 39 | 24 | -38.2% | -36.9% | -40.9% | 3.5% | lower time in every pair, beyond control spread |
| sanitize invalid ASCII name | 6 | 89 | 1440.2% | 1656.9% | 1189.9% | 33.7% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vxml-naming/bench/isolated/node-isolated.json node packages/vxml-naming/bench/compare.cjs
OUTPUT=packages/vxml-naming/bench/isolated/bun-isolated.json bun packages/vxml-naming/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vxml-naming isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
