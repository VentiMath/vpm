# vopen-draft-deferred-promise measurements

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

Recorded 2026-12-22T12:12:59.025Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Resolve intercepted response | 758 | 241 | -68.7% | -69.2% | -68.1% | 20.8% | lower time in every pair, beyond control spread |
| Abort | 1578 | 172 | -88.8% | -89.1% | -88.8% | 146.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T12:13:08.348Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Resolve intercepted response | 601 | 382 | -33.1% | -23.4% | -33.1% | 3% | unestablished at this precision |
| Abort | 1128 | 263 | -76.2% | -77.6% | -75.4% | 9.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vopen-draft-deferred-promise/bench/results/node-isolated.json node packages/vopen-draft-deferred-promise/bench/compare.cjs
OUTPUT=packages/vopen-draft-deferred-promise/bench/results/bun-isolated.json bun packages/vopen-draft-deferred-promise/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vopen-draft-deferred-promise results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
