# vky measurements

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

Recorded 2026-12-31T21:14:08.638Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| create client | 1637 | 741 | -56% | -56% | -54.4% | 5.4% | lower time in every pair, beyond control spread |
| GET JSON | 38993 | 23222 | -37.1% | -36.1% | -37.1% | 12.9% | lower time in every pair, beyond control spread |
| POST JSON | 58283 | 27413 | -50.2% | -51.4% | -50.2% | 13.2% | lower time in every pair, beyond control spread |
| HTTP error JSON | 51730 | 28636 | -41.4% | -41.4% | -48.2% | 11.9% | lower time in every pair, beyond control spread |
| retry 503 | 1329192 | 45413 | -96.5% | -96.5% | -96.6% | 14.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T21:14:50.856Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| create client | 852 | 377 | -58.2% | -58.2% | -55.9% | 19.3% | lower time in every pair, beyond control spread |
| GET JSON | 13049 | 9995 | -27.3% | -28.5% | -15.5% | 2.7% | lower time in every pair, beyond control spread |
| POST JSON | 14251 | 10201 | -30.1% | -42% | -25.1% | 8% | lower time in every pair, beyond control spread |
| HTTP error JSON | 21596 | 14140 | -39% | -39% | -37.9% | 6.6% | lower time in every pair, beyond control spread |
| retry 503 | 1233226 | 18085 | -98.6% | -98.6% | -98.5% | 4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vky/bench/results/node-isolated.json node packages/vky/bench/compare.cjs
OUTPUT=packages/vky/bench/results/bun-isolated.json bun packages/vky/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vky results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
