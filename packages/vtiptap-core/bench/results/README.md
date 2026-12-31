# vtiptap-core measurements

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

Recorded 2026-12-31T17:52:04.152Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| mount editor with StarterKit and eight extensions, then destroy | 2062216 | 1123143 | -44.3% | -43.8% | -45.6% | 19.7% | lower time in every pair, beyond control spread |
| silently replace saved headings, marks and numbered lists | 662789 | 500094 | -25% | -17.7% | -32.1% | 13% | lower time in every pair, beyond control spread |
| toggle bold on the selected text without history | 83574 | 78829 | -5.6% | -10.4% | -2.9% | 1.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T17:52:22.608Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| mount editor with StarterKit and eight extensions, then destroy | 1496087 | 818528 | -45.4% | -43.1% | -49.4% | 3.4% | lower time in every pair, beyond control spread |
| silently replace saved headings, marks and numbered lists | 569052 | 297148 | -47.5% | -46% | -49.3% | 3.4% | lower time in every pair, beyond control spread |
| toggle bold on the selected text without history | 139601 | 104513 | -24.2% | -25.6% | -21.9% | 7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-core/bench/results/node-isolated.json node packages/vtiptap-core/bench/compare.cjs
OUTPUT=packages/vtiptap-core/bench/results/bun-isolated.json bun packages/vtiptap-core/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-core results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
