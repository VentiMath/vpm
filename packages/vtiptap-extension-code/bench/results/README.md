# vtiptap-extension-code measurements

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

Recorded 2026-12-30T04:40:06.112Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 165324 | 166285 | 0.9% | -0.9% | 7.3% | 2% | unestablished at this precision |
| Serialize a toolbar mark | 75 | 75 | 0.1% | -0.3% | 0.1% | 1.4% | unestablished at this precision |
| Check successive keystrokes after a paragraph | 5325 | 289 | -94.5% | -94.5% | -94.6% | 2% | lower time in every pair, beyond control spread |
| Match four code endings with prefixes | 163 | 126 | -23% | -22.8% | -23% | 1.2% | lower time in every pair, beyond control spread |
| Find three inline snippets in a paste | 152 | 137 | -9.7% | -10.8% | -9.3% | 0.3% | lower time in every pair, beyond control spread |
| Toggle a toolbar selection | 2757 | 2606 | -5.2% | -10.4% | -5.2% | 29.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T04:40:31.285Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 172331 | 177870 | 2.8% | 3.1% | 1% | 3.6% | unestablished at this precision |
| Serialize a toolbar mark | 253 | 248 | 2.8% | -11.5% | 12.5% | 19.3% | unestablished at this precision |
| Check successive keystrokes after a paragraph | 888 | 110 | -87.8% | -88.7% | -87.2% | 0.7% | lower time in every pair, beyond control spread |
| Match four code endings with prefixes | 156 | 101 | -36.1% | -36.6% | -32.6% | 5.1% | lower time in every pair, beyond control spread |
| Find three inline snippets in a paste | 118 | 120 | 0.2% | 0.2% | 3.5% | 9.2% | unestablished at this precision |
| Toggle a toolbar selection | 1523 | 1726 | 13.9% | 21.7% | 5.6% | 12.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-code/bench/results/node-isolated.json node packages/vtiptap-extension-code/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-code/bench/results/bun-isolated.json bun packages/vtiptap-extension-code/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-code results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
