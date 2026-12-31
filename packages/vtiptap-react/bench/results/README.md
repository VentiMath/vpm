# vtiptap-react measurements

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

Recorded 2026-12-31T05:23:26.558Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent rerender | 2990 | 2245 | -25.1% | -27.6% | -22.3% | 9.2% | lower time in every pair, beyond control spread |
| Move selection and update toolbar | 26936 | 26751 | -4.1% | -5% | 0.3% | 12.8% | unestablished at this precision |
| Type and undo | 75076 | 77918 | 1.7% | -0.3% | 5.4% | 10.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T05:23:41.130Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parent rerender | 2655 | 2582 | -2.8% | -4% | 0.2% | 3.2% | unestablished at this precision |
| Move selection and update toolbar | 18741 | 15848 | -3.2% | -16.1% | -3.2% | 3.3% | unestablished at this precision |
| Type and undo | 64466 | 62584 | -3.6% | -3.6% | -2.8% | 5.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-react/bench/results/node-isolated.json node packages/vtiptap-react/bench/compare.cjs
OUTPUT=packages/vtiptap-react/bench/results/bun-isolated.json bun packages/vtiptap-react/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-react results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
