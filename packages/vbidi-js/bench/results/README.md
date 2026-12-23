# vbidi-js measurements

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

Recorded 2026-12-23T09:05:06.073Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| English label | 639 | 108 | -82.9% | -82.9% | -83% | 1.3% | lower time in every pair, beyond control spread |
| Arabic heading | 2155 | 186 | -91.5% | -91.7% | -91.3% | 2.9% | lower time in every pair, beyond control spread |
| Mixed formula | 2841 | 137 | -95.1% | -95.4% | -95% | 5.5% | lower time in every pair, beyond control spread |
| Isolate and Hebrew | 1625 | 207 | -87.2% | -87.1% | -87.4% | 3.5% | lower time in every pair, beyond control spread |
| Long numeric prefix | 154948 | 2281 | -98.5% | -98.5% | -98.5% | 4.4% | lower time in every pair, beyond control spread |
| Multiline | 32095 | 2880 | -91% | -91.4% | -90.9% | 4.9% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T09:06:15.114Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| English label | 391 | 49 | -87.5% | -88.2% | -86.7% | 3.3% | lower time in every pair, beyond control spread |
| Arabic heading | 1637 | 94 | -94.3% | -94.5% | -93.9% | 2.4% | lower time in every pair, beyond control spread |
| Mixed formula | 1839 | 62 | -96.6% | -96.8% | -96.3% | 5.8% | lower time in every pair, beyond control spread |
| Isolate and Hebrew | 1258 | 98 | -92.1% | -93% | -91.1% | 2% | lower time in every pair, beyond control spread |
| Long numeric prefix | 125065 | 1515 | -98.8% | -98.8% | -98.5% | 2% | lower time in every pair, beyond control spread |
| Multiline | 26449 | 1891 | -92.8% | -93.9% | -92.6% | 3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbidi-js/bench/results/node-isolated.json node packages/vbidi-js/bench/compare.cjs
OUTPUT=packages/vbidi-js/bench/results/bun-isolated.json bun packages/vbidi-js/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbidi-js results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
