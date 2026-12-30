# vtiptap-extension-task-list measurements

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

Recorded 2026-12-30T01:33:20.103Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build a checklist schema | 221485 | 225348 | 1.4% | 1.4% | -0.4% | 24.9% | unestablished at this precision |
| Serialize a checklist container | 162 | 159 | -1.7% | -2.5% | 0.7% | 6.5% | unestablished at this precision |
| Reload three tasks from JSON | 1324 | 1314 | 0.5% | 3.1% | -3.9% | 9.1% | unestablished at this precision |
| Wrap three selected paragraphs | 5034 | 4742 | -4.1% | -5.5% | 6.1% | 69% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T01:33:37.611Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build a checklist schema | 247378 | 228990 | -5.1% | -5.1% | -4.8% | 34.8% | unestablished at this precision |
| Serialize a checklist container | 368 | 403 | 8.3% | 7.1% | 23.6% | 39.9% | unestablished at this precision |
| Reload three tasks from JSON | 666 | 714 | 5.2% | 1.8% | 30.3% | 39.1% | unestablished at this precision |
| Wrap three selected paragraphs | 3540 | 2956 | -14% | 4.7% | -23.2% | 11.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-task-list/bench/results/node-isolated.json node packages/vtiptap-extension-task-list/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-task-list/bench/results/bun-isolated.json bun packages/vtiptap-extension-task-list/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-task-list results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
