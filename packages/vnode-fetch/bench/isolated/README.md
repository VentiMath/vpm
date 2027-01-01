# vnode-fetch measurements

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

Recorded 2027-01-01T12:30:08.948Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Response construction | 295 | 244 | -17.3% | -17.5% | -16.8% | 3.4% | lower time in every pair, beyond control spread |
| JSON body | 901 | 922 | 2.4% | 2.4% | 1.8% | 2.8% | unestablished at this precision |
| malformed JSON | 7906 | 4436 | -44% | -44% | -43.2% | 4.3% | lower time in every pair, beyond control spread |
| 32-chunk 16KiB body | 4426 | 7543 | 72.1% | 57.8% | 85.4% | 4.2% | higher time in every pair, beyond control spread |
| HTTP /json | 91695 | 83605 | -13.2% | -8.8% | -13.2% | 5% | unestablished at this precision |
| HTTP /gzip | 122074 | 117737 | -3.6% | -6.4% | -2.8% | 19% | unestablished at this precision |
| HTTP streamed POST | 111269 | 101991 | -7% | -7% | -8.8% | 3.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T12:30:38.403Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Response construction | 158 | 145 | -8.1% | -8.1% | -9.1% | 5.2% | lower time in every pair, beyond control spread |
| JSON body | 514 | 476 | -7.3% | -6.8% | -8% | 6.3% | lower time in every pair, beyond control spread |
| malformed JSON | 2010 | 1174 | -42.3% | -43.2% | -41.4% | 1.4% | lower time in every pair, beyond control spread |
| 32-chunk 16KiB body | 3431 | 5424 | 57.9% | 59.7% | 49.6% | 7.9% | higher time in every pair, beyond control spread |
| HTTP /json | 59919 | 58833 | 1.4% | 5.4% | -18.8% | 13.5% | unestablished at this precision |
| HTTP /gzip | 77249 | 72370 | -4.8% | -0.7% | -10.5% | 36.4% | unestablished at this precision |
| HTTP streamed POST | 78388 | 68542 | -11.8% | -16.9% | -6.9% | 21.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vnode-fetch/bench/isolated/node-isolated.json node packages/vnode-fetch/bench/compare.cjs
OUTPUT=packages/vnode-fetch/bench/isolated/bun-isolated.json bun packages/vnode-fetch/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vnode-fetch isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
