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

Recorded 2026-12-31T09:17:35.095Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| mount editor with StarterKit and eight extensions, then destroy | 2113160 | 1157247 | -43.3% | -40.6% | -43.3% | 4.4% | lower time in every pair, beyond control spread |
| silently replace saved headings, marks and numbered lists | 713394 | 469632 | -33.5% | -37.3% | -30.1% | 3% | lower time in every pair, beyond control spread |
| toggle bold on the selected text without history | 87300 | 71271 | -20% | -21.2% | -14.9% | 4.7% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T09:17:53.251Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| mount editor with StarterKit and eight extensions, then destroy | 1491844 | 711627 | -52.7% | -52.7% | -51.5% | 26.9% | lower time in every pair, beyond control spread |
| silently replace saved headings, marks and numbered lists | 575651 | 256411 | -55.2% | -53.5% | -56.5% | 3.6% | lower time in every pair, beyond control spread |
| toggle bold on the selected text without history | 136634 | 124050 | -8.5% | -11.1% | -5.7% | 19% | unestablished at this precision |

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
