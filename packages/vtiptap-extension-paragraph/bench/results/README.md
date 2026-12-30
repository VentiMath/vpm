# vtiptap-extension-paragraph measurements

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

Recorded 2026-12-30T08:58:20.302Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit and Text Align | 164859 | 181275 | 9% | 1.3% | 13.7% | 5.8% | unestablished at this precision |
| Create a blank document | 385 | 383 | -1.5% | -1.5% | -0.3% | 5.8% | unestablished at this precision |
| Serialize 11 paragraphs with alignment | 2359 | 2438 | 1.7% | 1.5% | 2.8% | 0.3% | unestablished at this precision |
| Return a heading to an aligned paragraph | 43513 | 44395 | 2% | 2.1% | 1.9% | 0.3% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T08:58:36.943Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit and Text Align | 175023 | 179129 | 2.9% | -0.2% | 5.8% | 12.2% | unestablished at this precision |
| Create a blank document | 187 | 190 | -1.5% | -9.4% | 8.7% | 19.6% | unestablished at this precision |
| Serialize 11 paragraphs with alignment | 5219 | 5174 | -0.4% | 11.3% | -17.1% | 1.4% | unestablished at this precision |
| Return a heading to an aligned paragraph | 36585 | 36868 | 1% | 10.2% | -8.6% | 40.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-paragraph/bench/results/node-isolated.json node packages/vtiptap-extension-paragraph/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-paragraph/bench/results/bun-isolated.json bun packages/vtiptap-extension-paragraph/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-paragraph results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
