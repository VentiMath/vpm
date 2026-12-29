# vbufbuild-protobuf measurements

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

Recorded 2026-12-29T11:37:19.620Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create compile request | 854 | 1243 | 46.3% | 47.9% | 46.3% | 6% | higher time in every pair, beyond control spread |
| Encode stylesheet | 2375 | 3034 | 21% | 21% | 25.8% | 6.3% | higher time in every pair, beyond control spread |
| Decode CSS and map | 834 | 920 | 11.3% | 11.3% | 10.5% | 2.7% | higher time in every pair, beyond control spread |
| Decode color argument | 370 | 549 | 47.5% | 48.7% | 46.9% | 2.6% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T11:37:36.252Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create compile request | 311 | 459 | 46.5% | 46.5% | 47.8% | 1.3% | higher time in every pair, beyond control spread |
| Encode stylesheet | 1884 | 1877 | -1.3% | -4.1% | 3.9% | 7.9% | unestablished at this precision |
| Decode CSS and map | 867 | 784 | -11.1% | -11.9% | -8.8% | 22.2% | unestablished at this precision |
| Decode color argument | 337 | 329 | -1.4% | -4.9% | 1.4% | 7.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbufbuild-protobuf/bench/results/node-isolated.json node packages/vbufbuild-protobuf/bench/compare.cjs
OUTPUT=packages/vbufbuild-protobuf/bench/results/bun-isolated.json bun packages/vbufbuild-protobuf/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbufbuild-protobuf results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
