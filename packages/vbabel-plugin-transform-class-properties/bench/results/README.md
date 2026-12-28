# vbabel-plugin-transform-class-properties measurements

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

Recorded 2026-12-28T20:52:53.488Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parameter properties | 1245303 | 1330357 | 7.1% | 13% | -1.1% | 13.1% | unestablished at this precision |
| Derived field order | 1299600 | 1281317 | 0% | 3.6% | 0% | 38% | unestablished at this precision |
| Static and instance fields | 482774 | 508962 | 5.7% | 3.9% | 7.6% | 5.9% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T20:53:10.357Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parameter properties | 1246880 | 1293816 | 7% | -15.1% | 7.9% | 13.6% | unestablished at this precision |
| Derived field order | 1271481 | 1359834 | 7.9% | 1.3% | 7.9% | 42.4% | unestablished at this precision |
| Static and instance fields | 439436 | 435255 | 0.9% | -3.4% | 1.2% | 10.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-plugin-transform-class-properties/bench/results/node-isolated.json node packages/vbabel-plugin-transform-class-properties/bench/compare.cjs
OUTPUT=packages/vbabel-plugin-transform-class-properties/bench/results/bun-isolated.json bun packages/vbabel-plugin-transform-class-properties/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-plugin-transform-class-properties results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
