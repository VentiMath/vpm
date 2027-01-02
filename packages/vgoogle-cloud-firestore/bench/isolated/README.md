# vgoogle-cloud-firestore measurements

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

Recorded 2027-01-02T00:30:50.796Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| encode / 12-field document | 3540 | 3296 | -7.6% | -7.6% | -7.3% | 7.1% | unestablished at this precision |
| decode / snapshot data() of 12-field document | 6046 | 5337 | -10.9% | -10.9% | -13.7% | 3.4% | lower time in every pair, beyond control spread |
| decode / protobuf-decoded document with exact int64 | 10758 | 6614 | -39.9% | -39.1% | -40.1% | 4% | lower time in every pair, beyond control spread |
| decode / fresh data from a retained snapshot | 5853 | 2466 | -58.3% | -58.1% | -58.3% | 3% | lower time in every pair, beyond control spread |
| write / compile batch merge with transforms | 37591 | 11525 | -69.2% | -69.9% | -68.3% | 3.4% | lower time in every pair, beyond control spread |
| catalog / inspect OR and compile membership query | 7613 | 1165 | -84.7% | -84.6% | -84.9% | 6% | lower time in every pair, beyond control spread |
| query / where, orderBy, limit to proto | 1688 | 985 | -41.4% | -40.3% | -42.6% | 3.5% | lower time in every pair, beyond control spread |
| compare / isEqual of independently read equal snapshots | 7500 | 7526 | 0.2% | 1.2% | -1.3% | 0.8% | unestablished at this precision |
| timestamp / fromMillis, toDate, valueOf | 68 | 55 | -18.1% | -16.6% | -19.2% | 3.6% | lower time in every pair, beyond control spread |
| timestamp / mixed signed seconds and fractions | 200 | 145 | -27.9% | -28.8% | -21.1% | 2.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T00:31:31.304Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| encode / 12-field document | 3164 | 2286 | -29.4% | -31.1% | -25.4% | 3.2% | lower time in every pair, beyond control spread |
| decode / snapshot data() of 12-field document | 2936 | 3275 | 11.6% | 8.9% | 13.5% | 4.1% | higher time in every pair, beyond control spread |
| decode / protobuf-decoded document with exact int64 | 8689 | 4286 | -50.4% | -51% | -50.4% | 4.4% | lower time in every pair, beyond control spread |
| decode / fresh data from a retained snapshot | 2808 | 1620 | -42.5% | -41.6% | -43.5% | 2.7% | lower time in every pair, beyond control spread |
| write / compile batch merge with transforms | 23381 | 12595 | -45.5% | -47.1% | -45.1% | 3.4% | lower time in every pair, beyond control spread |
| catalog / inspect OR and compile membership query | 5095 | 1286 | -74.6% | -74.5% | -74.9% | 1% | lower time in every pair, beyond control spread |
| query / where, orderBy, limit to proto | 1436 | 1228 | -14.9% | -14.4% | -14.9% | 1.8% | lower time in every pair, beyond control spread |
| compare / isEqual of independently read equal snapshots | 9227 | 6612 | -27.2% | -31.1% | -23.6% | 2.2% | lower time in every pair, beyond control spread |
| timestamp / fromMillis, toDate, valueOf | 56 | 55 | -0.6% | -5.1% | 3% | 0.5% | unestablished at this precision |
| timestamp / mixed signed seconds and fractions | 151 | 67 | -55.5% | -55.4% | -55.6% | 1.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vgoogle-cloud-firestore/bench/isolated/node-isolated.json node packages/vgoogle-cloud-firestore/bench/compare.cjs
OUTPUT=packages/vgoogle-cloud-firestore/bench/isolated/bun-isolated.json bun packages/vgoogle-cloud-firestore/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vgoogle-cloud-firestore isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
