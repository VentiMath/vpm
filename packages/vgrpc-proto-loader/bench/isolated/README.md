# vgrpc-proto-loader measurements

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

Recorded 2027-01-01T22:02:26.408Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| JSON / five RPC methods | 108435 | 248722 | 125.5% | 118.9% | 132.9% | 9% | higher time in every pair, beyond control spread |
| JSON / 100 shared-type methods | 1448149 | 3703363 | 154.5% | 167.3% | 154.5% | 16.9% | higher time in every pair, beyond control spread |
| JSON / full Firestore schema | 5304485 | 7745807 | 46.6% | 42% | 46.6% | 7.4% | higher time in every pair, beyond control spread |
| JSON / Firestore on protobuf 8 control | 4341026 | 7732177 | 79.1% | 78.4% | 81.3% | 5.2% | higher time in every pair, beyond control spread |
| file / synchronous load | 70470 | 53798 | -23.7% | -24.6% | -16.9% | 29.2% | unestablished at this precision |
| file / asynchronous load | 119668 | 51267 | -56.6% | -59.1% | -51.9% | 2.7% | lower time in every pair, beyond control spread |
| descriptor set / bytes | 160661 | 267528 | 65.7% | 67.1% | 65.4% | 1.2% | higher time in every pair, beyond control spread |
| descriptor set / plain object | 154749 | 261014 | 66.7% | 60.9% | 70.2% | 2.2% | higher time in every pair, beyond control spread |
| RPC / serialize | 938 | 723 | -23% | -22.9% | -23.1% | 1.3% | lower time in every pair, beyond control spread |
| RPC / deserialize | 1038 | 666 | -35.9% | -35.2% | -36.2% | 1.2% | lower time in every pair, beyond control spread |
| gax / forced small schema load | 138898 | 261034 | 85.9% | 91.3% | 85.9% | 8.8% | higher time in every pair, beyond control spread |
| gax / forced Firestore schema load | 5346339 | 8216797 | 52.2% | 68.9% | 51.5% | 3.4% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T22:03:28.166Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| JSON / five RPC methods | 72758 | 129924 | 77.8% | 75.8% | 82.2% | 10.3% | higher time in every pair, beyond control spread |
| JSON / 100 shared-type methods | 767652 | 2008016 | 166.8% | 168% | 165.6% | 9.4% | higher time in every pair, beyond control spread |
| JSON / full Firestore schema | 3850424 | 4531979 | 15.7% | 25.3% | 11.9% | 18.3% | unestablished at this precision |
| JSON / Firestore on protobuf 8 control | 3263337 | 4424746 | 40.3% | 35.7% | 44.8% | 37.2% | unestablished at this precision |
| file / synchronous load | 47823 | 44046 | -9% | -4.3% | -9% | 8.2% | unestablished at this precision |
| file / asynchronous load | 63465 | 42562 | -34.4% | -32.9% | -36.2% | 8.8% | lower time in every pair, beyond control spread |
| descriptor set / bytes | 123961 | 154316 | 31.2% | 24.6% | 35.1% | 4.1% | higher time in every pair, beyond control spread |
| descriptor set / plain object | 110390 | 151682 | 33.8% | 40.3% | 31.9% | 4% | higher time in every pair, beyond control spread |
| RPC / serialize | 557 | 394 | -28.9% | -29.3% | -28.7% | 44.2% | unestablished at this precision |
| RPC / deserialize | 690 | 480 | -31.3% | -31.3% | -30.9% | 33.8% | unestablished at this precision |
| gax / forced small schema load | 95514 | 151289 | 61.9% | 61.9% | 57.5% | 55.1% | unestablished at this precision |
| gax / forced Firestore schema load | 3990323 | 5032172 | 26.6% | 28.8% | 21.1% | 49.9% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vgrpc-proto-loader/bench/isolated/node-isolated.json node packages/vgrpc-proto-loader/bench/compare.cjs
OUTPUT=packages/vgrpc-proto-loader/bench/isolated/bun-isolated.json bun packages/vgrpc-proto-loader/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vgrpc-proto-loader isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
