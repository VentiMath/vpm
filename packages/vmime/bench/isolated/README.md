# vmime measurements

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

Recorded 2027-01-01T13:21:26.192Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| bare extension | 78 | 14 | -81.6% | -83.1% | -78.8% | 16.9% | lower time in every pair, beyond control spread |
| Storage object | 143 | 41 | -71.4% | -71.4% | -70.7% | 7.3% | lower time in every pair, beyond control spread |
| Windows path | 140 | 39 | -72.3% | -72.3% | -71.8% | 8.5% | lower time in every pair, beyond control spread |
| long object path | 592 | 44 | -92.6% | -92.6% | -92.5% | 1.7% | lower time in every pair, beyond control spread |
| unknown extension | 202 | 94 | -54.6% | -55.1% | -54% | 6.8% | lower time in every pair, beyond control spread |
| extensionless path | 82 | 14 | -83% | -82.7% | -83.1% | 1% | lower time in every pair, beyond control spread |
| reverse plain | 62 | 33 | -46.3% | -46.8% | -46.3% | 5.3% | lower time in every pair, beyond control spread |
| reverse parameters | 82 | 57 | -28.7% | -31.9% | -28.7% | 17.2% | lower time in every pair, beyond control spread |
| all extensions copy | 97 | 74 | -24.5% | -24.5% | -18.8% | 1.9% | lower time in every pair, beyond control spread |
| custom constructor | 998 | 348 | -63.2% | -58.5% | -70.9% | 4% | lower time in every pair, beyond control spread |
| custom redefine | 203 | 146 | -28.7% | -28.7% | -29.8% | 8.9% | lower time in every pair, beyond control spread |
| full table construction | 328222 | 408709 | 24.3% | 23.3% | 26.5% | 7.4% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T13:22:18.796Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| bare extension | 37 | 3 | -91.2% | -91.1% | -91.4% | 1.1% | lower time in every pair, beyond control spread |
| Storage object | 149 | 63 | -57.6% | -62.2% | -54.3% | 19.5% | lower time in every pair, beyond control spread |
| Windows path | 147 | 60 | -59% | -62.8% | -55.8% | 17% | lower time in every pair, beyond control spread |
| long object path | 612 | 60 | -90.1% | -90.3% | -90% | 6.5% | lower time in every pair, beyond control spread |
| unknown extension | 161 | 67 | -58.2% | -60.9% | -56.3% | 2.9% | lower time in every pair, beyond control spread |
| extensionless path | 80 | 7 | -90.7% | -90.5% | -90.9% | 2.9% | lower time in every pair, beyond control spread |
| reverse plain | 25 | 15 | -42.3% | -41.5% | -42.9% | 56.3% | unestablished at this precision |
| reverse parameters | 70 | 66 | -5.5% | -1.9% | -10.2% | 5.1% | unestablished at this precision |
| all extensions copy | 65 | 84 | 30.5% | 29.5% | 30.5% | 8.3% | higher time in every pair, beyond control spread |
| custom constructor | 657 | 264 | -59.5% | -60.3% | -56.8% | 18.8% | lower time in every pair, beyond control spread |
| custom redefine | 108 | 97 | -7% | -6.9% | -9.4% | 13.7% | unestablished at this precision |
| full table construction | 228965 | 209893 | -8.3% | -11.1% | -4.7% | 1.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmime/bench/isolated/node-isolated.json node packages/vmime/bench/compare.cjs
OUTPUT=packages/vmime/bench/isolated/bun-isolated.json bun packages/vmime/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmime isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
