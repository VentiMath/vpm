# vfast-xml-builder measurements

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

Recorded 2027-01-01T19:31:30.579Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct default builder | 778 | 95 | -87.8% | -88.3% | -87.7% | 1.7% | lower time in every pair, beyond control spread |
| construct Storage builder | 798 | 750 | -7.4% | -7.8% | -5.1% | 4.3% | unestablished at this precision |
| Storage completion 4 parts | 3343 | 1708 | -49.1% | -46.6% | -50.1% | 5.8% | lower time in every pair, beyond control spread |
| Storage completion 128 parts | 103931 | 52375 | -49.8% | -51.2% | -47.6% | 3.5% | lower time in every pair, beyond control spread |
| short plain object | 908 | 432 | -52.9% | -52.1% | -53.1% | 2.8% | lower time in every pair, beyond control spread |
| sparse 8 KiB text | 1700 | 508 | -70.2% | -70.2% | -70.1% | 1.4% | lower time in every pair, beyond control spread |
| dense escaped text | 8674 | 2022 | -76.5% | -77.3% | -76.3% | 1.7% | lower time in every pair, beyond control spread |
| ordered attributes and text | 1507 | 1238 | -17.9% | -19.5% | -17.5% | 5.6% | lower time in every pair, beyond control spread |
| compiled raw stop node | 615 | 608 | -1.3% | -0.7% | -1.3% | 3.3% | unestablished at this precision |
| formatted nested object | 1570 | 683 | -56.4% | -56.8% | -55.7% | 1.5% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T19:32:15.919Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct default builder | 300 | 25 | -91.9% | -91.9% | -91.9% | 4.8% | lower time in every pair, beyond control spread |
| construct Storage builder | 251 | 363 | 41.9% | 49% | 34.6% | 9.9% | higher time in every pair, beyond control spread |
| Storage completion 4 parts | 2265 | 1168 | -49.2% | -48.4% | -50.2% | 12% | lower time in every pair, beyond control spread |
| Storage completion 128 parts | 84983 | 40132 | -52.4% | -53.7% | -49.8% | 3.5% | lower time in every pair, beyond control spread |
| short plain object | 703 | 276 | -61.2% | -61.2% | -59.5% | 12.7% | lower time in every pair, beyond control spread |
| sparse 8 KiB text | 2181 | 455 | -79.1% | -79.8% | -78.4% | 7.8% | lower time in every pair, beyond control spread |
| dense escaped text | 6856 | 1824 | -73.4% | -74% | -70.1% | 1.7% | lower time in every pair, beyond control spread |
| ordered attributes and text | 962 | 499 | -49.3% | -47.7% | -49.3% | 4.1% | lower time in every pair, beyond control spread |
| compiled raw stop node | 460 | 451 | 0.1% | 0.1% | -0.4% | 15.6% | unestablished at this precision |
| formatted nested object | 1141 | 514 | -54.3% | -55.5% | -54.1% | 3.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfast-xml-builder/bench/isolated/node-isolated.json node packages/vfast-xml-builder/bench/compare.cjs
OUTPUT=packages/vfast-xml-builder/bench/isolated/bun-isolated.json bun packages/vfast-xml-builder/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfast-xml-builder isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
