# vtiptap-extensions measurements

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

Recorded 2026-12-30T09:58:18.130Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Set up history and cursor plugins | 588 | 590 | 1.1% | 1.8% | -1.4% | 0.6% | unestablished at this precision |
| Undo a typed answer | 1482 | 1478 | 6.6% | 19.3% | 1.9% | 10.5% | unestablished at this precision |
| Undo and redo toolbar queries | 12 | 12 | -1.3% | -1.5% | -1.3% | 2.1% | unestablished at this precision |
| Append a paragraph after a heading | 2847 | 2883 | 3.3% | 7.8% | -8.7% | 5.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T09:58:36.640Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Set up history and cursor plugins | 597 | 557 | -6.9% | -6.7% | -6.9% | 10.4% | unestablished at this precision |
| Undo a typed answer | 872 | 874 | -2.1% | -6.5% | 4.5% | 21.9% | unestablished at this precision |
| Undo and redo toolbar queries | 27 | 18 | -33.5% | -22.4% | -38.7% | 8.6% | lower time in every pair, beyond control spread |
| Append a paragraph after a heading | 1875 | 1911 | -1.5% | -5.4% | 12% | 23.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extensions/bench/results/node-isolated.json node packages/vtiptap-extensions/bench/compare.cjs
OUTPUT=packages/vtiptap-extensions/bench/results/bun-isolated.json bun packages/vtiptap-extensions/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extensions results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
