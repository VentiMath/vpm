# vgraceful-fs measurements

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

Recorded 2026-12-29T02:26:21.599Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Worker source read | 75697 | 82666 | 21.7% | 45.9% | -12.8% | 12.2% | unestablished at this precision |
| Source directory | 40477 | 47677 | 1.6% | 24.4% | -8.4% | 5.5% | unestablished at this precision |
| 24 concurrent reads | 728929 | 642348 | -9% | -30% | 20.4% | 21.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T02:26:34.869Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Worker source read | 29995 | 34705 | 19% | 26.9% | 17.8% | 20.6% | unestablished at this precision |
| Source directory | 37977 | 41592 | 9.4% | 25.5% | 9.4% | 12.5% | unestablished at this precision |
| 24 concurrent reads | 288816 | 289177 | 0.1% | -0.6% | 2.1% | 7.9% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vgraceful-fs/bench/results/node-isolated.json node packages/vgraceful-fs/bench/compare.cjs
OUTPUT=packages/vgraceful-fs/bench/results/bun-isolated.json bun packages/vgraceful-fs/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vgraceful-fs results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
