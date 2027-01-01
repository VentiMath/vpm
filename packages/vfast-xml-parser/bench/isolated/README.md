# vfast-xml-parser measurements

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

Recorded 2027-01-01T19:29:41.346Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct default parser | 1236 | 217 | -82.5% | -82.5% | -82.3% | 5.6% | lower time in every pair, beyond control spread |
| construct configured parser | 1258 | 2638 | 107% | 105.9% | 113% | 6.2% | higher time in every pair, beyond control spread |
| Storage fresh initiation string | 8952 | 2112 | -76.1% | -77.1% | -76.1% | 2.6% | lower time in every pair, beyond control spread |
| Storage fresh initiation Buffer | 9241 | 2271 | -75.4% | -75.7% | -75.4% | 3.8% | lower time in every pair, beyond control spread |
| reused initiation parser | 7597 | 1850 | -75.4% | -76% | -75.4% | 2.5% | lower time in every pair, beyond control spread |
| 128 listed parts | 745411 | 203904 | -72.1% | -72.7% | -71.6% | 0.9% | lower time in every pair, beyond control spread |
| attributes and numbers | 4225 | 1185 | -72% | -72.6% | -56.7% | 6.3% | lower time in every pair, beyond control spread |
| 8 KiB text with entities | 91798 | 1638 | -98.2% | -98.3% | -98.2% | 2.3% | lower time in every pair, beyond control spread |
| ordered mixed text | 3154 | 1043 | -67.5% | -67.7% | -67% | 3.9% | lower time in every pair, beyond control spread |
| compiled raw stop node | 2675 | 677 | -74.9% | -75.1% | -74.8% | 7.2% | lower time in every pair, beyond control spread |
| DTD entity document | 4630 | 2321 | -49.8% | -49.6% | -50.9% | 90.6% | unestablished at this precision |
| validate initiation XML | 2664 | 1212 | -54.6% | -54.4% | -54.9% | 66.9% | unestablished at this precision |
| reject mismatched closing tag | 502 | 277 | -44.8% | -44.6% | -44.9% | 42.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T19:30:47.712Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct default parser | 872 | 68 | -92.1% | -91.5% | -92.4% | 4.3% | lower time in every pair, beyond control spread |
| construct configured parser | 907 | 1369 | 52.5% | 52.5% | 50.5% | 8.1% | higher time in every pair, beyond control spread |
| Storage fresh initiation string | 6508 | 1938 | -70.2% | -69.7% | -71.2% | 32.6% | lower time in every pair, beyond control spread |
| Storage fresh initiation Buffer | 6936 | 2106 | -70% | -69.2% | -70.4% | 8.1% | lower time in every pair, beyond control spread |
| reused initiation parser | 5280 | 1903 | -65.4% | -64.2% | -65.4% | 11% | lower time in every pair, beyond control spread |
| 128 listed parts | 602831 | 222532 | -62.7% | -62.3% | -62.8% | 13.1% | lower time in every pair, beyond control spread |
| attributes and numbers | 3474 | 1083 | -68.9% | -70.5% | -66.7% | 23.7% | lower time in every pair, beyond control spread |
| 8 KiB text with entities | 77276 | 2677 | -96.6% | -97% | -96.1% | 7.9% | lower time in every pair, beyond control spread |
| ordered mixed text | 2225 | 748 | -67% | -67.4% | -66.4% | 3.8% | lower time in every pair, beyond control spread |
| compiled raw stop node | 2004 | 696 | -66.4% | -71.5% | -63.8% | 9.3% | lower time in every pair, beyond control spread |
| DTD entity document | 2225 | 1069 | -53.2% | -55.5% | -51.9% | 4.8% | lower time in every pair, beyond control spread |
| validate initiation XML | 2449 | 1058 | -58.2% | -58.9% | -56.6% | 7.8% | lower time in every pair, beyond control spread |
| reject mismatched closing tag | 483 | 261 | -47.8% | -48.1% | -46.9% | 9.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfast-xml-parser/bench/isolated/node-isolated.json node packages/vfast-xml-parser/bench/compare.cjs
OUTPUT=packages/vfast-xml-parser/bench/isolated/bun-isolated.json bun packages/vfast-xml-parser/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfast-xml-parser isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
