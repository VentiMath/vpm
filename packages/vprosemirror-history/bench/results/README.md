# vprosemirror-history measurements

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

Recorded 2026-12-31T09:14:45.928Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| undo and redo with an active range | 4787 | 3012 | -37% | -31.1% | -37% | 14% | lower time in every pair, beyond control spread |
| undo and redo after moving the cursor | 5388 | 4001 | -26.2% | -28.2% | -25.4% | 6.7% | lower time in every pair, beyond control spread |
| record 16 grouped typing edits | 32937 | 37548 | 15.2% | 15.2% | 8.8% | 6% | unestablished at this precision |
| record 32 separate history events | 70653 | 79203 | 11.5% | 13.3% | 1.7% | 4.1% | unestablished at this precision |
| undo 32 separate events | 86128 | 73119 | -13.9% | -4.8% | -20.6% | 11.2% | unestablished at this precision |
| redo 32 separate events | 60076 | 51890 | -13.2% | -13.2% | -13.8% | 14.3% | unestablished at this precision |
| undo through 256 untracked position maps | 26937 | 21783 | -18.8% | -17.7% | -18.8% | 2.2% | lower time in every pair, beyond control spread |
| invalidate redo with a new edit | 2517 | 2100 | -16.1% | -13.5% | -16.6% | 17.1% | unestablished at this precision |
| record 64 events with depth 16 | 143606 | 135836 | -8.2% | 4.8% | -11.7% | 7.3% | unestablished at this precision |
| 160 partial undo and redo cycles | 653599 | 515319 | -17.5% | -11.1% | -23.1% | 5.8% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T09:15:26.146Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| undo and redo with an active range | 2998 | 2290 | -23.4% | -24.3% | -23% | 1.4% | lower time in every pair, beyond control spread |
| undo and redo after moving the cursor | 3016 | 2253 | -25.1% | -24.2% | -26% | 4.7% | lower time in every pair, beyond control spread |
| record 16 grouped typing edits | 22095 | 31080 | 42% | 28.7% | 56.7% | 7.2% | higher time in every pair, beyond control spread |
| record 32 separate history events | 49362 | 73087 | 47.6% | 54% | 44.4% | 4.9% | higher time in every pair, beyond control spread |
| undo 32 separate events | 65017 | 67975 | 3.9% | 3.3% | 5.2% | 7.4% | unestablished at this precision |
| redo 32 separate events | 51644 | 55315 | 6.1% | 7.5% | 5.9% | 4.5% | higher time in every pair, beyond control spread |
| undo through 256 untracked position maps | 26556 | 34234 | 28.6% | 28.1% | 28.6% | 2.3% | higher time in every pair, beyond control spread |
| invalidate redo with a new edit | 1115 | 1489 | 34.9% | 33.1% | 35.6% | 3.9% | higher time in every pair, beyond control spread |
| record 64 events with depth 16 | 75553 | 104612 | 35.3% | 32.9% | 38.3% | 1.9% | higher time in every pair, beyond control spread |
| 160 partial undo and redo cycles | 475517 | 562696 | 17.2% | 18.5% | 16.5% | 1.4% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprosemirror-history/bench/results/node-isolated.json node packages/vprosemirror-history/bench/compare.cjs
OUTPUT=packages/vprosemirror-history/bench/results/bun-isolated.json bun packages/vprosemirror-history/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-history results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
