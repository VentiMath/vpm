# vhtml-entities measurements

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

Recorded 2027-01-01T12:51:39.362Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| decode plain text | 81 | 10 | -87.4% | -87.3% | -87.4% | 2.9% | lower time in every pair, beyond control spread |
| decode Storage HTML error | 616 | 531 | -13.6% | -13.5% | -13.6% | 2% | lower time in every pair, beyond control spread |
| decode dense named 8KiB | 101496 | 100181 | -1.6% | -0.4% | -2% | 1.8% | unestablished at this precision |
| decode mixed numeric 4KiB | 91776 | 51456 | -44% | -44% | -44.1% | 1.3% | lower time in every pair, beyond control spread |
| decode attribute | 593 | 562 | -5.4% | -6.4% | -3.2% | 5.2% | unestablished at this precision |
| decode strict XML | 614 | 550 | -10.4% | -13% | -8.6% | 3.1% | lower time in every pair, beyond control spread |
| single named entity | 22 | 21 | -3.2% | -3.2% | -1.2% | 13.2% | unestablished at this precision |
| single numeric entity | 69 | 31 | -54.9% | -53% | -55.6% | 2.9% | lower time in every pair, beyond control spread |
| encode plain text | 69 | 60 | -11.8% | -11% | -12.5% | 3.8% | lower time in every pair, beyond control spread |
| encode short special characters | 454 | 446 | -1.7% | -1.7% | -1.7% | 10.3% | unestablished at this precision |
| encode Unicode nonAscii | 17043 | 16358 | -4.2% | -3.7% | -4.2% | 9.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T12:52:22.377Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| decode plain text | 37 | 8 | -77.1% | -76.8% | -77.5% | 1% | lower time in every pair, beyond control spread |
| decode Storage HTML error | 586 | 525 | -10.3% | -12% | -10.3% | 1.9% | lower time in every pair, beyond control spread |
| decode dense named 8KiB | 119231 | 113447 | -6.2% | -6.2% | 3.3% | 11.4% | unestablished at this precision |
| decode mixed numeric 4KiB | 77138 | 52947 | -31.4% | -34.6% | -30.5% | 6.3% | lower time in every pair, beyond control spread |
| decode attribute | 690 | 646 | -4.4% | -8.5% | 0.2% | 2.6% | unestablished at this precision |
| decode strict XML | 738 | 664 | -8.7% | -14.3% | -5.1% | 1.2% | lower time in every pair, beyond control spread |
| single named entity | 12 | 10 | -16.4% | -17.4% | -15.4% | 1.2% | lower time in every pair, beyond control spread |
| single numeric entity | 44 | 36 | -16.3% | -16.2% | -16.3% | 0.1% | lower time in every pair, beyond control spread |
| encode plain text | 37 | 31 | -16% | -16% | -16% | 1.5% | lower time in every pair, beyond control spread |
| encode short special characters | 386 | 338 | -13.4% | -13.8% | -9.4% | 5.2% | unestablished at this precision |
| encode Unicode nonAscii | 18451 | 17607 | -4.4% | -4.4% | -5.4% | 8.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vhtml-entities/bench/isolated/node-isolated.json node packages/vhtml-entities/bench/compare.cjs
OUTPUT=packages/vhtml-entities/bench/isolated/bun-isolated.json bun packages/vhtml-entities/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vhtml-entities isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
