# vprosemirror-keymap measurements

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

Recorded 2026-12-31T17:19:22.871Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| compile eight shortcut bindings | 1188 | 785 | -34% | -33.7% | -34.8% | 5% | lower time in every pair, beyond control spread |
| compile 48 function-key bindings | 8721 | 6991 | -20.2% | -21.3% | -20.2% | 4.2% | lower time in every pair, beyond control spread |
| create an eight-binding plugin | 1326 | 1018 | -23.5% | -24.3% | -23.5% | 0.8% | lower time in every pair, beyond control spread |
| dispatch unmodified keys | 23 | 22 | -4.6% | -6.8% | -4.4% | 1.4% | lower time in every pair, beyond control spread |
| dispatch modifier shortcuts | 68 | 29 | -58.9% | -62.1% | -56.1% | 10.3% | lower time in every pair, beyond control spread |
| walk editor plugins for shortcuts and ordinary typing | 704 | 146 | -79.2% | -79.2% | -79% | 2.7% | lower time in every pair, beyond control spread |
| dispatch shifted literal characters | 92 | 27 | -70.2% | -70.7% | -69.9% | 2.2% | lower time in every pair, beyond control spread |
| dispatch non-US modifier fallback | 146 | 35 | -75.9% | -76.8% | -74.7% | 3.5% | lower time in every pair, beyond control spread |
| leave Windows AltGraph input unhandled | 67 | 23 | -65.4% | -66.6% | -64.7% | 3.7% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T17:20:09.468Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| compile eight shortcut bindings | 421 | 459 | 9.5% | 29.9% | 9% | 7.5% | higher time in every pair, beyond control spread |
| compile 48 function-key bindings | 3135 | 4224 | 34.1% | 35% | 30.3% | 9.5% | higher time in every pair, beyond control spread |
| create an eight-binding plugin | 523 | 624 | 19.3% | 17.1% | 21.2% | 4.4% | higher time in every pair, beyond control spread |
| dispatch unmodified keys | 41 | 10 | -75.6% | -75.8% | -75.6% | 8% | lower time in every pair, beyond control spread |
| dispatch modifier shortcuts | 85 | 10 | -87.7% | -87.9% | -87.7% | 10.7% | lower time in every pair, beyond control spread |
| walk editor plugins for shortcuts and ordinary typing | 762 | 71 | -90.6% | -90.5% | -90.8% | 8.7% | lower time in every pair, beyond control spread |
| dispatch shifted literal characters | 110 | 15 | -86.6% | -86.2% | -86.6% | 12.5% | lower time in every pair, beyond control spread |
| dispatch non-US modifier fallback | 130 | 16 | -87.3% | -87.5% | -87.3% | 6% | lower time in every pair, beyond control spread |
| leave Windows AltGraph input unhandled | 99 | 13 | -86.4% | -86.8% | -86.3% | 6.1% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprosemirror-keymap/bench/results/node-isolated.json node packages/vprosemirror-keymap/bench/compare.cjs
OUTPUT=packages/vprosemirror-keymap/bench/results/bun-isolated.json bun packages/vprosemirror-keymap/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-keymap results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
