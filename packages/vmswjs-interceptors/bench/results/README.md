# vmswjs-interceptors measurements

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

Recorded 2027-01-01T06:38:43.496Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Clean a route URL | 103 | 37 | -63.6% | -60.9% | -63.6% | 11.2% | lower time in every pair, beyond control spread |
| Mock GET and read JSON | 13132 | 6034 | -55.2% | -58.3% | -53.6% | 5.7% | lower time in every pair, beyond control spread |
| Mock POST and read JSON | 16525 | 15567 | -1.3% | -1.1% | -13% | 5.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T06:38:57.262Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Clean a route URL | 85 | 48 | -44.7% | -43.8% | -50.1% | 9.2% | lower time in every pair, beyond control spread |
| Mock GET and read JSON | 6936 | 1475 | -78.6% | -77.8% | -79.2% | 1.1% | lower time in every pair, beyond control spread |
| Mock POST and read JSON | 7829 | 2485 | -68.8% | -68.1% | -68.8% | 7.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmswjs-interceptors/bench/results/node-isolated.json node packages/vmswjs-interceptors/bench/compare.cjs
OUTPUT=packages/vmswjs-interceptors/bench/results/bun-isolated.json bun packages/vmswjs-interceptors/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmswjs-interceptors results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
