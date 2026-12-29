# vbabel-parser measurements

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

Recorded 2026-12-29T23:53:45.759Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CLI handlers | 48566 | 60270 | 26.5% | 22.8% | 30% | 8.4% | higher time in every pair, beyond control spread |
| Typed document writes | 64709 | 77842 | 18.3% | 19.2% | 18.1% | 12% | higher time in every pair, beyond control spread |
| JSX with nested callbacks | 10644 | 11431 | 7.4% | 10% | 6.2% | 5.5% | higher time in every pair, beyond control spread |
| TSX codemod source | 10665 | 13251 | 25.1% | 24.3% | 26.2% | 7.6% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-29T23:54:01.576Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CLI handlers | 49380 | 54621 | 10.6% | 10.8% | 10.6% | 11.6% | unestablished at this precision |
| Typed document writes | 95807 | 79151 | -19.6% | -26.4% | -6% | 15.4% | unestablished at this precision |
| JSX with nested callbacks | 14979 | 12310 | -14.9% | -25.9% | -12.4% | 9.5% | lower time in every pair, beyond control spread |
| TSX codemod source | 14956 | 14381 | -3.2% | 1.7% | -8.3% | 47.9% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-parser/bench/results/node-isolated.json node packages/vbabel-parser/bench/compare.cjs
OUTPUT=packages/vbabel-parser/bench/results/bun-isolated.json bun packages/vbabel-parser/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-parser results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
