# vtinyglobby measurements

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

Recorded 2026-12-24T03:51:29.222Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Vite HTML discovery | 787105 | 460171 | -39.4% | -44.1% | -26.9% | 8.3% | lower time in every pair, beyond control spread |
| Eager TSX imports | 526314 | 554758 | 19.6% | 19.6% | 16.5% | 23.2% | unestablished at this precision |
| CSS watch paths | 681125 | 609509 | -11.9% | -11.9% | 27% | 11.2% | unestablished at this precision |
| Nested exports | 95564 | 56931 | -40.9% | -40.9% | -7.5% | 16.4% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-24T03:51:47.702Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Vite HTML discovery | 482624 | 425151 | -5.6% | -15.5% | 15.1% | 14.3% | unestablished at this precision |
| Eager TSX imports | 594479 | 400391 | -14.7% | -27.4% | -14.7% | 128.2% | unestablished at this precision |
| CSS watch paths | 462903 | 602549 | 19.8% | -12.2% | 39% | 27% | unestablished at this precision |
| Nested exports | 43726 | 42493 | -5.6% | -8.7% | -2.9% | 15.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtinyglobby/bench/results/node-isolated.json node packages/vtinyglobby/bench/compare.cjs
OUTPUT=packages/vtinyglobby/bench/results/bun-isolated.json bun packages/vtinyglobby/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtinyglobby results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
