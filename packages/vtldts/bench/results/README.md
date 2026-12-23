# vtldts measurements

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

Recorded 2026-12-23T10:00:07.567Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Plain cookie host | 171 | 152 | -10.5% | -17.2% | -3.5% | 2.2% | lower time in every pair, beyond control spread |
| Multi-label registry | 189 | 172 | -8.5% | -14.7% | -3.4% | 1.5% | lower time in every pair, beyond control spread |
| Private host | 198 | 195 | -1.8% | -1.9% | -1.5% | 4.6% | unestablished at this precision |
| Wildcard exception | 212 | 198 | -5.3% | -7% | -5.3% | 1.7% | lower time in every pair, beyond control spread |
| International host | 155 | 299 | 94.9% | 96.4% | 91.9% | 3.7% | higher time in every pair, beyond control spread |
| Reject public suffix | 135 | 51 | -61.9% | -60.7% | -63.8% | 11.9% | lower time in every pair, beyond control spread |
| Local address | 87 | 128 | 47.7% | 51.3% | 43.9% | 4.2% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T10:00:35.419Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Plain cookie host | 140 | 167 | 20.3% | 20.4% | 18.4% | 11.2% | unestablished at this precision |
| Multi-label registry | 153 | 162 | 5.9% | 5.9% | 4.6% | 31% | unestablished at this precision |
| Private host | 147 | 166 | 12.7% | 12.7% | 10.3% | 7.5% | unestablished at this precision |
| Wildcard exception | 154 | 131 | -15.8% | -14% | -18.7% | 8.8% | lower time in every pair, beyond control spread |
| International host | 128 | 314 | 140.2% | 146.9% | 131% | 9.1% | higher time in every pair, beyond control spread |
| Reject public suffix | 111 | 63 | -44.1% | -41.9% | -47.4% | 7.8% | lower time in every pair, beyond control spread |
| Local address | 67 | 91 | 34.1% | 39.2% | 31.2% | 10.1% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtldts/bench/results/node-isolated.json node packages/vtldts/bench/compare.cjs
OUTPUT=packages/vtldts/bench/results/bun-isolated.json bun packages/vtldts/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtldts results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
