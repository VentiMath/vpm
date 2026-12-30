# vtiptap-extension-heading measurements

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

Recorded 2026-12-30T05:59:32.169Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 183493 | 169088 | -8.5% | -11.1% | -2.5% | 7.2% | unestablished at this precision |
| Serialize saved node | 100 | 93 | -6.2% | -5.6% | -6.8% | 4% | lower time in every pair, beyond control spread |
| Check heading rules over 16 typed prefixes | 1008 | 272 | -73.1% | -73.1% | -73.2% | 1.3% | lower time in every pair, beyond control spread |
| Serialize all four menu levels | 413 | 392 | -4.4% | -3.2% | -6% | 2.7% | lower time in every pair, beyond control spread |
| Apply toolbar transform to a paragraph | 2321 | 2329 | 1.2% | 1.2% | 2.6% | 8.5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T05:59:53.310Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 174573 | 167204 | -3% | 2.4% | -13.2% | 9.1% | unestablished at this precision |
| Serialize saved node | 283 | 272 | -0.9% | -11.2% | 4.6% | 27.1% | unestablished at this precision |
| Check heading rules over 16 typed prefixes | 836 | 196 | -76.4% | -76.5% | -76.3% | 3.9% | lower time in every pair, beyond control spread |
| Serialize all four menu levels | 1207 | 1172 | -0.6% | -7.4% | -0.6% | 26.4% | unestablished at this precision |
| Apply toolbar transform to a paragraph | 1204 | 1144 | -5.6% | -6.6% | -4.5% | 22.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-heading/bench/results/node-isolated.json node packages/vtiptap-extension-heading/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-heading/bench/results/bun-isolated.json bun packages/vtiptap-extension-heading/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-heading results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
