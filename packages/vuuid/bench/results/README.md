# vuuid measurements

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

Recorded 2026-12-31T22:19:20.923Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| native v4 | 138 | 134 | -3.9% | -2% | -3.9% | 0.4% | unestablished at this precision |
| v4 custom random bytes | 115 | 160 | 39.1% | 41.7% | 36.8% | 2.8% | higher time in every pair, beyond control spread |
| v1 explicit fields | 143 | 247 | 74.9% | 75.5% | 70.9% | 0.8% | higher time in every pair, beyond control spread |
| v3 short | 1291 | 1155 | -12.3% | -13.1% | -10.4% | 6.7% | lower time in every pair, beyond control spread |
| v3 4KiB | 32707 | 7137 | -78.2% | -78.2% | -78.1% | 1.4% | lower time in every pair, beyond control spread |
| v5 short | 1270 | 1153 | -8.3% | -8.3% | -8.9% | 7.2% | unestablished at this precision |
| v5 4KiB | 28483 | 2906 | -89.8% | -89.8% | -89.8% | 7.4% | lower time in every pair, beyond control spread |
| parse | 257 | 137 | -46.7% | -46% | -47% | 0.6% | lower time in every pair, beyond control spread |
| stringify bytes | 237 | 284 | 19% | 34.9% | 16.8% | 1.3% | higher time in every pair, beyond control spread |
| validate | 66 | 65 | -1.9% | 4.1% | -3.8% | 0.8% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T22:20:05.600Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| native v4 | 43 | 42 | -1.8% | -2.9% | -0.9% | 0.3% | unestablished at this precision |
| v4 custom random bytes | 50 | 110 | 120.3% | 114.2% | 123.8% | 7.3% | higher time in every pair, beyond control spread |
| v1 explicit fields | 85 | 141 | 66.3% | 65.2% | 66.3% | 5% | higher time in every pair, beyond control spread |
| v3 short | 602 | 480 | -20.3% | -21.4% | -19.2% | 1.4% | lower time in every pair, beyond control spread |
| v3 4KiB | 36467 | 6723 | -81.5% | -81.7% | -81.2% | 1.4% | lower time in every pair, beyond control spread |
| v5 short | 539 | 415 | -22.5% | -22.5% | -16.4% | 1% | lower time in every pair, beyond control spread |
| v5 4KiB | 31859 | 2154 | -93.4% | -93.7% | -93.1% | 2.1% | lower time in every pair, beyond control spread |
| parse | 100 | 65 | -35.2% | -34.8% | -35.2% | 0.2% | lower time in every pair, beyond control spread |
| stringify bytes | 168 | 223 | 33.9% | 32.4% | 35.8% | 3.7% | higher time in every pair, beyond control spread |
| validate | 36 | 6 | -83.1% | -83.1% | -83.1% | 3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vuuid/bench/results/node-isolated.json node packages/vuuid/bench/compare.cjs
OUTPUT=packages/vuuid/bench/results/bun-isolated.json bun packages/vuuid/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vuuid results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
