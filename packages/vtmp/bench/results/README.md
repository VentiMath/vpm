# vtmp measurements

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

Recorded 2026-12-29T03:34:20.296Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create and remove | 313428 | 189692 | -39.5% | -34.1% | -44.3% | 13.8% | lower time in every pair, beyond control spread |
| Write transform and close before removal | 343617 | 259149 | -24.8% | -28.2% | -24.8% | 19.9% | unestablished at this precision |
| Synchronous create and remove | 137015 | 106486 | -23.5% | -25.9% | -21% | 6.4% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T03:34:33.014Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create and remove | 207607 | 216602 | 6.5% | 0.8% | 11.7% | 2.9% | unestablished at this precision |
| Write transform and close before removal | 286810 | 233954 | -23.1% | -23.1% | -12.7% | 24.1% | unestablished at this precision |
| Synchronous create and remove | 118936 | 105934 | -9.4% | -9.4% | -10.6% | 5.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtmp/bench/results/node-isolated.json node packages/vtmp/bench/compare.cjs
OUTPUT=packages/vtmp/bench/results/bun-isolated.json bun packages/vtmp/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtmp results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
