# vlong measurements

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

Recorded 2027-01-01T20:45:29.952Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| small signed construction | 3 | 5 | 61.8% | 74.8% | 52.6% | 2.2% | higher time in every pair, beyond control spread |
| small unsigned construction | 6 | 10 | 51.2% | 74.1% | 29.5% | 23.2% | higher time in every pair, beyond control spread |
| short decimal parse | 66 | 27 | -59.3% | -59.3% | -55.7% | 10.8% | lower time in every pair, beyond control spread |
| signed int64 decimal parse | 301 | 115 | -61.1% | -61.9% | -60.9% | 4.3% | lower time in every pair, beyond control spread |
| unsigned int64 decimal parse | 285 | 113 | -60.5% | -60.1% | -60.6% | 3.9% | lower time in every pair, beyond control spread |
| hexadecimal parse | 183 | 136 | -25.8% | -25.1% | -27.1% | 5.4% | lower time in every pair, beyond control spread |
| base36 parse | 213 | 112 | -47.3% | -47% | -47.3% | 2.6% | lower time in every pair, beyond control spread |
| short decimal format | 49 | 10 | -80.1% | -79.8% | -80.1% | 1.5% | lower time in every pair, beyond control spread |
| signed int64 decimal format | 458 | 56 | -87.7% | -87.8% | -87.7% | 1.7% | lower time in every pair, beyond control spread |
| unsigned int64 decimal format | 429 | 70 | -83.7% | -83.6% | -83.7% | 0.6% | lower time in every pair, beyond control spread |
| hexadecimal format | 329 | 72 | -78.1% | -77.3% | -78.1% | 2.6% | lower time in every pair, beyond control spread |
| multiply | 27 | 15 | -44.2% | -43.2% | -44.2% | 0.8% | lower time in every pair, beyond control spread |
| divide | 38 | 31 | -17.6% | -17.5% | -17.6% | 4.4% | lower time in every pair, beyond control spread |
| eight array bytes | 9 | 18 | 91.4% | 94.7% | 91.4% | 6.7% | higher time in every pair, beyond control spread |
| eight Uint8Array bytes | 10 | 13 | 26.9% | 29.3% | 25.7% | 5.3% | higher time in every pair, beyond control spread |
| protobuf 8 fromObject + encode | 3309 | 1921 | -41.5% | -41.5% | -41.7% | 3.7% | lower time in every pair, beyond control spread |
| protobuf 8 decode + toObject | 4516 | 1490 | -66.9% | -71.8% | -66.9% | 2.1% | lower time in every pair, beyond control spread |
| protobuf 7 fromObject + encode | 3306 | 1873 | -42.8% | -42.3% | -44.2% | 83.6% | unestablished at this precision |
| protobuf 7 decode + toObject | 4104 | 1449 | -65.1% | -64.1% | -65.8% | 4.8% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T20:46:42.379Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| small signed construction | 2 | 4 | 68.6% | 63.5% | 69.3% | 4% | higher time in every pair, beyond control spread |
| small unsigned construction | 3 | 4 | 45.2% | 43.7% | 46.7% | 3.4% | higher time in every pair, beyond control spread |
| short decimal parse | 44 | 21 | -51.8% | -56.3% | -51.1% | 36.9% | lower time in every pair, beyond control spread |
| signed int64 decimal parse | 135 | 107 | -24.4% | -24.6% | -22.3% | 16.5% | lower time in every pair, beyond control spread |
| unsigned int64 decimal parse | 130 | 133 | 2% | 6.3% | -3% | 4.9% | unestablished at this precision |
| hexadecimal parse | 92 | 92 | 0.1% | 2.8% | -2.3% | 2.6% | unestablished at this precision |
| base36 parse | 96 | 73 | -24.9% | -26.5% | -23.7% | 8.7% | lower time in every pair, beyond control spread |
| short decimal format | 45 | 8 | -83% | -83.1% | -82.9% | 12.4% | lower time in every pair, beyond control spread |
| signed int64 decimal format | 194 | 83 | -57.5% | -58.8% | -55.5% | 1.6% | lower time in every pair, beyond control spread |
| unsigned int64 decimal format | 180 | 91 | -50.4% | -49.8% | -50.6% | 12.4% | lower time in every pair, beyond control spread |
| hexadecimal format | 188 | 93 | -50.5% | -50.2% | -51.9% | 0.3% | lower time in every pair, beyond control spread |
| multiply | 13 | 13 | 4.3% | 5.3% | 4.3% | 4.9% | unestablished at this precision |
| divide | 18 | 14 | -26% | -26.8% | -25.4% | 2.7% | lower time in every pair, beyond control spread |
| eight array bytes | 9 | 24 | 166.6% | 198.7% | 130.5% | 3.5% | higher time in every pair, beyond control spread |
| eight Uint8Array bytes | 13 | 20 | 55.8% | 39.8% | 68.6% | 1.9% | higher time in every pair, beyond control spread |
| protobuf 8 fromObject + encode | 1857 | 1742 | -7.9% | -7.9% | -6.1% | 1.3% | unestablished at this precision |
| protobuf 8 decode + toObject | 2668 | 1358 | -49.9% | -51.4% | -49.1% | 3.1% | lower time in every pair, beyond control spread |
| protobuf 7 fromObject + encode | 2010 | 1738 | -14.7% | -14.7% | -14.7% | 4.5% | lower time in every pair, beyond control spread |
| protobuf 7 decode + toObject | 2282 | 1225 | -46.6% | -47.4% | -45.8% | 4.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vlong/bench/isolated/node-isolated.json node packages/vlong/bench/compare.cjs
OUTPUT=packages/vlong/bench/isolated/bun-isolated.json bun packages/vlong/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vlong isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
