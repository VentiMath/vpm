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

Recorded 2027-01-01T19:13:59.761Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct default builder | 763 | 94 | -87.8% | -87.6% | -87.9% | 2.2% | lower time in every pair, beyond control spread |
| construct Storage builder | 783 | 740 | -6.7% | -5% | -6.9% | 3.9% | unestablished at this precision |
| Storage completion 4 parts | 3327 | 2113 | -37.9% | -35% | -39.3% | 5.6% | lower time in every pair, beyond control spread |
| Storage completion 128 parts | 101820 | 65375 | -37.6% | -37.8% | -36.4% | 5.1% | lower time in every pair, beyond control spread |
| short plain object | 880 | 412 | -53.2% | -53.5% | -53% | 2.4% | lower time in every pair, beyond control spread |
| sparse 8 KiB text | 1676 | 1263 | -25.6% | -25.8% | -24.1% | 1.6% | lower time in every pair, beyond control spread |
| dense escaped text | 8471 | 10464 | 22.9% | 24.1% | 22.2% | 0.6% | higher time in every pair, beyond control spread |
| ordered attributes and text | 1483 | 1429 | -4% | -3.4% | -4% | 3.4% | unestablished at this precision |
| compiled raw stop node | 610 | 604 | -0.7% | -1.2% | -0.4% | 1.1% | unestablished at this precision |
| formatted nested object | 1567 | 665 | -57.1% | -57.9% | -56.2% | 1.2% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T19:14:42.805Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct default builder | 297 | 24 | -91.9% | -92.1% | -91.8% | 2.4% | lower time in every pair, beyond control spread |
| construct Storage builder | 241 | 339 | 41.3% | 41.3% | 42.4% | 0.4% | higher time in every pair, beyond control spread |
| Storage completion 4 parts | 2163 | 1552 | -28.2% | -28.1% | -28.2% | 1.3% | lower time in every pair, beyond control spread |
| Storage completion 128 parts | 85295 | 55701 | -35.2% | -35.2% | -32.4% | 0.7% | lower time in every pair, beyond control spread |
| short plain object | 622 | 264 | -57.8% | -58.3% | -57.8% | 12.2% | lower time in every pair, beyond control spread |
| sparse 8 KiB text | 1905 | 1549 | -18.3% | -20.8% | -18.1% | 1.1% | lower time in every pair, beyond control spread |
| dense escaped text | 6758 | 12871 | 90.1% | 97.1% | 86.6% | 5% | higher time in every pair, beyond control spread |
| ordered attributes and text | 873 | 622 | -28.8% | -29.2% | -28.8% | 0.8% | lower time in every pair, beyond control spread |
| compiled raw stop node | 403 | 407 | 0.4% | 0.4% | 1.2% | 1.5% | unestablished at this precision |
| formatted nested object | 1028 | 473 | -54% | -53.2% | -54.3% | 3.4% | lower time in every pair, beyond control spread |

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
