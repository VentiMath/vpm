# vionic-utils-stream measurements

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

Recorded 2026-12-27T18:41:30.084Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Tool version, three output buffers | 1688 | 1191 | -29.9% | -29.9% | -29.3% | 3% | lower time in every pair, beyond control spread |
| Failed build, 64 KiB combined output | 351410 | 33170 | -90.5% | -91.7% | -89.4% | 5.7% | lower time in every pair, beyond control spread |
| 64 KiB in 64 partial reads | 89542 | 11418 | -87.3% | -89.1% | -85.6% | 11.5% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T18:41:44.945Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Tool version, three output buffers | 1067 | 986 | -7.5% | -7.2% | -7.9% | 8.4% | unestablished at this precision |
| Failed build, 64 KiB combined output | 295199 | 35747 | -87.6% | -88.2% | -87.4% | 2.6% | lower time in every pair, beyond control spread |
| 64 KiB in 64 partial reads | 78275 | 19324 | -75.4% | -76.7% | -75.2% | 3.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vionic-utils-stream/bench/results/node-isolated.json node packages/vionic-utils-stream/bench/compare.cjs
OUTPUT=packages/vionic-utils-stream/bench/results/bun-isolated.json bun packages/vionic-utils-stream/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vionic-utils-stream results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
