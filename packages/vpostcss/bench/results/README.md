# vpostcss measurements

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

Recorded 2027-01-01T08:12:00.881Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parse and print | 81366 | 34385 | -58% | -57.8% | -58.2% | 2% | lower time in every pair, beyond control spread |
| Four asset URLs | 14781 | 11871 | -18.4% | -21.9% | -15.1% | 1.4% | lower time in every pair, beyond control spread |
| Nested styles and 96 URLs | 355122 | 182410 | -53.1% | -53.6% | -48.4% | 5.5% | lower time in every pair, beyond control spread |
| Source map with URLs | 86589 | 42550 | -50.7% | -49.9% | -51.1% | 3.7% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T08:12:17.956Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Parse and print | 86912 | 42633 | -50.9% | -51.3% | -50.9% | 2.7% | lower time in every pair, beyond control spread |
| Four asset URLs | 18743 | 11651 | -38.8% | -39.1% | -37.7% | 18.7% | lower time in every pair, beyond control spread |
| Nested styles and 96 URLs | 417126 | 208603 | -50.6% | -50.9% | -48.4% | 3.9% | lower time in every pair, beyond control spread |
| Source map with URLs | 84982 | 52985 | -37.2% | -41% | -34.6% | 27.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpostcss/bench/results/node-isolated.json node packages/vpostcss/bench/compare.cjs
OUTPUT=packages/vpostcss/bench/results/bun-isolated.json bun packages/vpostcss/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpostcss results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
