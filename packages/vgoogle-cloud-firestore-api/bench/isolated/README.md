# vgoogle-cloud-firestore-api measurements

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

Recorded 2027-01-02T00:36:41.829Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct / FirestoreClient | 300763 | 73807 | -75.5% | -75.5% | -75.5% | 5% | lower time in every pair, beyond control spread |
| unary / getDocument | 15203 | 2660 | -82.5% | -82.9% | -81.3% | 2.4% | lower time in every pair, beyond control spread |
| paged / listDocuments, 2 pages | 30082 | 4068 | -86.5% | -86.8% | -85.7% | 7.1% | lower time in every pair, beyond control spread |
| server stream / runQuery, 10 results | 11546 | 4875 | -57.3% | -53.2% | -57.8% | 12.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T00:36:59.827Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct / FirestoreClient | 131855 | 51731 | -60.5% | -61.5% | -59% | 1.9% | lower time in every pair, beyond control spread |
| unary / getDocument | 1749 | 1575 | -10.5% | -8.9% | -11% | 4.3% | lower time in every pair, beyond control spread |
| paged / listDocuments, 2 pages | 3123 | 2707 | -13.3% | -14.7% | -10.5% | 5.4% | lower time in every pair, beyond control spread |
| server stream / runQuery, 10 results | 9789 | 3766 | -61.3% | -66.6% | -57.2% | 8.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vgoogle-cloud-firestore-api/bench/isolated/node-isolated.json node packages/vgoogle-cloud-firestore-api/bench/compare.cjs
OUTPUT=packages/vgoogle-cloud-firestore-api/bench/isolated/bun-isolated.json bun packages/vgoogle-cloud-firestore-api/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vgoogle-cloud-firestore-api isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
