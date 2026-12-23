# vcsstools-css-syntax-patches-for-csstree measurements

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

Recorded 2026-12-23T02:58:36.009Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fork CSS Tree and check display | 2625375 | 1572260 | -38% | -39.7% | -38% | 18.3% | lower time in every pair, beyond control spread |
| Calendar grid | 4215 | 4134 | -1.8% | -1.9% | -1.8% | 2.9% | unestablished at this precision |
| Chip foreground | 727 | 727 | 0% | 2.1% | -2.4% | 15.9% | unestablished at this precision |
| Relative color | 4253 | 4692 | 9.3% | 10.7% | 9.3% | 3% | higher time in every pair, beyond control spread |
| Invalid row | 14936 | 14888 | 0.9% | 2.1% | -0.3% | 28.1% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-23T02:58:57.048Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fork CSS Tree and check display | 908760 | 624915 | -30.9% | -32.9% | -30.1% | 47.9% | unestablished at this precision |
| Calendar grid | 3317 | 3642 | 10% | 10% | 49.3% | 6.4% | unestablished at this precision |
| Chip foreground | 693 | 679 | 1.2% | -1.5% | 1.2% | 8.7% | unestablished at this precision |
| Relative color | 3307 | 3462 | 4.9% | 4.4% | 8.2% | 35.9% | unestablished at this precision |
| Invalid row | 5686 | 5650 | -0.7% | 0.3% | -1.4% | 8.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcsstools-css-syntax-patches-for-csstree/bench/results/node-isolated.json node packages/vcsstools-css-syntax-patches-for-csstree/bench/compare.cjs
OUTPUT=packages/vcsstools-css-syntax-patches-for-csstree/bench/results/bun-isolated.json bun packages/vcsstools-css-syntax-patches-for-csstree/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcsstools-css-syntax-patches-for-csstree results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
