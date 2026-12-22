# vredent measurements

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

Recorded 2026-12-22T01:31:43.951Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Unindented link | 164 | 101 | -38.3% | -36.2% | -39.6% | 0.1% | lower time in every pair, beyond control spread |
| Matcher detail | 649 | 532 | -17% | -18.4% | -17% | 7.3% | lower time in every pair, beyond control spread |
| 96 indented lines | 8701 | 7676 | -12.2% | -12.3% | -9.9% | 9% | unestablished at this precision |
| Jest DOM attribute mismatch | 1471 | 1297 | -11.8% | -12.3% | -10.3% | 5.8% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-22T01:32:03.363Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Unindented link | 201 | 128 | -35% | -32.3% | -35% | 11.3% | lower time in every pair, beyond control spread |
| Matcher detail | 705 | 570 | -22.8% | -38.3% | -2% | 13.6% | unestablished at this precision |
| 96 indented lines | 8282 | 5946 | -25.8% | -27.3% | -25.8% | 15.2% | lower time in every pair, beyond control spread |
| Jest DOM attribute mismatch | 1261 | 990 | -19% | -25.1% | -18.6% | 6.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vredent/bench/results/node-isolated.json node packages/vredent/bench/compare.cjs
OUTPUT=packages/vredent/bench/results/bun-isolated.json bun packages/vredent/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vredent results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
