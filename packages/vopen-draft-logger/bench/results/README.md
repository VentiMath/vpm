# vopen-draft-logger measurements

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

Recorded 2026-12-23T21:10:52.372Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Child logger | 493 | 483 | -1.4% | -0.7% | -2.2% | 15.8% | unestablished at this precision |
| Silent request | 8 | 7 | -9.7% | 59.2% | -44.2% | 20.5% | unestablished at this precision |
| Request setup | 499 | 501 | -0.2% | 1% | -0.2% | 6.3% | unestablished at this precision |
| Enabled callback | 5 | 5 | 9.5% | 29.7% | -9.8% | 18.6% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-23T21:11:04.861Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Child logger | 6 | 7 | 13.5% | 5.9% | 15.4% | 117.3% | unestablished at this precision |
| Silent request | 3 | 6 | 97.6% | 96.9% | 97.6% | 4.5% | higher time in every pair, beyond control spread |
| Request setup | 8 | 10 | 27.7% | 25.5% | 36.3% | 11.5% | higher time in every pair, beyond control spread |
| Enabled callback | 4 | 3 | -9.2% | 204.8% | -61.5% | 75.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vopen-draft-logger/bench/results/node-isolated.json node packages/vopen-draft-logger/bench/compare.cjs
OUTPUT=packages/vopen-draft-logger/bench/results/bun-isolated.json bun packages/vopen-draft-logger/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vopen-draft-logger results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
