# vtldts-core measurements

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

Recorded 2026-12-23T09:55:35.948Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Cookie host | 109 | 94 | -14.1% | -21.7% | -6.5% | 7.9% | unestablished at this precision |
| Private domain | 110 | 114 | 4.2% | 6.7% | 1.6% | 7% | unestablished at this precision |
| Full URL | 270 | 445 | 65.9% | 67.3% | 63.4% | 2.1% | higher time in every pair, beyond control spread |
| Local address | 84 | 116 | 38% | 37.9% | 39.4% | 1.5% | higher time in every pair, beyond control spread |
| Invalid label | 156 | 144 | -9% | -6.9% | -9.6% | 1.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T09:55:55.487Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Cookie host | 71 | 57 | -20.1% | -20.9% | -20% | 3.3% | lower time in every pair, beyond control spread |
| Private domain | 70 | 62 | -11.7% | -14% | -9.6% | 11.5% | unestablished at this precision |
| Full URL | 259 | 262 | 1.2% | 1.1% | 1.8% | 2% | unestablished at this precision |
| Local address | 63 | 79 | 25.3% | 25.3% | 24.7% | 1.9% | higher time in every pair, beyond control spread |
| Invalid label | 169 | 75 | -55.7% | -57% | -54.8% | 1.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtldts-core/bench/results/node-isolated.json node packages/vtldts-core/bench/compare.cjs
OUTPUT=packages/vtldts-core/bench/results/bun-isolated.json bun packages/vtldts-core/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtldts-core results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
