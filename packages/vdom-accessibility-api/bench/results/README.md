# vdom-accessibility-api measurements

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

Recorded 2026-12-21T20:45:59.357Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Reader navigation (8 names) | 4429068 | 2414588 | -46.6% | -45.6% | -46.6% | 1.6% | lower time in every pair, beyond control spread |
| Contest form (6 names) | 704963 | 607888 | -13.8% | -9.5% | -15.7% | 1.6% | lower time in every pair, beyond control spread |
| Scratchpad toolbar (5 names) | 301764 | 305455 | 1.6% | 3% | -1.4% | 0.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-21T20:46:18.080Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Reader navigation (8 names) | 2523005 | 1342935 | -46.8% | -57.1% | -46.7% | 5.2% | lower time in every pair, beyond control spread |
| Contest form (6 names) | 429317 | 407689 | -10.2% | -10.2% | 1.3% | 5.3% | unestablished at this precision |
| Scratchpad toolbar (5 names) | 175226 | 173744 | -0.3% | -0.3% | 0.8% | 0.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vdom-accessibility-api/bench/results/node-isolated.json node packages/vdom-accessibility-api/bench/compare.cjs
OUTPUT=packages/vdom-accessibility-api/bench/results/bun-isolated.json bun packages/vdom-accessibility-api/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vdom-accessibility-api results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
