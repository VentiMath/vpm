# vfdir measurements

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

Recorded 2027-01-01T08:19:57.380Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Base path walk | 361061 | 353785 | -1.5% | -3.5% | -0.7% | 0.6% | unestablished at this precision |
| Vite glob | 438645 | 379361 | -12.4% | -12.4% | -15.8% | 2.4% | lower time in every pair, beyond control spread |
| Filtered relative walk | 389013 | 346707 | -11.5% | -13.8% | -10.9% | 1.2% | lower time in every pair, beyond control spread |
| Async relative walk | 285094 | 280902 | -0.9% | -0.3% | -2.5% | 5.3% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T08:20:14.201Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Base path walk | 326319 | 326397 | 0% | -1.4% | 1.6% | 4.1% | unestablished at this precision |
| Vite glob | 458413 | 351326 | -23.2% | -22.7% | -23.2% | 4% | lower time in every pair, beyond control spread |
| Filtered relative walk | 329093 | 320736 | -2.9% | -4.7% | 0.8% | 1.6% | unestablished at this precision |
| Async relative walk | 263131 | 265812 | 2.2% | 2.2% | 6.1% | 2.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfdir/bench/results/node-isolated.json node packages/vfdir/bench/compare.cjs
OUTPUT=packages/vfdir/bench/results/bun-isolated.json bun packages/vfdir/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfdir results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
