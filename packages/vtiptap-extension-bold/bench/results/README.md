# vtiptap-extension-bold measurements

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

Recorded 2026-12-30T03:47:26.286Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 175245 | 174345 | -4.7% | -6.4% | 4.3% | 20.1% | unestablished at this precision |
| Serialize a toolbar mark | 286 | 76 | -73.4% | -71.8% | -73.6% | 21.5% | lower time in every pair, beyond control spread |
| Scan four typed endings | 93 | 101 | 8.2% | 9.8% | 7.7% | 1.5% | higher time in every pair, beyond control spread |
| Scan two pasted spans | 139 | 141 | 1% | 1.6% | 0.4% | 0.4% | unestablished at this precision |
| Toggle a toolbar selection | 2754 | 2787 | 1.2% | 22.8% | -6.5% | 7.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T03:47:46.484Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 179312 | 178495 | -2.6% | -6% | -2.6% | 13% | unestablished at this precision |
| Serialize a toolbar mark | 369 | 230 | -37.7% | -45% | -30.7% | 10.2% | lower time in every pair, beyond control spread |
| Scan four typed endings | 70 | 72 | 2.4% | 0% | 3.6% | 7.8% | unestablished at this precision |
| Scan two pasted spans | 89 | 88 | -2.3% | -3.8% | -0.6% | 3% | unestablished at this precision |
| Toggle a toolbar selection | 1812 | 1613 | -10.4% | -9.7% | -17.1% | 28.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-bold/bench/results/node-isolated.json node packages/vtiptap-extension-bold/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-bold/bench/results/bun-isolated.json bun packages/vtiptap-extension-bold/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-bold results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
