# vtiptap-extension-list measurements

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

Recorded 2026-12-31T07:19:56.290Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build list schema | 162037 | 154993 | -4.6% | -5.6% | -2.6% | 3.2% | unestablished at this precision |
| Wrap three paragraphs in bullets | 78941 | 78362 | 0.1% | -1.2% | 0.1% | 4% | unestablished at this precision |
| Wrap three paragraphs in numbers | 77126 | 75761 | -0.3% | -16.7% | -0.3% | 4.3% | unestablished at this precision |
| Paste a lettered list across z to aa | 507 | 626 | 25.7% | 24.6% | 25.7% | 1.4% | higher time in every pair, beyond control spread |
| Parse a numbered clipboard list | 374 | 355 | -4.2% | -4.2% | -3.3% | 1.3% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T07:20:16.348Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build list schema | 170180 | 170747 | 0.2% | 3% | -1.8% | 5.1% | unestablished at this precision |
| Wrap three paragraphs in bullets | 65829 | 73949 | 18.9% | 21.9% | 9.9% | 17.9% | unestablished at this precision |
| Wrap three paragraphs in numbers | 71506 | 66335 | -6.5% | -17.3% | 12% | 12% | unestablished at this precision |
| Paste a lettered list across z to aa | 489 | 542 | 10.8% | 21.7% | -0.5% | 9.7% | unestablished at this precision |
| Parse a numbered clipboard list | 386 | 344 | -9.4% | -8.3% | -9.4% | 13.9% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-list/bench/results/node-isolated.json node packages/vtiptap-extension-list/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-list/bench/results/bun-isolated.json bun packages/vtiptap-extension-list/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-list results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
