# vkeycode measurements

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

Recorded 2026-12-31T23:00:45.659Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Messenger Escape | 6 | 6 | -2.2% | 5.1% | -9% | 8.2% | unestablished at this precision |
| Messenger ordinary key | 10 | 10 | 0.8% | 5.6% | -6.4% | 5.9% | unestablished at this precision |
| Named key | 39 | 36 | -8.7% | -7.4% | -9.6% | 35.1% | unestablished at this precision |
| Event predicate | 24 | 22 | -7.3% | -6.3% | -8% | 4.4% | unestablished at this precision |
| Panel sequence (8 events) | 54 | 55 | 1.9% | 2.9% | 0.2% | 4.3% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T23:01:02.647Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Messenger Escape | 5 | 6 | 12.6% | 10.8% | 13.4% | 2.1% | higher time in every pair, beyond control spread |
| Messenger ordinary key | 6 | 6 | 5.9% | 5.1% | 6.6% | 2.3% | higher time in every pair, beyond control spread |
| Named key | 35 | 34 | -3% | -1.5% | -3.3% | 5.2% | unestablished at this precision |
| Event predicate | 5 | 6 | 10.3% | 10% | 10.4% | 1.5% | higher time in every pair, beyond control spread |
| Panel sequence (8 events) | 59 | 39 | -34.1% | -35.3% | -33.8% | 4.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vkeycode/bench/results/node-isolated.json node packages/vkeycode/bench/compare.cjs
OUTPUT=packages/vkeycode/bench/results/bun-isolated.json bun packages/vkeycode/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vkeycode results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
