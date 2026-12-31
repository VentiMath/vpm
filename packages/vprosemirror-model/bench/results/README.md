# vprosemirror-model measurements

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

Recorded 2026-12-31T08:23:44.150Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct editor schema | 17703 | 16254 | -5.8% | -10.7% | 13.9% | 14.5% | unestablished at this precision |
| read 80-paragraph JSON document | 32527 | 12806 | -60.5% | -61.9% | -59.7% | 0.5% | lower time in every pair, beyond control spread |
| resolve varied document positions | 392 | 194 | -50.2% | -52.5% | -48.7% | 12.3% | lower time in every pair, beyond control spread |
| resolve repeated cached position | 18 | 16 | -10.6% | -8.6% | -11.2% | 5% | lower time in every pair, beyond control spread |
| insert text in 80-paragraph document | 836 | 400 | -52.1% | -52.6% | -52.1% | 1.4% | lower time in every pair, beyond control spread |
| delete across paragraph boundaries | 2435 | 2892 | 18.5% | 19.2% | 17.8% | 4% | higher time in every pair, beyond control spread |
| parse rich HTML (JSDOM) | 25116 | 27390 | 9.4% | 11% | 9.2% | 3.2% | higher time in every pair, beyond control spread |
| serialize rich fragment (JSDOM) | 26406 | 28273 | 7.4% | 12.4% | 7.3% | 10.6% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T08:24:18.778Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct editor schema | 11998 | 6524 | -45.8% | -45.8% | -56.4% | 7.7% | lower time in every pair, beyond control spread |
| read 80-paragraph JSON document | 24616 | 16060 | -33.8% | -33.1% | -48.6% | 35% | unestablished at this precision |
| resolve varied document positions | 330 | 413 | 21.9% | 24.2% | 10.2% | 3.2% | unestablished at this precision |
| resolve repeated cached position | 7 | 7 | -3.7% | -2.6% | -5.3% | 5.8% | unestablished at this precision |
| insert text in 80-paragraph document | 608 | 485 | -21.3% | -21.2% | -33.2% | 22.5% | unestablished at this precision |
| delete across paragraph boundaries | 2047 | 3346 | 61.8% | 61.8% | 35.2% | 14.8% | unestablished at this precision |
| parse rich HTML (JSDOM) | 10645 | 12624 | 19.7% | 19.7% | 63.9% | 49.5% | unestablished at this precision |
| serialize rich fragment (JSDOM) | 13794 | 14534 | 11.9% | 11.9% | 51.6% | 112.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprosemirror-model/bench/results/node-isolated.json node packages/vprosemirror-model/bench/compare.cjs
OUTPUT=packages/vprosemirror-model/bench/results/bun-isolated.json bun packages/vprosemirror-model/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-model results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
