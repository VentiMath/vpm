# vpath-expression-matcher measurements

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

Recorded 2027-01-01T13:19:54.083Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct simple expression | 281 | 174 | -37.9% | -37.2% | -38.8% | 6.7% | lower time in every pair, beyond control spread |
| construct predicate expression | 607 | 523 | -14.5% | -14.7% | -10.8% | 3% | lower time in every pair, beyond control spread |
| create matcher and view | 14 | 40 | 187% | 195.5% | 177.4% | 5.9% | higher time in every pair, beyond control spread |
| XML sibling push and pop | 31 | 37 | 18.6% | 17.7% | 19.7% | 4.8% | higher time in every pair, beyond control spread |
| walk multipart XML paths | 1272 | 905 | -29.4% | -29.8% | -27.3% | 1.5% | lower time in every pair, beyond control spread |
| match exact path | 21 | 25 | 16.4% | 19.1% | 16.1% | 7.3% | higher time in every pair, beyond control spread |
| match deep path | 43 | 26 | -40.1% | -40.6% | -40% | 4.1% | lower time in every pair, beyond control spread |
| indexed expression set hit | 67 | 50 | -25.9% | -26.6% | -25.6% | 2.7% | lower time in every pair, beyond control spread |
| cached view path string | 6 | 9 | 49.1% | 24.1% | 74.2% | 48.8% | unestablished at this precision |
| snapshot and restore | 389 | 1182 | 203.3% | 199.1% | 212.2% | 2.8% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T13:20:30.939Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct simple expression | 254 | 130 | -48.7% | -50.1% | -45.9% | 1.7% | lower time in every pair, beyond control spread |
| construct predicate expression | 562 | 546 | -3.4% | -6.1% | -0.2% | 1.4% | unestablished at this precision |
| create matcher and view | 11 | 32 | 177.4% | 195% | 147.1% | 13.5% | higher time in every pair, beyond control spread |
| XML sibling push and pop | 26 | 27 | 3.3% | 3.3% | 3.7% | 3.2% | unestablished at this precision |
| walk multipart XML paths | 830 | 595 | -28.3% | -28.9% | -27.7% | 9.2% | lower time in every pair, beyond control spread |
| match exact path | 18 | 9 | -52.5% | -52% | -52.8% | 4% | lower time in every pair, beyond control spread |
| match deep path | 26 | 19 | -23.2% | -33% | -12% | 20.9% | unestablished at this precision |
| indexed expression set hit | 59 | 41 | -30.1% | -24.9% | -37.2% | 1.1% | lower time in every pair, beyond control spread |
| cached view path string | 4 | 2 | -61.8% | -50.6% | -61.8% | 14.8% | lower time in every pair, beyond control spread |
| snapshot and restore | 242 | 260 | 7.4% | 8.7% | 6.3% | 2% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpath-expression-matcher/bench/isolated/node-isolated.json node packages/vpath-expression-matcher/bench/compare.cjs
OUTPUT=packages/vpath-expression-matcher/bench/isolated/bun-isolated.json bun packages/vpath-expression-matcher/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpath-expression-matcher isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
