# vpaginator measurements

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

Recorded 2027-01-01T11:59:10.501Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 page prefix listing | 1026 | 1165 | 14.4% | 16.2% | 13.2% | 5% | higher time in every pair, beyond control spread |
| 4 page prefix listing | 3229 | 1710 | -46.3% | -49.6% | -45% | 26.4% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T11:59:21.803Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 page prefix listing | 630 | 682 | 9.5% | 7.3% | 9.7% | 2.3% | higher time in every pair, beyond control spread |
| 4 page prefix listing | 1224 | 1234 | 0.9% | 4.4% | -1.3% | 25.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vpaginator/bench/isolated/node-isolated.json node packages/vpaginator/bench/isolated.cjs
OUTPUT=packages/vpaginator/bench/isolated/bun-isolated.json bun packages/vpaginator/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vpaginator isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
