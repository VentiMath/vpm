# vis-plain-object measurements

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

Recorded 2026-12-29T00:19:18.002Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Four worker records | 82 | 68 | -17.1% | -17.6% | -17.1% | 2.4% | lower time in every pair, beyond control spread |
| Mixed options | 153 | 305 | 97.1% | 96.9% | 101.2% | 1.1% | higher time in every pair, beyond control spread |
| Clone worker options with plain check only | 1762 | 1789 | 1.3% | 2.2% | 1.3% | 3.5% | unestablished at this precision |
| Clone worker options with both classifiers | 1767 | 946 | -46.6% | -46.2% | -46.6% | 1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T00:19:33.288Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Four worker records | 42 | 35 | -15.4% | -15% | -17.1% | 0.2% | lower time in every pair, beyond control spread |
| Mixed options | 91 | 145 | 59.2% | 59.2% | 58.4% | 1.6% | higher time in every pair, beyond control spread |
| Clone worker options with plain check only | 729 | 713 | -2.2% | -2.2% | -1.4% | 6.3% | unestablished at this precision |
| Clone worker options with both classifiers | 784 | 725 | -7.9% | -6% | -9.9% | 0.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vis-plain-object/bench/results/node-isolated.json node packages/vis-plain-object/bench/compare.cjs
OUTPUT=packages/vis-plain-object/bench/results/bun-isolated.json bun packages/vis-plain-object/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vis-plain-object results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
