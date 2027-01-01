# vuuid measurements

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

Recorded 2027-01-01T06:12:59.263Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| native v4 | 148 | 153 | 3.7% | 7.3% | 0.2% | 39% | unestablished at this precision |
| v4 custom random bytes | 122 | 166 | 32.2% | 40.2% | 30.8% | 3.9% | higher time in every pair, beyond control spread |
| v1 explicit fields | 154 | 300 | 89% | 84.9% | 89% | 38.6% | higher time in every pair, beyond control spread |
| v3 short | 1433 | 1224 | -18.6% | -18.6% | -11.1% | 1.9% | unestablished at this precision |
| v3 4KiB | 34396 | 7456 | -78.2% | -79.3% | -77.7% | 14.5% | lower time in every pair, beyond control spread |
| v5 short | 1388 | 1290 | -9.5% | -9.6% | -6.8% | 64.1% | unestablished at this precision |
| v5 4KiB | 31800 | 3098 | -90.5% | -90.5% | -89.2% | 13.9% | lower time in every pair, beyond control spread |
| parse | 284 | 143 | -49.6% | -47.4% | -60.1% | 8.4% | lower time in every pair, beyond control spread |
| stringify bytes | 251 | 287 | 14.3% | 14.3% | 14.6% | 15.7% | unestablished at this precision |
| validate | 69 | 70 | -0.5% | -26% | 4.6% | 27.4% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T06:13:50.036Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| native v4 | 45 | 44 | -4.5% | -5.8% | -2.4% | 6.7% | unestablished at this precision |
| v4 custom random bytes | 58 | 130 | 129.8% | 101.1% | 145.5% | 40.3% | higher time in every pair, beyond control spread |
| v1 explicit fields | 106 | 183 | 70.3% | 61.9% | 91.3% | 24.8% | higher time in every pair, beyond control spread |
| v3 short | 697 | 530 | -24.1% | -36.5% | -13.6% | 19.8% | unestablished at this precision |
| v3 4KiB | 39734 | 6938 | -82.5% | -82.5% | -83.4% | 38.8% | lower time in every pair, beyond control spread |
| v5 short | 567 | 528 | -6.8% | -4% | -18.9% | 88.4% | unestablished at this precision |
| v5 4KiB | 34041 | 2283 | -93.2% | -93.6% | -92.9% | 23.7% | lower time in every pair, beyond control spread |
| parse | 114 | 72 | -35.2% | -35.2% | -38.6% | 15.9% | lower time in every pair, beyond control spread |
| stringify bytes | 206 | 245 | 27.3% | 27.3% | 12.5% | 41.6% | unestablished at this precision |
| validate | 41 | 6 | -85.8% | -84.4% | -87.7% | 94.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vuuid/bench/results/node-isolated.json node packages/vuuid/bench/compare.cjs
OUTPUT=packages/vuuid/bench/results/bun-isolated.json bun packages/vuuid/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vuuid results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
