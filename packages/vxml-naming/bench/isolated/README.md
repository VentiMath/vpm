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

Recorded 2027-01-01T13:07:52.694Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| direct ASCII QName | 24 | 24 | 3.2% | 5% | 1.2% | 1.9% | unestablished at this precision |
| direct BMP QName | 40 | 45 | 13.3% | 11.6% | 13.4% | 2.4% | higher time in every pair, beyond control spread |
| factory plus first check | 58 | 60 | 2.1% | -2.5% | 3.2% | 2.3% | unestablished at this precision |
| cached QName vocabulary | 12 | 12 | 0.5% | 10.4% | -7.3% | 16.1% | unestablished at this precision |
| unique QName after cache cap | 90 | 90 | -2.9% | -4.5% | 0.3% | 3.6% | unestablished at this precision |
| diagnostic invalid local start | 72 | 39 | -45.4% | -45.4% | -45.2% | 4.7% | lower time in every pair, beyond control spread |
| sanitize valid ASCII name | 50 | 33 | -34.5% | -34.6% | -34.3% | 3.3% | lower time in every pair, beyond control spread |
| sanitize invalid ASCII name | 91 | 109 | 18.6% | 15% | 19.6% | 1.4% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T13:08:25.193Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| direct ASCII QName | 11 | 18 | 68.7% | 68.7% | 69.2% | 5.2% | higher time in every pair, beyond control spread |
| direct BMP QName | 14 | 21 | 45.3% | 45.3% | 46.7% | 0.2% | higher time in every pair, beyond control spread |
| factory plus first check | 61 | 53 | -12.8% | -13.2% | -11.3% | 0.7% | lower time in every pair, beyond control spread |
| cached QName vocabulary | 7 | 8 | 2.6% | -1.5% | 4.6% | 1.2% | unestablished at this precision |
| unique QName after cache cap | 81 | 82 | 1.4% | 1.4% | 1.7% | 2.7% | unestablished at this precision |
| diagnostic invalid local start | 37 | 38 | 3% | 5.8% | 3% | 1.4% | unestablished at this precision |
| sanitize valid ASCII name | 38 | 25 | -36.7% | -37.3% | -34.9% | 19.6% | lower time in every pair, beyond control spread |
| sanitize invalid ASCII name | 6 | 91 | 1488.7% | 1677.8% | 1286.7% | 27% | higher time in every pair, beyond control spread |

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
