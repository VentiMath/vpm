# vtiptap-extension-superscript measurements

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

Recorded 2026-12-29T23:17:26.601Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Configure and register schema | 192207 | 194957 | 0.6% | -5% | 18.4% | 12.3% | unestablished at this precision |
| Serialize marked text | 88 | 85 | -4.4% | -2.4% | -4.4% | 1.1% | unestablished at this precision |
| Toggle selected digit | 2464 | 2648 | 7.7% | 7.7% | 6.8% | 44.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-29T23:19:42.910Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Configure and register schema | 211642 | 202513 | -2.8% | 60% | -23.8% | 84.5% | unestablished at this precision |
| Serialize marked text | 625 | 330 | -34% | -7.5% | -66.1% | 516.8% | unestablished at this precision |
| Toggle selected digit | 3468 | 2589 | -17.2% | -13.2% | -17.2% | 40.7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-superscript/bench/results/node-isolated.json node packages/vtiptap-extension-superscript/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-superscript/bench/results/bun-isolated.json bun packages/vtiptap-extension-superscript/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-superscript results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
