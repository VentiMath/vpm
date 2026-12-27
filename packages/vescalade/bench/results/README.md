# vescalade measurements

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

Recorded 2026-12-27T07:40:33.597Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Browserslist from project root | 20489 | 16738 | -18.3% | -18.4% | -17.9% | 7.8% | lower time in every pair, beyond control spread |
| Yargs from nested directory | 64429 | 66811 | 3.9% | 4.3% | 2% | 6.5% | unestablished at this precision |
| File as starting path | 65425 | 67048 | 3.7% | 4.4% | 1.6% | 64.2% | unestablished at this precision |
| Async nested discovery | 123886 | 125963 | -0.1% | -8.3% | 4.6% | 3.4% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-27T07:40:49.505Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Browserslist from project root | 18454 | 15242 | -16.5% | -18.6% | -16.5% | 1.6% | lower time in every pair, beyond control spread |
| Yargs from nested directory | 60546 | 61767 | 2.8% | -0.1% | 3% | 4% | unestablished at this precision |
| File as starting path | 61100 | 62567 | 0.4% | 3% | -0.5% | 4% | unestablished at this precision |
| Async nested discovery | 117850 | 118113 | 0.9% | 12.4% | -2.7% | 5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vescalade/bench/results/node-isolated.json node packages/vescalade/bench/compare.cjs
OUTPUT=packages/vescalade/bench/results/bun-isolated.json bun packages/vescalade/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vescalade results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
