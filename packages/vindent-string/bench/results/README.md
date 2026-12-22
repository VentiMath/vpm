# vindent-string measurements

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

Recorded 2026-12-22T01:03:35.897Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Two-line expected value | 114 | 105 | -7.3% | -7.3% | 8% | 1.8% | unestablished at this precision |
| Multiline element diagnostic | 4486 | 3161 | -30.3% | -29.4% | -32% | 44.9% | unestablished at this precision |
| Redent matcher value | 513 | 494 | -3.1% | -3.1% | -3.8% | 26.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T01:03:49.216Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Two-line expected value | 107 | 102 | -4.9% | -2.7% | -7.9% | 10.6% | unestablished at this precision |
| Multiline element diagnostic | 3136 | 2869 | -8.1% | -5.6% | -9.9% | 14.3% | unestablished at this precision |
| Redent matcher value | 407 | 494 | 19.2% | 30.8% | 19.2% | 27.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vindent-string/bench/results/node-isolated.json node packages/vindent-string/bench/compare.cjs
OUTPUT=packages/vindent-string/bench/results/bun-isolated.json bun packages/vindent-string/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vindent-string results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
