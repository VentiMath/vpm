# vbabel-types measurements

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

Recorded 2026-12-29T05:57:50.398Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build one Fast Refresh registration | 466 | 73 | -84.1% | -84.7% | -83.3% | 9.3% | lower time in every pair, beyond control spread |
| Walk and count TSX identifiers | 2376 | 1741 | -27.1% | -26.5% | -27.5% | 7.1% | lower time in every pair, beyond control spread |
| Clone a TSX component tree | 6255 | 6616 | 4.5% | 5.7% | 4.5% | 3.9% | unestablished at this precision |
| Transform a TSX component with Babel and React Refresh | 171568 | 188628 | 13% | 13% | 13% | 4.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T05:58:09.875Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build one Fast Refresh registration | 111 | 79 | -28.3% | -28.5% | -27.1% | 5.2% | lower time in every pair, beyond control spread |
| Walk and count TSX identifiers | 1760 | 1281 | -27.1% | -24.8% | -28.7% | 4.4% | lower time in every pair, beyond control spread |
| Clone a TSX component tree | 13587 | 3369 | -75.2% | -75.7% | -74.5% | 2.4% | lower time in every pair, beyond control spread |
| Transform a TSX component with Babel and React Refresh | 125806 | 131060 | 3.9% | -1.2% | 9.3% | 2.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-types/bench/results/node-isolated.json node packages/vbabel-types/bench/compare.cjs
OUTPUT=packages/vbabel-types/bench/results/bun-isolated.json bun packages/vbabel-types/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-types results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
