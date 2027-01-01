# vnodable-entities measurements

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

Recorded 2027-01-01T13:14:30.621Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct default decoder | 388 | 211 | -46% | -46.5% | -43.6% | 2.3% | lower time in every pair, beyond control spread |
| construct parser decoder | 509 | 557 | 9.1% | 7.7% | 12.2% | 2.1% | higher time in every pair, beyond control spread |
| decode plain XML text | 13 | 13 | 0.1% | 2.1% | -4.4% | 10% | unestablished at this precision |
| decode XML references | 9461 | 6955 | -26.2% | -26.2% | -26.9% | 2.3% | lower time in every pair, beyond control spread |
| decode sparse 8 KiB text | 19084 | 291 | -98.5% | -98.5% | -98.5% | 10.4% | lower time in every pair, beyond control spread |
| decode numeric references | 4952 | 2892 | -41.6% | -39.4% | -43.2% | 1% | lower time in every pair, beyond control spread |
| decode named references | 6087 | 4483 | -26.4% | -26.4% | -26.4% | 0.2% | lower time in every pair, beyond control spread |
| register and enforce document limit | 197 | 143 | -26.8% | -25.9% | -29.2% | 1.3% | lower time in every pair, beyond control spread |
| construct named encoder | 30320 | 106 | -99.7% | -99.7% | -99.6% | 3.3% | lower time in every pair, beyond control spread |
| encode dense XML characters | 772 | 848 | 10.5% | 10.5% | 8.9% | 0.4% | higher time in every pair, beyond control spread |
| encode sparse 8 KiB text | 25632 | 1288 | -94.9% | -94.9% | -95% | 8.7% | lower time in every pair, beyond control spread |
| encode named Unicode | 921 | 899 | -3.3% | -0.9% | -4.2% | 1.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T13:19:14.959Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct default decoder | 178 | 80 | -54.3% | -55.7% | -53.4% | 2.4% | lower time in every pair, beyond control spread |
| construct parser decoder | 323 | 258 | -19.8% | -20.2% | -17% | 7.2% | lower time in every pair, beyond control spread |
| decode plain XML text | 11 | 10 | -6.2% | -5% | -7.2% | 2.3% | lower time in every pair, beyond control spread |
| decode XML references | 6152 | 5421 | -12.6% | -12.8% | -11.9% | 2.7% | lower time in every pair, beyond control spread |
| decode sparse 8 KiB text | 6511 | 285 | -95.6% | -95.8% | -95.6% | 3.6% | lower time in every pair, beyond control spread |
| decode numeric references | 2908 | 3239 | 11.7% | 15.9% | 10.8% | 5.3% | higher time in every pair, beyond control spread |
| decode named references | 4994 | 4037 | -18.7% | -21% | -17.1% | 3.1% | lower time in every pair, beyond control spread |
| register and enforce document limit | 108 | 90 | -16.8% | -16% | -17.4% | 4.2% | lower time in every pair, beyond control spread |
| construct named encoder | 37513 | 59 | -99.8% | -99.9% | -99.8% | 6% | lower time in every pair, beyond control spread |
| encode dense XML characters | 767 | 807 | 9.7% | 11.1% | 5.5% | 7.5% | unestablished at this precision |
| encode sparse 8 KiB text | 15345 | 1811 | -88.2% | -87.4% | -88.2% | 3.4% | lower time in every pair, beyond control spread |
| encode named Unicode | 589 | 629 | 7% | 7% | 7% | 15.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vnodable-entities/bench/isolated/node-isolated.json node packages/vnodable-entities/bench/compare.cjs
OUTPUT=packages/vnodable-entities/bench/isolated/bun-isolated.json bun packages/vnodable-entities/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vnodable-entities isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
