# vutil-deprecate measurements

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

Recorded 2026-12-21T03:40:29.523Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 35 parser registrations | 20645 | 20536 | 0% | -2.4% | 0.6% | 3.5% | unestablished at this precision |
| Browser first call | 30 | 36 | 20.7% | 22.6% | 20.7% | 2.3% | higher time in every pair, beyond control spread |
| Browser repeated call | 6 | 6 | -0.3% | 16.5% | -16.3% | 21% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-21T03:40:40.201Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 35 parser registrations | 9597 | 9503 | -2.8% | -5.9% | -0.3% | 5.1% | unestablished at this precision |
| Browser first call | 16 | 15 | 3.9% | -15.4% | 27% | 16.6% | unestablished at this precision |
| Browser repeated call | 5 | 4 | -13.6% | -27.8% | 16.2% | 29.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vutil-deprecate/bench/results/node-isolated.json node packages/vutil-deprecate/bench/compare.cjs
OUTPUT=packages/vutil-deprecate/bench/results/bun-isolated.json bun packages/vutil-deprecate/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vutil-deprecate results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
