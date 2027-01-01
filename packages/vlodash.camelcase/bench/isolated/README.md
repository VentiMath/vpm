# vlodash.camelcase measurements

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

Recorded 2027-01-01T20:40:43.773Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| short PascalCase RPC | 278 | 42 | -85.1% | -84.2% | -85.3% | 3.2% | lower time in every pair, beyond control spread |
| already camelCase | 371 | 29 | -92.1% | -92% | -92.1% | 4.7% | lower time in every pair, beyond control spread |
| digits and acronyms | 530 | 350 | -34.4% | -33.1% | -35.1% | 5.5% | lower time in every pair, beyond control spread |
| Latin accents | 716 | 965 | 33.5% | 34.8% | 29.3% | 3.1% | higher time in every pair, beyond control spread |
| other scripts | 610 | 696 | 13.1% | 13.5% | 13.1% | 3.3% | higher time in every pair, beyond control spread |
| joined emoji | 979 | 790 | -19.3% | -18.2% | -21.2% | 2% | lower time in every pair, beyond control spread |
| 13 mixed RPC names | 4715 | 1763 | -62.5% | -62.5% | -62.4% | 4.5% | lower time in every pair, beyond control spread |
| gRPC loader / 13 methods | 69334 | 66006 | -5.5% | -4.1% | -7.8% | 3.3% | lower time in every pair, beyond control spread |
| gRPC loader / Firestore | 5131411 | 5069276 | -0.8% | 0.9% | -2.2% | 3.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T20:41:29.900Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| short PascalCase RPC | 292 | 44 | -85% | -85.2% | -85% | 4.1% | lower time in every pair, beyond control spread |
| already camelCase | 456 | 25 | -94.5% | -94.4% | -94.6% | 1.5% | lower time in every pair, beyond control spread |
| digits and acronyms | 574 | 429 | -25.2% | -20.7% | -28.5% | 11.2% | lower time in every pair, beyond control spread |
| Latin accents | 741 | 1019 | 36.1% | 38% | 34.4% | 2.7% | higher time in every pair, beyond control spread |
| other scripts | 613 | 635 | 1.8% | 1.1% | 6.3% | 9.4% | unestablished at this precision |
| joined emoji | 1102 | 728 | -34.4% | -37.4% | -31.5% | 4% | lower time in every pair, beyond control spread |
| 13 mixed RPC names | 5651 | 1939 | -64.9% | -67.4% | -64.8% | 1.6% | lower time in every pair, beyond control spread |
| gRPC loader / 13 methods | 50305 | 44157 | -12.2% | -11.2% | -12.2% | 3.5% | lower time in every pair, beyond control spread |
| gRPC loader / Firestore | 3510330 | 3591938 | 2.5% | 0.7% | 2.5% | 1.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vlodash.camelcase/bench/isolated/node-isolated.json node packages/vlodash.camelcase/bench/compare.cjs
OUTPUT=packages/vlodash.camelcase/bench/isolated/bun-isolated.json bun packages/vlodash.camelcase/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vlodash.camelcase isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
