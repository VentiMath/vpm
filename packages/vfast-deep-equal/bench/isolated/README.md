# vfast-deep-equal measurements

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

Recorded 2027-01-01T13:23:24.223Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| primitive / equal | 1 | 1 | 0% | -2.9% | 1.1% | 6% | unestablished at this precision |
| record / small equal | 93 | 91 | -1.2% | -3.2% | 65.1% | 0.9% | unestablished at this precision |
| record / changed value | 59 | 91 | 58.5% | 55.4% | 62% | 4.8% | higher time in every pair, beyond control spread |
| record / missing key | 27 | 52 | 91.1% | 91.6% | 91.1% | 8.5% | higher time in every pair, beyond control spread |
| record / nested 64 fields | 13194 | 12933 | -1% | -2% | 1.3% | 6.4% | unestablished at this precision |
| array / 32 records | 2408 | 2664 | 9.2% | 12.5% | 9.2% | 2.8% | higher time in every pair, beyond control spread |
| Buffer / equal 1KiB | 275 | 131 | -52% | -51.7% | -52% | 3.8% | lower time in every pair, beyond control spread |
| Map / nested 32 entries | 3836 | 5087 | 31.6% | 31.6% | 31.9% | 0.7% | higher time in every pair, beyond control spread |
| Set / 32 primitives | 376 | 202 | -45.8% | -48% | -45.7% | 1.8% | lower time in every pair, beyond control spread |
| React / equal element | 163 | 161 | -1.3% | -3.6% | -1.3% | 2.4% | unestablished at this precision |
| Firestore / equal document | 1029 | 1111 | 6.8% | 6.8% | 7.6% | 2.6% | higher time in every pair, beyond control spread |
| Firestore / changed document | 903 | 370 | -59.5% | -59.5% | -59.4% | 7.6% | lower time in every pair, beyond control spread |
| Firestore / equal query | 1121 | 1265 | 13.7% | 13.7% | 14.4% | 7.3% | higher time in every pair, beyond control spread |
| Firestore / changed filter | 171 | 125 | -25.6% | -25.4% | -26.6% | 3.4% | lower time in every pair, beyond control spread |
| Firestore / arrayUnion | 104 | 113 | 9.1% | 11.5% | 7.4% | 2.3% | higher time in every pair, beyond control spread |
| Firestore / arrayRemove | 95 | 104 | 9.7% | 11.8% | 7.4% | 2.3% | higher time in every pair, beyond control spread |
| Firestore / aggregate query | 1455 | 1724 | 16.9% | 19.9% | 15.6% | 6% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T13:24:29.912Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| primitive / equal | 1 | 1 | 2% | 0.1% | 2.7% | 1.8% | unestablished at this precision |
| record / small equal | 41 | 38 | -8.3% | -7.3% | -14.6% | 1.7% | lower time in every pair, beyond control spread |
| record / changed value | 33 | 39 | 18.3% | 18.7% | 15.3% | 3.2% | higher time in every pair, beyond control spread |
| record / missing key | 27 | 26 | -2.9% | -5.6% | 2.8% | 3% | unestablished at this precision |
| record / nested 64 fields | 4268 | 3587 | -14.2% | -19.5% | -8.2% | 1.4% | lower time in every pair, beyond control spread |
| array / 32 records | 1122 | 1111 | -2.6% | -8.1% | -1.8% | 1.6% | unestablished at this precision |
| Buffer / equal 1KiB | 294 | 48 | -84.1% | -84.1% | -84.4% | 2.4% | lower time in every pair, beyond control spread |
| Map / nested 32 entries | 1723 | 1976 | 11.5% | 5.5% | 11.7% | 2.5% | unestablished at this precision |
| Set / 32 primitives | 100 | 118 | 17.5% | 18.7% | 17.1% | 5% | higher time in every pair, beyond control spread |
| React / equal element | 68 | 54 | -22.6% | -20.7% | -22.6% | 6.4% | lower time in every pair, beyond control spread |
| Firestore / equal document | 584 | 643 | 9.4% | 8.8% | 10.2% | 2.3% | higher time in every pair, beyond control spread |
| Firestore / changed document | 532 | 210 | -60.7% | -60.7% | -60% | 1.3% | lower time in every pair, beyond control spread |
| Firestore / equal query | 583 | 748 | 28.3% | 33.1% | 14.7% | 1.9% | unestablished at this precision |
| Firestore / changed filter | 109 | 92 | -17.5% | -15.3% | -17.8% | 6.2% | lower time in every pair, beyond control spread |
| Firestore / arrayUnion | 64 | 74 | 16.2% | 16.2% | 12% | 7.7% | unestablished at this precision |
| Firestore / arrayRemove | 68 | 66 | 3.3% | -11.3% | 14.3% | 4.7% | unestablished at this precision |
| Firestore / aggregate query | 772 | 955 | 23.7% | 20% | 24.4% | 3.7% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfast-deep-equal/bench/isolated/node-isolated.json node packages/vfast-deep-equal/bench/compare.cjs
OUTPUT=packages/vfast-deep-equal/bench/isolated/bun-isolated.json bun packages/vfast-deep-equal/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfast-deep-equal isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
