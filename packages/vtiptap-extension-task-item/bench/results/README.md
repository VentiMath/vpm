# vtiptap-extension-task-item measurements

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

Recorded 2026-12-30T01:28:02.234Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build a nested checklist schema | 222401 | 222930 | -1.4% | -1.9% | -1.4% | 13.6% | unestablished at this precision |
| Read four checkbox attributes | 172 | 172 | -0.4% | 0.1% | -2.7% | 10.9% | unestablished at this precision |
| Serialize a completed task | 474 | 458 | -3.6% | -3.6% | -5.8% | 7.6% | unestablished at this precision |
| Toggle a row in the host document | 1102 | 1093 | 0.8% | -1.1% | 0.8% | 3.2% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T01:28:18.198Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build a nested checklist schema | 212521 | 212420 | 0% | 3.9% | -1.1% | 4.6% | unestablished at this precision |
| Read four checkbox attributes | 265 | 297 | 12.2% | 5.5% | 14.4% | 24.1% | unestablished at this precision |
| Serialize a completed task | 564 | 712 | 20.3% | 15.9% | 20.3% | 48.2% | unestablished at this precision |
| Toggle a row in the host document | 590 | 603 | 2.3% | -15.4% | 15.9% | 23.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-task-item/bench/results/node-isolated.json node packages/vtiptap-extension-task-item/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-task-item/bench/results/bun-isolated.json bun packages/vtiptap-extension-task-item/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-task-item results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
