# vbabel-plugin-syntax-typescript measurements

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

Recorded 2026-12-28T05:41:42.806Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Enable TypeScript | 61 | 37 | -37.1% | -37.1% | -36.1% | 76.7% | unestablished at this precision |
| Switch Flow and JSX to TSX | 217 | 95 | -55.2% | -49.6% | -61.3% | 38% | lower time in every pair, beyond control spread |
| Configure and parse a TSX component | 9157 | 11785 | 33% | 56.2% | -14.9% | 24.4% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T05:41:57.845Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Enable TypeScript | 81 | 56 | -37.5% | -43.1% | -21.5% | 2.8% | lower time in every pair, beyond control spread |
| Switch Flow and JSX to TSX | 169 | 77 | -53.4% | -55% | -53.4% | 40.3% | lower time in every pair, beyond control spread |
| Configure and parse a TSX component | 25359 | 25214 | -4.9% | -13.9% | -1.1% | 30.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-plugin-syntax-typescript/bench/results/node-isolated.json node packages/vbabel-plugin-syntax-typescript/bench/compare.cjs
OUTPUT=packages/vbabel-plugin-syntax-typescript/bench/results/bun-isolated.json bun packages/vbabel-plugin-syntax-typescript/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-plugin-syntax-typescript results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
