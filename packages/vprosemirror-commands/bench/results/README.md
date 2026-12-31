# vprosemirror-commands measurements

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

Recorded 2026-12-31T08:38:22.506Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Backspace beside an isolated block | 979 | 892 | -8.6% | -8.8% | -8.6% | 0.5% | lower time in every pair, beyond control spread |
| split a paragraph | 1559 | 1218 | -21.6% | -21.1% | -22.8% | 2% | lower time in every pair, beyond control spread |
| join adjacent paragraphs | 931 | 743 | -20.1% | -19.8% | -20.7% | 0.5% | lower time in every pair, beyond control spread |
| toggle a stored cursor mark | 245 | 202 | -17.9% | -16.9% | -18.1% | 0.7% | lower time in every pair, beyond control spread |
| toggle a mark across a text range | 1034 | 1022 | -0.5% | -0.1% | -2% | 6.6% | unestablished at this precision |
| convert a paragraph to a heading | 1136 | 948 | -17.3% | -16.7% | -17.3% | 3.6% | lower time in every pair, beyond control spread |
| wrap a paragraph in a quote | 1146 | 675 | -41.2% | -41.1% | -41.8% | 4% | lower time in every pair, beyond control spread |
| split after deleting across list items | 3926 | 2538 | -36.4% | -34.9% | -40.3% | 8.3% | lower time in every pair, beyond control spread |
| query the Enter command chain | 1553 | 710 | -54.3% | -53.3% | -55.1% | 0.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T08:38:57.320Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Backspace beside an isolated block | 564 | 813 | 42.9% | 85.2% | 42% | 5.2% | higher time in every pair, beyond control spread |
| split a paragraph | 882 | 1017 | 15.1% | 32.6% | 15.1% | 26.1% | unestablished at this precision |
| join adjacent paragraphs | 590 | 763 | 29.1% | 34.3% | 28.2% | 6.5% | higher time in every pair, beyond control spread |
| toggle a stored cursor mark | 219 | 137 | -36.5% | -36.5% | -37.8% | 9% | lower time in every pair, beyond control spread |
| toggle a mark across a text range | 703 | 980 | 38.9% | 38.4% | 40.3% | 12% | higher time in every pair, beyond control spread |
| convert a paragraph to a heading | 741 | 916 | 24.4% | 24.2% | 25.4% | 6% | higher time in every pair, beyond control spread |
| wrap a paragraph in a quote | 649 | 654 | 1.1% | -7.2% | 1.2% | 14.8% | unestablished at this precision |
| split after deleting across list items | 2547 | 1917 | -24.1% | -36.8% | -24.1% | 16.1% | lower time in every pair, beyond control spread |
| query the Enter command chain | 940 | 566 | -39.6% | -39.5% | -41.2% | 16.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprosemirror-commands/bench/results/node-isolated.json node packages/vprosemirror-commands/bench/compare.cjs
OUTPUT=packages/vprosemirror-commands/bench/results/bun-isolated.json bun packages/vprosemirror-commands/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-commands results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
