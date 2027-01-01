# vp-limit measurements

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

Recorded 2027-01-01T12:43:15.900Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| limiter creation | 1172 | 926 | -20.7% | -25.5% | -9% | 1.2% | unestablished at this precision |
| serial sync task | 339 | 201 | -40.8% | -40.8% | -40.8% | 1.1% | lower time in every pair, beyond control spread |
| serial async task | 433 | 284 | -34.4% | -33.1% | -35.1% | 1.7% | lower time in every pair, beyond control spread |
| 32 tasks at concurrency 4 | 15232 | 11520 | -24.4% | -24.4% | -24.2% | 2.3% | lower time in every pair, beyond control spread |
| map 32 at concurrency 4 | 13173 | 9858 | -25% | -24.4% | -27.3% | 1.6% | lower time in every pair, beyond control spread |
| limited function wrapper | 441 | 288 | -34.4% | -34% | -36.6% | 1.7% | lower time in every pair, beyond control spread |
| rejection and recovery | 1327 | 1000 | -24.4% | -25.5% | -23.9% | 4.5% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T12:43:43.206Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| limiter creation | 333 | 337 | -0.5% | -0.5% | 1.2% | 2.1% | unestablished at this precision |
| serial sync task | 229 | 170 | -27.1% | -26.4% | -29.2% | 1% | lower time in every pair, beyond control spread |
| serial async task | 337 | 256 | -24.7% | -25.9% | -21% | 5.6% | lower time in every pair, beyond control spread |
| 32 tasks at concurrency 4 | 11775 | 10109 | -16.5% | -16.7% | -10.9% | 0.5% | lower time in every pair, beyond control spread |
| map 32 at concurrency 4 | 9507 | 8228 | -14.5% | -20.2% | -14.3% | 2.3% | lower time in every pair, beyond control spread |
| limited function wrapper | 367 | 280 | -24.8% | -26% | -21.7% | 1.2% | lower time in every pair, beyond control spread |
| rejection and recovery | 764 | 623 | -19.8% | -20.3% | -17.2% | 5.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vp-limit/bench/isolated/node-isolated.json node packages/vp-limit/bench/compare.cjs
OUTPUT=packages/vp-limit/bench/isolated/bun-isolated.json bun packages/vp-limit/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vp-limit isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
