# vnode-releases measurements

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

Recorded 2026-12-29T06:38:51.495Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode both JSON tables and collect Node versions | 134754 | 50770 | -61.8% | -62.1% | -61.8% | 5.7% | lower time in every pair, beyond control spread |
| Resolve the production browser query | 90307 | 92609 | -0.7% | 1% | -0.7% | 0.4% | unestablished at this precision |
| Resolve the development browser query | 33784 | 33584 | -2.6% | 0.2% | -2.7% | 1.9% | unestablished at this precision |
| Select the last three major Node lines | 103031 | 101651 | 0.7% | -2.7% | 3.6% | 5.4% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T06:39:08.542Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode both JSON tables and collect Node versions | 96950 | 40473 | -58.1% | -57.5% | -59.1% | 12.8% | lower time in every pair, beyond control spread |
| Resolve the production browser query | 71975 | 71810 | 0.3% | -0.4% | 0.3% | 12.1% | unestablished at this precision |
| Resolve the development browser query | 24974 | 24914 | -1% | -3.2% | 0.4% | 17.3% | unestablished at this precision |
| Select the last three major Node lines | 72224 | 73795 | 0.5% | -2.3% | 3.9% | 30.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vnode-releases/bench/results/node-isolated.json node packages/vnode-releases/bench/compare.cjs
OUTPUT=packages/vnode-releases/bench/results/bun-isolated.json bun packages/vnode-releases/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vnode-releases results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
