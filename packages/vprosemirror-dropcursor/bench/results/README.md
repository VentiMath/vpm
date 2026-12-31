# vprosemirror-dropcursor measurements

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

Recorded 2026-12-31T00:13:55.396Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create the drop plugin | 55 | 54 | -1.3% | -4% | 1.6% | 0.9% | unestablished at this precision |
| Attach and remove drag handlers | 176 | 178 | -1% | -6.9% | 7.2% | 4.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T00:14:04.701Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create the drop plugin | 53 | 57 | 7.4% | -13.1% | 12.7% | 1.6% | unestablished at this precision |
| Attach and remove drag handlers | 186 | 187 | -0.6% | -10.4% | -0.6% | 15.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprosemirror-dropcursor/bench/results/node-isolated.json node packages/vprosemirror-dropcursor/bench/compare.cjs
OUTPUT=packages/vprosemirror-dropcursor/bench/results/bun-isolated.json bun packages/vprosemirror-dropcursor/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-dropcursor results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
