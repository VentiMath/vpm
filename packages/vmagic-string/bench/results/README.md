# vmagic-string measurements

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

Recorded 2026-12-29T21:21:24.443Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Unchanged utility CSS | 4056 | 4369 | 4.9% | 4.9% | 19.5% | 13.5% | unestablished at this precision |
| Sparse media rewrites | 17075 | 5951 | -62.9% | -62.9% | -61.4% | 21.2% | lower time in every pair, beyond control spread |
| Boundary source map | 39213 | 94352 | 159.5% | 154.9% | 159.5% | 27.5% | higher time in every pair, beyond control spread |
| Tailwind optimize with map | 117742 | 118508 | 3.5% | -1.9% | 44.5% | 18% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-29T21:21:47.282Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Unchanged utility CSS | 4554 | 4690 | 3.5% | -5% | 38.8% | 2.1% | unestablished at this precision |
| Sparse media rewrites | 19335 | 8202 | -60% | -60% | -52.7% | 26.5% | lower time in every pair, beyond control spread |
| Boundary source map | 34784 | 99629 | 172.3% | 120.6% | 248% | 42.8% | higher time in every pair, beyond control spread |
| Tailwind optimize with map | 116647 | 140637 | 23.7% | 26.1% | 23.7% | 81.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmagic-string/bench/results/node-isolated.json node packages/vmagic-string/bench/compare.cjs
OUTPUT=packages/vmagic-string/bench/results/bun-isolated.json bun packages/vmagic-string/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmagic-string results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
