# vbabel-compat-data measurements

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

Recorded 2026-12-29T06:05:42.218Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Choose transforms for production browsers | 351879 | 359296 | 1.2% | 2.2% | 0.5% | 1.6% | unestablished at this precision |
| Choose transforms for development browsers | 135321 | 135414 | 0.9% | 1.6% | 0.9% | 2.3% | unestablished at this precision |
| Intersect native module support with browser targets | 6981 | 6906 | -1.1% | -1.1% | 0% | 1.6% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T06:05:54.944Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Choose transforms for production browsers | 259277 | 259674 | -0.6% | -0.4% | -0.6% | 3.3% | unestablished at this precision |
| Choose transforms for development browsers | 101967 | 100969 | -1% | -11.3% | 1.3% | 1.2% | unestablished at this precision |
| Intersect native module support with browser targets | 4848 | 4890 | 1.2% | -12.2% | 5.8% | 3.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-compat-data/bench/results/node-isolated.json node packages/vbabel-compat-data/bench/compare.cjs
OUTPUT=packages/vbabel-compat-data/bench/results/bun-isolated.json bun packages/vbabel-compat-data/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-compat-data results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
