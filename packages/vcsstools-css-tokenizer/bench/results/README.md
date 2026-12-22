# vcsstools-css-tokenizer measurements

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

Recorded 2026-12-22T21:21:31.236Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Chart color | 528 | 514 | -2.5% | -2.6% | -2.5% | 10.2% | unestablished at this precision |
| Theme fallback | 806 | 799 | 0% | 0.3% | -6.3% | 3.4% | unestablished at this precision |
| Sizing expression | 1100 | 1132 | 2.9% | 3.3% | 0.6% | 0.3% | unestablished at this precision |
| Layered values | 6864 | 7282 | 5.4% | 5.4% | 13.1% | 6.9% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T21:21:46.954Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Chart color | 633 | 499 | -21.9% | -22.8% | -17.5% | 1% | lower time in every pair, beyond control spread |
| Theme fallback | 877 | 822 | -7.7% | 4% | -18.4% | 11.7% | unestablished at this precision |
| Sizing expression | 1380 | 1168 | -14.8% | -14.8% | -18.3% | 8.3% | unestablished at this precision |
| Layered values | 9085 | 8920 | -1.7% | 7.3% | -5.5% | 9.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcsstools-css-tokenizer/bench/results/node-isolated.json node packages/vcsstools-css-tokenizer/bench/compare.cjs
OUTPUT=packages/vcsstools-css-tokenizer/bench/results/bun-isolated.json bun packages/vcsstools-css-tokenizer/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcsstools-css-tokenizer results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
