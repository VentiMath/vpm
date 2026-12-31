# vprosemirror-schema-list measurements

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

Recorded 2026-12-31T08:41:57.056Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| split a checked task with explicit attrs | 2047 | 2043 | -0.4% | 0.1% | -0.9% | 2.3% | unestablished at this precision |
| full VPM stack: split a checked task with explicit attrs | 2018 | 2167 | 7.4% | 7.4% | 6.6% | 1.5% | higher time in every pair, beyond control spread |
| wrap 12 paragraphs | 23030 | 23360 | 4% | 3.3% | 5.1% | 1.6% | unestablished at this precision |
| split a list item (type array) | 1921 | 1907 | -0.8% | -0.8% | -4.7% | 1.5% | unestablished at this precision |
| sink six items under a predecessor | 1776 | 2067 | 17% | 17.5% | 15.3% | 2% | higher time in every pair, beyond control spread |
| lift 12 items out of a list | 21539 | 19299 | -10.4% | -10.4% | -12.2% | 5% | unestablished at this precision |
| lift a nested item with a following sibling | 5069 | 5124 | 0.5% | 0.5% | -1.5% | 6.7% | unestablished at this precision |
| split an empty nested item | 3693 | 6162 | 67% | 77.7% | 57.2% | 19.5% | higher time in every pair, beyond control spread |
| query whether an item can sink | 79 | 292 | 266.8% | 266.8% | 272.4% | 2.1% | higher time in every pair, beyond control spread |
| full VPM stack: wrap 12 paragraphs | 23906 | 29126 | 23.5% | 18.8% | 27.7% | 10.7% | higher time in every pair, beyond control spread |
| full VPM stack: lift 12 items | 21029 | 27284 | 31.6% | 49.2% | 28.5% | 5.1% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T08:42:40.760Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| split a checked task with explicit attrs | 1193 | 1175 | -2.1% | 0.1% | -2.5% | 6.1% | unestablished at this precision |
| full VPM stack: split a checked task with explicit attrs | 1196 | 1548 | 29.6% | 33.5% | 25.2% | 9.9% | higher time in every pair, beyond control spread |
| wrap 12 paragraphs | 16654 | 17160 | 2.8% | 2.8% | 3.5% | 3.1% | unestablished at this precision |
| split a list item (type array) | 1258 | 1291 | 1.6% | 2.3% | 1.6% | 6.7% | unestablished at this precision |
| sink six items under a predecessor | 1175 | 1278 | 8% | 10.4% | 8% | 5.5% | higher time in every pair, beyond control spread |
| lift 12 items out of a list | 16885 | 13449 | -20% | -20.7% | -16.9% | 5.6% | lower time in every pair, beyond control spread |
| lift a nested item with a following sibling | 3103 | 2899 | -6.6% | -4.8% | -6.6% | 3.4% | unestablished at this precision |
| split an empty nested item | 2629 | 3284 | 30.5% | 25.1% | 38.5% | 7.8% | higher time in every pair, beyond control spread |
| query whether an item can sink | 49 | 174 | 257.9% | 263.8% | 247.6% | 7.3% | higher time in every pair, beyond control spread |
| full VPM stack: wrap 12 paragraphs | 16676 | 27928 | 63.5% | 57.3% | 83.3% | 2.2% | higher time in every pair, beyond control spread |
| full VPM stack: lift 12 items | 17453 | 21406 | 30.5% | 30.5% | 27.8% | 4.6% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprosemirror-schema-list/bench/results/node-isolated.json node packages/vprosemirror-schema-list/bench/compare.cjs
OUTPUT=packages/vprosemirror-schema-list/bench/results/bun-isolated.json bun packages/vprosemirror-schema-list/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-schema-list results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
