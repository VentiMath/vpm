# vjwks-rsa measurements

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

Recorded 2027-01-01T11:11:10.624Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Admin key import and PEM export | 57877 | 35335 | -39.8% | -38.9% | -40.2% | 2.4% | lower time in every pair, beyond control spread |
| Four simultaneous imports | 221661 | 35405 | -83.9% | -83.9% | -84.2% | 1.8% | lower time in every pair, beyond control spread |
| Cached key by ID | 13149 | 115 | -99.1% | -99.1% | -98.9% | 0.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T11:11:25.613Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Admin key import and PEM export | 4408 | 2750 | -37.2% | -35.8% | -39.2% | 3.6% | lower time in every pair, beyond control spread |
| Four simultaneous imports | 17718 | 3285 | -81.3% | -81.5% | -81% | 9.4% | lower time in every pair, beyond control spread |
| Cached key by ID | 665 | 109 | -83.8% | -83.4% | -83.8% | 0.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vjwks-rsa/bench/isolated/node-isolated.json node packages/vjwks-rsa/bench/isolated.cjs
OUTPUT=packages/vjwks-rsa/bench/isolated/bun-isolated.json bun packages/vjwks-rsa/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vjwks-rsa isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
