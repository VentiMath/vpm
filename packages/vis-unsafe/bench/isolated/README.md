# vis-unsafe measurements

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

Recorded 2027-01-01T13:09:01.819Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| XML numeric references | 1995 | 567 | -71.6% | -71.6% | -71.6% | 3.7% | lower time in every pair, beyond control spread |
| HTML/XML plain entity | 381 | 103 | -72.9% | -73% | -72.9% | 5.8% | lower time in every pair, beyond control spread |
| HTML/XML script entity | 44 | 56 | 28.8% | 31.9% | 25.3% | 3.3% | higher time in every pair, beyond control spread |
| HTML/XML XML comment | 393 | 110 | -71.7% | -71.7% | -71.3% | 5.9% | lower time in every pair, beyond control spread |
| HTML/XML long plain text | 18318 | 5726 | -68.5% | -68.5% | -68.6% | 5.4% | lower time in every pair, beyond control spread |
| HTML/XML first reason | 88 | 140 | 59.4% | 60.3% | 57% | 1.6% | higher time in every pair, beyond control spread |
| HTML/XML all matches | 526 | 665 | 28.7% | 28.7% | 25.1% | 6.6% | higher time in every pair, beyond control spread |
| custom nonstateful regex | 18 | 26 | 47.6% | 49.9% | 42% | 4.8% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T13:09:34.646Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| XML numeric references | 1542 | 636 | -59.2% | -59.8% | -58.9% | 0.9% | lower time in every pair, beyond control spread |
| HTML/XML plain entity | 374 | 132 | -64.6% | -64.6% | -66.1% | 0.6% | lower time in every pair, beyond control spread |
| HTML/XML script entity | 33 | 34 | -0.6% | -0.6% | -1% | 2.9% | unestablished at this precision |
| HTML/XML XML comment | 403 | 109 | -73.2% | -73.2% | -73.4% | 1.3% | lower time in every pair, beyond control spread |
| HTML/XML long plain text | 24133 | 21931 | -10.9% | -9.2% | -10.9% | 2.1% | lower time in every pair, beyond control spread |
| HTML/XML first reason | 34 | 105 | 207.7% | 207.7% | 204.5% | 1.5% | higher time in every pair, beyond control spread |
| HTML/XML all matches | 496 | 623 | 26.1% | 27.4% | 25.3% | 11.2% | higher time in every pair, beyond control spread |
| custom nonstateful regex | 26 | 17 | -36.9% | -35.8% | -37.5% | 0.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vis-unsafe/bench/isolated/node-isolated.json node packages/vis-unsafe/bench/compare.cjs
OUTPUT=packages/vis-unsafe/bench/isolated/bun-isolated.json bun packages/vis-unsafe/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vis-unsafe isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
