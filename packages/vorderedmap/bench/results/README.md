# vorderedmap measurements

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

Recorded 2026-12-31T17:32:04.897Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct 16 entries | 70 | 219 | 214.5% | 209.2% | 214.5% | 1% | higher time in every pair, beyond control spread |
| update 16-entry map | 28 | 31 | 13.3% | 13.8% | 11.9% | 3.5% | higher time in every pair, beyond control spread |
| lookup 128-entry map | 182 | 47 | -74.3% | -73.9% | -74.5% | 5.8% | lower time in every pair, beyond control spread |
| append overlapping 128-entry maps | 18394 | 3571 | -81% | -81% | -80.5% | 4.2% | lower time in every pair, beyond control spread |
| subtract overlapping 128-entry maps | 18527 | 3276 | -82.3% | -82% | -82.7% | 4.5% | lower time in every pair, beyond control spread |
| ProseMirror 1.26.0 schema construction | 21807 | 21249 | -0.4% | -0.4% | -1.4% | 16.8% | unestablished at this precision |
| import SimpleEditor node and mark records | 618 | 821 | 30.4% | 36.1% | 26.7% | 4.4% | higher time in every pair, beyond control spread |
| compile the SimpleEditor schema shape with Model 1.26.0 | 35209 | 34290 | 0.1% | 2.3% | -4.2% | 27.9% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T17:32:44.758Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct 16 entries | 109 | 115 | 6.6% | 2.5% | 56.3% | 6.7% | unestablished at this precision |
| update 16-entry map | 37 | 43 | 12.8% | 12.8% | 14.7% | 13.4% | unestablished at this precision |
| lookup 128-entry map | 197 | 41 | -79% | -79.5% | -77.4% | 1% | lower time in every pair, beyond control spread |
| append overlapping 128-entry maps | 31200 | 2700 | -91.5% | -91.5% | -91.5% | 2.2% | lower time in every pair, beyond control spread |
| subtract overlapping 128-entry maps | 31322 | 2404 | -92.3% | -88% | -92.3% | 5.3% | lower time in every pair, beyond control spread |
| ProseMirror 1.26.0 schema construction | 14448 | 14964 | 0.9% | 7.5% | 0.9% | 3.7% | unestablished at this precision |
| import SimpleEditor node and mark records | 146 | 168 | 14.8% | 16.3% | 13.1% | 15% | unestablished at this precision |
| compile the SimpleEditor schema shape with Model 1.26.0 | 27420 | 28069 | 0.7% | 0.7% | 4.5% | 2.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vorderedmap/bench/results/node-isolated.json node packages/vorderedmap/bench/compare.cjs
OUTPUT=packages/vorderedmap/bench/results/bun-isolated.json bun packages/vorderedmap/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vorderedmap results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
