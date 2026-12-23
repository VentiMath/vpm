# vtough-cookie measurements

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

Recorded 2026-12-23T10:12:18.280Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create jsdom jar | 32 | 21 | -33.4% | -31.6% | -36.6% | 2.5% | lower time in every pair, beyond control spread |
| Document write | 1366 | 1292 | -7.3% | -3% | -8.6% | 2.4% | unestablished at this precision |
| Document read | 1939 | 713 | -63.8% | -62.6% | -64.2% | 6% | lower time in every pair, beyond control spread |
| Shared domain | 2076 | 2757 | 33.4% | 33.4% | 33.1% | 3% | higher time in every pair, beyond control spread |
| HTTP request | 2161 | 886 | -58.8% | -58.6% | -59.9% | 1.9% | lower time in every pair, beyond control spread |
| Snapshot round trip | 11061 | 7401 | -33.2% | -32.3% | -34.9% | 1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T10:12:40.813Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create jsdom jar | 0 | 3 | 922.3% | 923.7% | 922.3% | 3.1% | higher time in every pair, beyond control spread |
| Document write | 945 | 902 | -5.8% | -5.8% | -5.8% | 8.8% | unestablished at this precision |
| Document read | 1285 | 491 | -62.4% | -62.4% | -61.5% | 4.5% | lower time in every pair, beyond control spread |
| Shared domain | 1651 | 1844 | 10.3% | 10.3% | 10.5% | 4.4% | higher time in every pair, beyond control spread |
| HTTP request | 1387 | 615 | -55.5% | -55.8% | -55% | 9.5% | lower time in every pair, beyond control spread |
| Snapshot round trip | 5691 | 3649 | -37.1% | -38.2% | -34.9% | 4.1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtough-cookie/bench/results/node-isolated.json node packages/vtough-cookie/bench/compare.cjs
OUTPUT=packages/vtough-cookie/bench/results/bun-isolated.json bun packages/vtough-cookie/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtough-cookie results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
