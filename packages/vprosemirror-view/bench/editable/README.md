# vprosemirror-view measurements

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

Recorded 2026-12-31T07:52:07.607Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| mount and destroy 32 editable paragraphs | 558607 | 541055 | 2.1% | -6.2% | 23.8% | 31.1% | unestablished at this precision |
| dispatch one character replacement in 32 paragraphs | 61704 | 68931 | 3.2% | 80.3% | 3.2% | 38.3% | unestablished at this precision |
| update an unfocused text selection | 63450 | 68803 | 22.5% | 52.6% | 14.9% | 32.7% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T07:52:51.423Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| mount and destroy 32 editable paragraphs | 251316 | 448589 | 91.2% | -43.1% | 196.2% | 80.6% | unestablished at this precision |
| dispatch one character replacement in 32 paragraphs | 117833 | 257932 | 53.4% | 41.3% | 58.2% | 18.6% | unestablished at this precision |
| update an unfocused text selection | 243901 | 254949 | 22.9% | 11.8% | 22.9% | 37.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/editable.cjs:

```sh
OUTPUT=packages/vprosemirror-view/bench/editable/node-isolated.json node packages/vprosemirror-view/bench/editable.cjs
OUTPUT=packages/vprosemirror-view/bench/editable/bun-isolated.json bun packages/vprosemirror-view/bench/editable.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-view editable editable.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
