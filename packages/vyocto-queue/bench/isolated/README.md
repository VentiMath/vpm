# vyocto-queue measurements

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

Recorded 2027-01-01T12:42:26.527Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| queue creation | 6 | 5 | -7.6% | 8.5% | -11.8% | 13.8% | unestablished at this precision |
| reused enqueue/dequeue | 15 | 14 | -5.4% | -8% | 5.2% | 7.9% | unestablished at this precision |
| 64-item FIFO burst | 871 | 776 | -11.5% | -17.8% | -9.6% | 4.9% | lower time in every pair, beyond control spread |
| rotate and iterate 64 | 1163 | 1166 | 0.6% | 3.8% | 0.6% | 3.2% | unestablished at this precision |
| drain 64 items | 1918 | 1846 | -3.6% | -4.3% | -3.4% | 2.8% | unestablished at this precision |
| clear 64 and reuse | 474 | 423 | -10.7% | -10.5% | -12.9% | 3.1% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T12:42:47.943Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| queue creation | 4 | 4 | 0.3% | -3.9% | 6.7% | 5.5% | unestablished at this precision |
| reused enqueue/dequeue | 10 | 9 | -6.6% | -10.8% | 16.1% | 3.2% | unestablished at this precision |
| 64-item FIFO burst | 463 | 425 | -8.9% | -8.9% | -4.9% | 1% | unestablished at this precision |
| rotate and iterate 64 | 149 | 150 | 0.2% | 0.2% | 0.8% | 3.1% | unestablished at this precision |
| drain 64 items | 724 | 710 | -1.2% | -1.2% | -0.9% | 0.7% | unestablished at this precision |
| clear 64 and reuse | 272 | 264 | -2.8% | 3.5% | -5.9% | 1.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vyocto-queue/bench/isolated/node-isolated.json node packages/vyocto-queue/bench/compare.cjs
OUTPUT=packages/vyocto-queue/bench/isolated/bun-isolated.json bun packages/vyocto-queue/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vyocto-queue isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
