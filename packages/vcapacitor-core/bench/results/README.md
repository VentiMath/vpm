# vcapacitor-core measurements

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

Recorded 2027-01-01T04:30:46.475Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| native platform and name | 14 | 10 | -29.5% | -23.7% | -33.7% | 32.6% | unestablished at this precision |
| push registration with simulated reply | 462 | 131 | -71.7% | -70.7% | -75.3% | 4.8% | lower time in every pair, beyond control spread |
| notification during device registration | 860 | 433 | -50.1% | -47.2% | -51.9% | 33.9% | lower time in every pair, beyond control spread |
| listen and unsubscribe with simulated reply | 479 | 316 | -32.2% | -34.5% | -29.6% | 1.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T04:31:03.841Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| native platform and name | 9 | 7 | -14.7% | -14.7% | -17.3% | 5.1% | lower time in every pair, beyond control spread |
| push registration with simulated reply | 267 | 57 | -78.3% | -78.3% | -78.3% | 46.7% | lower time in every pair, beyond control spread |
| notification during device registration | 754 | 278 | -61.4% | -55.3% | -67.6% | 42.5% | lower time in every pair, beyond control spread |
| listen and unsubscribe with simulated reply | 640 | 239 | -57.6% | -49.9% | -64.9% | 49% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcapacitor-core/bench/results/node-isolated.json node packages/vcapacitor-core/bench/compare.cjs
OUTPUT=packages/vcapacitor-core/bench/results/bun-isolated.json bun packages/vcapacitor-core/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcapacitor-core results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
