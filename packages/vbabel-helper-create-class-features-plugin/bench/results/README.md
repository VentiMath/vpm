# vbabel-helper-create-class-features-plugin measurements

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

Recorded 2026-12-28T20:52:08.547Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parameter properties | 1788323 | 2641594 | 45.6% | 115.7% | 39.2% | 27.6% | unestablished at this precision |
| Derived field order | 1493596 | 2542622 | 73.3% | 73.3% | 141.8% | 10.2% | unestablished at this precision |
| Static and instance fields | 524133 | 931618 | 77.4% | 183.2% | 23.8% | 17.3% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T20:52:27.552Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parameter properties | 1791076 | 1739716 | -16% | -0.7% | -16% | 9.3% | unestablished at this precision |
| Derived field order | 1658797 | 1633769 | 11.7% | 5.4% | 11.7% | 20.1% | unestablished at this precision |
| Static and instance fields | 585611 | 451216 | -19% | -21.2% | -19% | 29% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helper-create-class-features-plugin/bench/results/node-isolated.json node packages/vbabel-helper-create-class-features-plugin/bench/compare.cjs
OUTPUT=packages/vbabel-helper-create-class-features-plugin/bench/results/bun-isolated.json bun packages/vbabel-helper-create-class-features-plugin/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helper-create-class-features-plugin results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
