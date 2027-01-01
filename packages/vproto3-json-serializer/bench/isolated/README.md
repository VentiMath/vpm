# vproto3-json-serializer measurements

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

Recorded 2027-01-01T22:05:56.307Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 KiB bytes / to JSON | 396 | 244 | -38.2% | -38% | -39.2% | 5.5% | lower time in every pair, beyond control spread |
| 1 KiB bytes / from JSON | 508 | 557 | 9.9% | 9.9% | 8.9% | 1.7% | higher time in every pair, beyond control spread |
| small scalars / to JSON | 345 | 128 | -62.8% | -63.4% | -61.2% | 1% | lower time in every pair, beyond control spread |
| small scalars / from JSON | 446 | 233 | -47.9% | -49.7% | -47.9% | 1.6% | lower time in every pair, beyond control spread |
| Google-shaped values / to JSON | 1839 | 1094 | -40.1% | -42.2% | -37.7% | 2.2% | lower time in every pair, beyond control spread |
| Google-shaped values / from JSON | 1726 | 1257 | -28.3% | -30.3% | -21.5% | 2.4% | lower time in every pair, beyond control spread |
| repeated and map integers / to JSON | 560 | 196 | -65.1% | -65.1% | -64.8% | 0.5% | lower time in every pair, beyond control spread |
| repeated and map integers / from JSON | 848 | 960 | 13.7% | 18.8% | 8.7% | 0.5% | higher time in every pair, beyond control spread |
| Timestamp / to JSON | 872 | 667 | -23.9% | -23.9% | -39% | 3.3% | lower time in every pair, beyond control spread |
| Timestamp / from JSON | 649 | 377 | -42.5% | -42.5% | -42% | 2.4% | lower time in every pair, beyond control spread |
| Duration / to JSON | 396 | 139 | -65.1% | -65.8% | -64.4% | 0.7% | lower time in every pair, beyond control spread |
| Duration / from JSON | 487 | 181 | -62.4% | -63.1% | -61.8% | 2.8% | lower time in every pair, beyond control spread |
| Struct / to JSON | 474 | 868 | 83.4% | 82.3% | 83.9% | 2.3% | higher time in every pair, beyond control spread |
| Struct / from JSON | 1192 | 2565 | 116.4% | 116.4% | 115.6% | 2.2% | higher time in every pair, beyond control spread |
| numeric enum / to JSON | 276 | 138 | -50.2% | -51.2% | -49.5% | 3.4% | lower time in every pair, beyond control spread |
| gax Firestore / encode request | 7315 | 6579 | -10% | -11% | -7.9% | 4.3% | lower time in every pair, beyond control spread |
| gax Firestore / decode response | 14445 | 9896 | -30.8% | -31.8% | -30.8% | 2.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T22:07:05.900Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 KiB bytes / to JSON | 240 | 200 | -16.7% | -21.2% | -15.8% | 5.3% | lower time in every pair, beyond control spread |
| 1 KiB bytes / from JSON | 366 | 536 | 47.1% | 39% | 50.8% | 3.7% | higher time in every pair, beyond control spread |
| small scalars / to JSON | 161 | 55 | -66% | -66.5% | -65.2% | 1.2% | lower time in every pair, beyond control spread |
| small scalars / from JSON | 236 | 123 | -48.6% | -47.1% | -48.8% | 1.7% | lower time in every pair, beyond control spread |
| Google-shaped values / to JSON | 852 | 427 | -49.9% | -51.7% | -49.2% | 2.3% | lower time in every pair, beyond control spread |
| Google-shaped values / from JSON | 942 | 886 | -6.7% | -7.9% | -6.1% | 3% | lower time in every pair, beyond control spread |
| repeated and map integers / to JSON | 344 | 128 | -63% | -64.1% | -63% | 1.5% | lower time in every pair, beyond control spread |
| repeated and map integers / from JSON | 732 | 700 | -4.1% | -4% | -4.2% | 1.3% | lower time in every pair, beyond control spread |
| Timestamp / to JSON | 301 | 158 | -47.2% | -49.1% | -46.3% | 6.3% | lower time in every pair, beyond control spread |
| Timestamp / from JSON | 201 | 235 | 18.1% | 38.5% | 15.9% | 5.6% | higher time in every pair, beyond control spread |
| Duration / to JSON | 221 | 99 | -55% | -56.3% | -54.1% | 10.1% | lower time in every pair, beyond control spread |
| Duration / from JSON | 180 | 109 | -39.9% | -38.7% | -41.3% | 2.9% | lower time in every pair, beyond control spread |
| Struct / to JSON | 296 | 522 | 77.1% | 77.5% | 77.1% | 2.4% | higher time in every pair, beyond control spread |
| Struct / from JSON | 600 | 669 | 12.1% | 12.1% | 10.4% | 2.2% | higher time in every pair, beyond control spread |
| numeric enum / to JSON | 154 | 74 | -52.3% | -55% | -49.3% | 16.2% | lower time in every pair, beyond control spread |
| gax Firestore / encode request | 4526 | 4325 | -4.9% | -4.9% | -4.4% | 2% | lower time in every pair, beyond control spread |
| gax Firestore / decode response | 6488 | 4478 | -31.6% | -30.3% | -32.3% | 4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vproto3-json-serializer/bench/isolated/node-isolated.json node packages/vproto3-json-serializer/bench/compare.cjs
OUTPUT=packages/vproto3-json-serializer/bench/isolated/bun-isolated.json bun packages/vproto3-json-serializer/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vproto3-json-serializer isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
