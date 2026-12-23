# vwhatwg-url measurements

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

Recorded 2026-12-23T09:44:38.988Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Test window | 8060 | 487 | -94% | -94% | -93.9% | 4.6% | lower time in every pair, beyond control spread |
| Relative problem link | 6889 | 922 | -86.4% | -86.5% | -86.4% | 0.3% | lower time in every pair, beyond control spread |
| Internationalized host | 7541 | 804 | -89.3% | -89.7% | -88.9% | 9.1% | lower time in every pair, beyond control spread |
| Serialize link | 91 | 108 | 19.6% | 18.5% | 22.8% | 7.8% | higher time in every pair, beyond control spread |
| Serialize origin | 47 | 41 | -13.4% | -13.4% | -13.2% | 1% | lower time in every pair, beyond control spread |
| IPv6 link | 4042 | 1159 | -71.3% | -71.9% | -70.7% | 1.6% | lower time in every pair, beyond control spread |
| Decode URL bytes | 894 | 440 | -50.8% | -51.1% | -50.8% | 2.1% | lower time in every pair, beyond control spread |
| Search parameters | 9330 | 377 | -95.9% | -96.3% | -95.9% | 1.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T09:45:22.323Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Test window | 4111 | 351 | -91.3% | -91.7% | -91.1% | 1.4% | lower time in every pair, beyond control spread |
| Relative problem link | 2717 | 671 | -74.1% | -72.7% | -74.1% | 8% | lower time in every pair, beyond control spread |
| Internationalized host | 6070 | 721 | -88.1% | -88.2% | -88.1% | 0.9% | lower time in every pair, beyond control spread |
| Serialize link | 57 | 62 | 8.1% | 8.1% | 8.2% | 9.4% | unestablished at this precision |
| Serialize origin | 23 | 22 | -5.9% | -7.6% | -4.1% | 2.7% | lower time in every pair, beyond control spread |
| IPv6 link | 2467 | 1000 | -59.4% | -65.8% | -56.8% | 23.5% | lower time in every pair, beyond control spread |
| Decode URL bytes | 296 | 156 | -47.2% | -49.5% | -44.4% | 4.1% | lower time in every pair, beyond control spread |
| Search parameters | 4328 | 208 | -95.2% | -95.5% | -94.9% | 5.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vwhatwg-url/bench/results/node-isolated.json node packages/vwhatwg-url/bench/compare.cjs
OUTPUT=packages/vwhatwg-url/bench/results/bun-isolated.json bun packages/vwhatwg-url/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vwhatwg-url results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
