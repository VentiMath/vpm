# vtiptap-extension-code-block measurements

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

Recorded 2026-12-30T05:43:28.667Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 167421 | 177008 | 10.2% | 4.2% | 10.2% | 8.6% | unestablished at this precision |
| Serialize saved node | 99 | 96 | -3.3% | -4% | -0.9% | 1.1% | unestablished at this precision |
| Read four pasted language class lists | 208 | 63 | -69.6% | -69.6% | -69.8% | 0.5% | lower time in every pair, beyond control spread |
| Apply toolbar transform to a paragraph | 1991 | 1880 | -5.1% | -10.9% | 3.7% | 14.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T05:43:45.170Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 171825 | 169051 | -0.2% | 0.4% | -2.8% | 5.9% | unestablished at this precision |
| Serialize saved node | 284 | 290 | 2.8% | -16.7% | 25.6% | 26.4% | unestablished at this precision |
| Read four pasted language class lists | 262 | 62 | -76.6% | -79.1% | -73.1% | 25.5% | lower time in every pair, beyond control spread |
| Apply toolbar transform to a paragraph | 1078 | 1237 | 12.2% | 24.2% | -1.3% | 24.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-code-block/bench/results/node-isolated.json node packages/vtiptap-extension-code-block/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-code-block/bench/results/bun-isolated.json bun packages/vtiptap-extension-code-block/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-code-block results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
