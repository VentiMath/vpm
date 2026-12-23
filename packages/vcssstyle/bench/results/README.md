# vcssstyle measurements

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

Recorded 2026-12-23T04:56:15.882Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calendar chip | 3612 | 1178 | -63.7% | -68.9% | -63.5% | 8.1% | lower time in every pair, beyond control spread |
| Grid and transform | 2472 | 1164 | -48.6% | -42% | -48.6% | 45.3% | unestablished at this precision |
| Paragraph declarations | 19554 | 5914 | -64.8% | -68.9% | -64.4% | 33.1% | lower time in every pair, beyond control spread |
| Theme variables | 5552 | 4376 | -30.2% | -35.1% | -14.1% | 7.6% | unestablished at this precision |
| Opacity toggle | 1979 | 554 | -72% | -77.1% | -71% | 14.7% | lower time in every pair, beyond control spread |
| Changing widths | 889 | 247 | -73.9% | -79.1% | -73.9% | 43.7% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-23T04:56:46.691Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Calendar chip | 1562 | 444 | -72.9% | -75.9% | -70.2% | 16.1% | lower time in every pair, beyond control spread |
| Grid and transform | 1305 | 445 | -67.2% | -67.9% | -65% | 48.9% | lower time in every pair, beyond control spread |
| Paragraph declarations | 11587 | 5112 | -59.7% | -69.5% | -50.9% | 39% | lower time in every pair, beyond control spread |
| Theme variables | 2576 | 2219 | -20.7% | -30.4% | -13.1% | 42% | unestablished at this precision |
| Opacity toggle | 774 | 274 | -63.9% | -72% | -58.6% | 28.8% | lower time in every pair, beyond control spread |
| Changing widths | 430 | 173 | -61.2% | -70% | -55.6% | 29.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcssstyle/bench/results/node-isolated.json node packages/vcssstyle/bench/compare.cjs
OUTPUT=packages/vcssstyle/bench/results/bun-isolated.json bun packages/vcssstyle/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcssstyle results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
