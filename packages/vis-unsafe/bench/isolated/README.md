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

Recorded 2027-01-01T19:33:51.827Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| XML numeric references | 2106 | 757 | -64.3% | -64.3% | -65% | 1.8% | lower time in every pair, beyond control spread |
| HTML/XML plain entity | 400 | 134 | -67% | -66.4% | -67.1% | 2.5% | lower time in every pair, beyond control spread |
| HTML/XML script entity | 44 | 57 | 28.5% | 28.5% | 28.7% | 4.9% | higher time in every pair, beyond control spread |
| HTML/XML XML comment | 404 | 157 | -61.2% | -61.2% | -61.2% | 5.4% | lower time in every pair, beyond control spread |
| HTML/XML long plain text | 19241 | 20778 | 7.9% | 7.3% | 8.2% | 3.6% | higher time in every pair, beyond control spread |
| HTML/XML first reason | 91 | 144 | 58.7% | 59.1% | 55.7% | 2.5% | higher time in every pair, beyond control spread |
| HTML/XML all matches | 547 | 732 | 33.8% | 33.8% | 34.4% | 1.2% | higher time in every pair, beyond control spread |
| custom nonstateful regex | 18 | 27 | 47.1% | 51.3% | 42.3% | 5% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T19:34:24.391Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| XML numeric references | 1624 | 713 | -56% | -55.6% | -56% | 1.1% | lower time in every pair, beyond control spread |
| HTML/XML plain entity | 365 | 136 | -62.6% | -62% | -63.2% | 1% | lower time in every pair, beyond control spread |
| HTML/XML script entity | 33 | 32 | -4.1% | -4.3% | -4.1% | 1.9% | lower time in every pair, beyond control spread |
| HTML/XML XML comment | 404 | 123 | -69.7% | -70.1% | -69.7% | 0.1% | lower time in every pair, beyond control spread |
| HTML/XML long plain text | 24970 | 24228 | -3% | -2.9% | -3.1% | 1.5% | lower time in every pair, beyond control spread |
| HTML/XML first reason | 34 | 103 | 204.4% | 200.5% | 206.5% | 4.6% | higher time in every pair, beyond control spread |
| HTML/XML all matches | 494 | 628 | 26.7% | 24.9% | 27.2% | 5.1% | higher time in every pair, beyond control spread |
| custom nonstateful regex | 27 | 17 | -37% | -37% | -37% | 3.1% | lower time in every pair, beyond control spread |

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
