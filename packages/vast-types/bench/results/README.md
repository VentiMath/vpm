# vast-types measurements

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

Recorded 2026-12-29T05:34:26.971Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build a JSX opening tag | 2837 | 895 | -67.1% | -68.3% | -56.7% | 3.6% | lower time in every pair, beyond control spread |
| Visit 24 typed JSX rows | 242150 | 85119 | -64.1% | -64.1% | -63.4% | 8.4% | lower time in every pair, beyond control spread |
| Parse, change a prop and print TSX | 329054 | 256002 | -14.8% | -9% | -22.9% | 7% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T05:34:43.589Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build a JSX opening tag | 1788 | 366 | -76.8% | -76.8% | -74.4% | 34.2% | lower time in every pair, beyond control spread |
| Visit 24 typed JSX rows | 218394 | 78111 | -63.3% | -68.3% | -56.8% | 12.7% | lower time in every pair, beyond control spread |
| Parse, change a prop and print TSX | 235579 | 223950 | -8.6% | 6% | -19.2% | 19.9% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vast-types/bench/results/node-isolated.json node packages/vast-types/bench/compare.cjs
OUTPUT=packages/vast-types/bench/results/bun-isolated.json bun packages/vast-types/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vast-types results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
