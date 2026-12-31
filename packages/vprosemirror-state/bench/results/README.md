# vprosemirror-state measurements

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

Recorded 2026-12-31T09:16:09.745Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| move a toolbar selection with eight plugin fields | 571 | 278 | -51.6% | -50.7% | -52.3% | 4.2% | lower time in every pair, beyond control spread |
| append a trailing paragraph after a document change | 3882 | 3031 | -21.5% | -10.7% | -27.5% | 2% | lower time in every pair, beyond control spread |
| create state without plugins | 253 | 82 | -67.1% | -68.3% | -66.5% | 2.5% | lower time in every pair, beyond control spread |
| create state with eight plugin fields | 796 | 441 | -44.6% | -46.6% | -43.2% | 1% | lower time in every pair, beyond control spread |
| apply metadata with eight plugin fields | 435 | 253 | -41.9% | -42.3% | -41.9% | 2.1% | lower time in every pair, beyond control spread |
| type into a text selection | 1684 | 1392 | -19.8% | -16.4% | -26.9% | 7.1% | lower time in every pair, beyond control spread |
| replace a marked selection | 2547 | 1641 | -36.3% | -43.6% | -30.6% | 21.2% | lower time in every pair, beyond control spread |
| append a plugin transaction | 4184 | 3188 | -29.3% | -29.6% | -22.7% | 10.5% | lower time in every pair, beyond control spread |
| serialize and restore plugin state | 1978 | 1633 | -17.3% | -21.2% | -17.3% | 19.4% | unestablished at this precision |
| reconfigure retained plugin fields | 456 | 272 | -39.8% | -38.2% | -39.8% | 3.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T09:16:49.409Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| move a toolbar selection with eight plugin fields | 381 | 183 | -51.9% | -53.1% | -51.5% | 1.6% | lower time in every pair, beyond control spread |
| append a trailing paragraph after a document change | 1866 | 2045 | 9.5% | 6.7% | 11.2% | 3.4% | unestablished at this precision |
| create state without plugins | 136 | 108 | -20.7% | -20.7% | -20.7% | 0.6% | lower time in every pair, beyond control spread |
| create state with eight plugin fields | 664 | 249 | -62.5% | -63% | -62.1% | 1.5% | lower time in every pair, beyond control spread |
| apply metadata with eight plugin fields | 349 | 196 | -43.9% | -45% | -37.9% | 2.1% | lower time in every pair, beyond control spread |
| type into a text selection | 999 | 1054 | 5.5% | 5.5% | 6.5% | 10.3% | unestablished at this precision |
| replace a marked selection | 1433 | 1123 | -21.7% | -17.6% | -23.5% | 9.3% | lower time in every pair, beyond control spread |
| append a plugin transaction | 2348 | 2611 | 9.8% | 9.6% | 12.9% | 2% | higher time in every pair, beyond control spread |
| serialize and restore plugin state | 998 | 708 | -29.1% | -27.6% | -29.9% | 3.2% | lower time in every pair, beyond control spread |
| reconfigure retained plugin fields | 314 | 133 | -57.5% | -57.8% | -57.5% | 2.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vprosemirror-state/bench/results/node-isolated.json node packages/vprosemirror-state/bench/compare.cjs
OUTPUT=packages/vprosemirror-state/bench/results/bun-isolated.json bun packages/vprosemirror-state/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vprosemirror-state results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
