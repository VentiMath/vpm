# vprojectify measurements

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

Recorded 2027-01-01T11:15:21.618Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| List objects by user prefix | 48 | 65 | 33.4% | 37.2% | 30.2% | 1.4% | higher time in every pair, beyond control spread |
| Replace upload project | 154 | 222 | 44.9% | 45.9% | 43.5% | 14.8% | higher time in every pair, beyond control spread |
| Decorate resource URI | 80 | 51 | -36.1% | -36.4% | -36.1% | 0.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T11:15:34.393Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| List objects by user prefix | 19 | 62 | 225.6% | 230.2% | 220.6% | 6.9% | higher time in every pair, beyond control spread |
| Replace upload project | 102 | 219 | 113% | 113% | 111.9% | 1.9% | higher time in every pair, beyond control spread |
| Decorate resource URI | 72 | 36 | -50% | -50% | -55.1% | 32.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vprojectify/bench/isolated/node-isolated.json node packages/vprojectify/bench/isolated.cjs
OUTPUT=packages/vprojectify/bench/isolated/bun-isolated.json bun packages/vprojectify/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vprojectify isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
