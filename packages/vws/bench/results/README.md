# vws measurements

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

Recorded 2026-12-29T13:48:40.783Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Text echo | 61710 | 52017 | -10.2% | -10.2% | -13.2% | 5.4% | unestablished at this precision |
| 4 KiB binary echo | 71949 | 61957 | -6.7% | 4.6% | -27.6% | 6.2% | unestablished at this precision |
| 64 KiB binary echo | 244191 | 200138 | -21.4% | -14.7% | -32.4% | 0.8% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-29T13:55:23.715Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Text echo | 34142 | 47515 | 29.4% | 49.2% | 16.4% | 376.5% | unestablished at this precision |
| 4 KiB binary echo | 67270 | 67529 | 8.5% | 19.6% | 0.6% | 84.8% | unestablished at this precision |
| 64 KiB binary echo | 190442 | 197618 | 24.1% | 33.5% | -15.6% | 9.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vws/bench/results/node-isolated.json node packages/vws/bench/compare.cjs
OUTPUT=packages/vws/bench/results/bun-isolated.json bun packages/vws/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vws results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
