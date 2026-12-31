# vrope-sequence measurements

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

Recorded 2026-12-31T17:35:56.378Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| snapshot 32 array entries | 6 | 35 | 434.6% | 434.3% | 566.4% | 4.7% | higher time in every pair, beyond control spread |
| append 16 entries to 4096-item sequence | 107 | 166 | 55.8% | 53.5% | 81.3% | 0.9% | higher time in every pair, beyond control spread |
| concatenate two 8192-item sequences | 11 | 23 | 113.5% | 127% | 102.4% | 9.2% | higher time in every pair, beyond control spread |
| slice middle 4096 of 16384 entries | 355 | 265 | -25.3% | -22.5% | -29.3% | 6% | lower time in every pair, beyond control spread |
| random lookup in 16384 entries | 20 | 28 | 39% | 54.4% | 35.7% | 4.5% | higher time in every pair, beyond control spread |
| reverse scan 4096 entries | 9976 | 11353 | 13.8% | 16.6% | 13.8% | 1.4% | higher time in every pair, beyond control spread |
| flatten 16384 entries to array | 104348 | 35248 | -65.7% | -66.8% | -61.8% | 5.7% | lower time in every pair, beyond control spread |
| append a single record to 99 history entries | 112 | 163 | 45.1% | 47.9% | 45.1% | 2.6% | higher time in every pair, beyond control spread |
| prosemirror-history 32 edits and undo | 126524 | 143872 | 6.3% | 13.8% | 6.3% | 27.7% | unestablished at this precision |
| prosemirror-history 16 grouped edits and undo | 31494 | 36893 | 15.4% | 16.3% | 11.9% | 13.5% | unestablished at this precision |
| vprosemirror-history 32 edits and undo | 137576 | 139357 | 4.1% | 6.4% | -8.7% | 9.4% | unestablished at this precision |
| vprosemirror-history 16 grouped edits and undo | 32955 | 40558 | 24.6% | 31.7% | 13.5% | 2.6% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T17:36:44.314Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| snapshot 32 array entries | 3 | 42 | 1168.5% | 1168.5% | 1142.4% | 4.5% | higher time in every pair, beyond control spread |
| append 16 entries to 4096-item sequence | 101 | 161 | 57.5% | 57.5% | 61.3% | 5.9% | higher time in every pair, beyond control spread |
| concatenate two 8192-item sequences | 20 | 19 | -7.4% | -7.4% | -7.9% | 2% | lower time in every pair, beyond control spread |
| slice middle 4096 of 16384 entries | 555 | 357 | -36% | -38.8% | -32.3% | 2.4% | lower time in every pair, beyond control spread |
| random lookup in 16384 entries | 59 | 19 | -67.5% | -65.4% | -67.9% | 4.5% | lower time in every pair, beyond control spread |
| reverse scan 4096 entries | 3710 | 3902 | 5% | 4.8% | 5% | 0.3% | higher time in every pair, beyond control spread |
| flatten 16384 entries to array | 84117 | 19283 | -76.8% | -76.8% | -76.9% | 2.2% | lower time in every pair, beyond control spread |
| append a single record to 99 history entries | 97 | 164 | 78.9% | 66.8% | 79.6% | 13.4% | higher time in every pair, beyond control spread |
| prosemirror-history 32 edits and undo | 76544 | 69135 | -1.6% | -11.8% | 2.5% | 42.4% | unestablished at this precision |
| prosemirror-history 16 grouped edits and undo | 19385 | 18338 | 2.9% | -7.2% | 5.1% | 50.4% | unestablished at this precision |
| vprosemirror-history 32 edits and undo | 92308 | 88311 | 5.3% | -6.8% | 7% | 37.2% | unestablished at this precision |
| vprosemirror-history 16 grouped edits and undo | 22372 | 22153 | 7.3% | -3.9% | 7.9% | 37.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vrope-sequence/bench/results/node-isolated.json node packages/vrope-sequence/bench/compare.cjs
OUTPUT=packages/vrope-sequence/bench/results/bun-isolated.json bun packages/vrope-sequence/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vrope-sequence results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
