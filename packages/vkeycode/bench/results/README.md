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

Recorded 2026-12-16T12:28:32.635Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Messenger Escape | 6 | 6 | -3.9% | 3.6% | -10% | 7% | unestablished at this precision |
| Messenger ordinary key | 10 | 10 | -0.6% | 5.2% | -6.2% | 7.2% | unestablished at this precision |
| Named key | 39 | 35 | -11.9% | -14% | -11.3% | 4.4% | lower time in every pair, beyond control spread |
| Event predicate | 24 | 22 | -8.6% | -4.8% | -12.9% | 6.3% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-16T12:28:45.912Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Messenger Escape | 5 | 6 | 6.9% | 6.9% | 7% | 1.1% | higher time in every pair, beyond control spread |
| Messenger ordinary key | 6 | 6 | 0.2% | 9.2% | 0% | 0.2% | unestablished at this precision |
| Named key | 35 | 34 | -1.9% | 1.8% | -6.2% | 3.4% | unestablished at this precision |
| Event predicate | 6 | 6 | 8.6% | 19.8% | -3.2% | 11.1% | unestablished at this precision |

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
