# vcrypto-js measurements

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

Recorded 2026-12-31T20:29:24.848Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 50-entry reader version including serialization | 32976 | 7517 | -77% | -77.8% | -76.5% | 3.8% | lower time in every pair, beyond control spread |
| short SHA256 digest | 2698 | 1222 | -55.7% | -54.4% | -56.8% | 5% | lower time in every pair, beyond control spread |
| contest paper version SHA256 | 68695 | 2635 | -96.1% | -96.3% | -96.1% | 0.3% | lower time in every pair, beyond control spread |
| mock HMAC token signing | 12548 | 2823 | -77.1% | -77.8% | -77% | 4.9% | lower time in every pair, beyond control spread |
| UTF8 and Base64 encoding | 92107 | 75187 | -18.8% | -18.8% | -17.8% | 3.7% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T20:29:56.666Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 50-entry reader version including serialization | 21178 | 2975 | -86% | -86.3% | -85.9% | 1.3% | lower time in every pair, beyond control spread |
| short SHA256 digest | 1378 | 775 | -44.2% | -51.9% | -35.9% | 1.6% | lower time in every pair, beyond control spread |
| contest paper version SHA256 | 46989 | 1964 | -95.8% | -95.9% | -95.8% | 4.5% | lower time in every pair, beyond control spread |
| mock HMAC token signing | 5568 | 613 | -89% | -90.1% | -88.1% | 1.4% | lower time in every pair, beyond control spread |
| UTF8 and Base64 encoding | 48545 | 13793 | -71.5% | -71.1% | -71.7% | 2.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/run.cjs:

```sh
OUTPUT=packages/vcrypto-js/bench/results/node-isolated.json node packages/vcrypto-js/bench/run.cjs
OUTPUT=packages/vcrypto-js/bench/results/bun-isolated.json bun packages/vcrypto-js/bench/run.cjs
node scripts/render-bench-report.cjs packages/vcrypto-js results run.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
