# vbabel-plugin-transform-nullish-coalescing-operator measurements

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

Recorded 2026-12-28T08:15:42.040Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Falsy property | 76109 | 73944 | -2.9% | 3.7% | -5.7% | 2.8% | unestablished at this precision |
| Fallback sequence | 111894 | 99283 | -10.7% | -8.2% | -11.3% | 6.3% | unestablished at this precision |
| Mixed defaults | 135649 | 138375 | 2.1% | 5.3% | -0.9% | 3.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T08:15:55.797Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Falsy property | 48344 | 48849 | 0.8% | 4.3% | -0.3% | 19.1% | unestablished at this precision |
| Fallback sequence | 82266 | 70938 | -13.6% | -13.6% | -13.2% | 16.8% | unestablished at this precision |
| Mixed defaults | 105516 | 101449 | -4.3% | -7.4% | -4.3% | 5.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-plugin-transform-nullish-coalescing-operator/bench/results/node-isolated.json node packages/vbabel-plugin-transform-nullish-coalescing-operator/bench/compare.cjs
OUTPUT=packages/vbabel-plugin-transform-nullish-coalescing-operator/bench/results/bun-isolated.json bun packages/vbabel-plugin-transform-nullish-coalescing-operator/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-plugin-transform-nullish-coalescing-operator results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
