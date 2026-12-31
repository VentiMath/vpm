# vw3c-keyname measurements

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

Recorded 2026-12-31T17:16:56.104Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| modern letter keys | 8 | 6 | -30.4% | -25.9% | -35.4% | 6.9% | lower time in every pair, beyond control spread |
| modern navigation keys | 9 | 7 | -28% | -27.1% | -28.7% | 3% | lower time in every pair, beyond control spread |
| international and composition keys | 9 | 7 | -27.7% | -26.6% | -30.1% | 3.8% | lower time in every pair, beyond control spread |
| legacy key-code and shift fallback | 17 | 12 | -27.6% | -27.2% | -28.2% | 1.4% | lower time in every pair, beyond control spread |
| getter-backed keyboard events | 48 | 27 | -43.4% | -45.5% | -41.6% | 6.1% | lower time in every pair, beyond control spread |
| Mac Command+Shift fallback | 14 | 12 | -11.7% | -6.5% | -17.1% | 6.6% | unestablished at this precision |
| unidentified unmapped keys | 31 | 24 | -20.6% | -20.6% | -21.1% | 1.8% | lower time in every pair, beyond control spread |
| editor undo, task indentation and paragraph keys | 35 | 21 | -38.9% | -38.2% | -40.1% | 3.3% | lower time in every pair, beyond control spread |
| ProseMirror keymap shortcut dispatch | 48 | 46 | -3.5% | -2.6% | -5.5% | 9.4% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T17:17:36.233Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| modern letter keys | 35 | 3 | -90.5% | -90.4% | -90.5% | 2.9% | lower time in every pair, beyond control spread |
| modern navigation keys | 36 | 4 | -88.4% | -88.4% | -88.1% | 4.4% | lower time in every pair, beyond control spread |
| international and composition keys | 36 | 4 | -88.4% | -88.5% | -88.1% | 4.7% | lower time in every pair, beyond control spread |
| legacy key-code and shift fallback | 43 | 6 | -87.2% | -87.2% | -87.1% | 2.1% | lower time in every pair, beyond control spread |
| getter-backed keyboard events | 64 | 10 | -84.8% | -84.5% | -84.9% | 0.5% | lower time in every pair, beyond control spread |
| Mac Command+Shift fallback | 44 | 5 | -87.5% | -87.2% | -87.7% | 0.2% | lower time in every pair, beyond control spread |
| unidentified unmapped keys | 62 | 18 | -70.7% | -70.3% | -70.9% | 4.2% | lower time in every pair, beyond control spread |
| editor undo, task indentation and paragraph keys | 60 | 11 | -82.1% | -82.2% | -82% | 0.9% | lower time in every pair, beyond control spread |
| ProseMirror keymap shortcut dispatch | 76 | 35 | -54.7% | -54.3% | -55.2% | 8.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vw3c-keyname/bench/results/node-isolated.json node packages/vw3c-keyname/bench/compare.cjs
OUTPUT=packages/vw3c-keyname/bench/results/bun-isolated.json bun packages/vw3c-keyname/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vw3c-keyname results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
