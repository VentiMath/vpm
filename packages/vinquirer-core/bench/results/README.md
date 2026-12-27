# vinquirer-core measurements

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

Recorded 2026-12-27T02:37:14.443Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Default answer at 80 columns | 248429 | 104605 | -58.7% | -68.2% | -55.5% | 65.7% | unestablished at this precision |
| Decline at 12 columns | 266484 | 119880 | -57.5% | -65.9% | -53.9% | 50.6% | unestablished at this precision |
| Typed yes at 45 columns | 363326 | 126859 | -65.1% | -61.6% | -65.1% | 10.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T02:37:28.505Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Default answer at 80 columns | 120357 | 57064 | -51.5% | -46.7% | -52.5% | 27.1% | lower time in every pair, beyond control spread |
| Decline at 12 columns | 141830 | 84688 | -46.8% | -47% | -40.8% | 19.4% | lower time in every pair, beyond control spread |
| Typed yes at 45 columns | 209195 | 100850 | -51.3% | -55.1% | -40.4% | 8.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vinquirer-core/bench/results/node-isolated.json node packages/vinquirer-core/bench/compare.cjs
OUTPUT=packages/vinquirer-core/bench/results/bun-isolated.json bun packages/vinquirer-core/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vinquirer-core results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
