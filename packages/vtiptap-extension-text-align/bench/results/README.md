# vtiptap-extension-text-align measurements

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

Recorded 2026-12-30T00:50:07.803Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build editor schema | 202593 | 188231 | -3.7% | -3% | -14.5% | 25.2% | unestablished at this precision |
| Read pasted alignment | 429 | 14 | -96.7% | -96.7% | -96.6% | 4.6% | lower time in every pair, beyond control spread |
| Serialize aligned heading | 351 | 322 | -8% | -8% | -8% | 0.3% | lower time in every pair, beyond control spread |
| Align a heading and paragraph | 5166 | 4411 | -18.5% | -6.9% | -25% | 20.2% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T00:50:34.612Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build editor schema | 187849 | 185302 | -2.8% | 0.8% | -4.7% | 2.7% | unestablished at this precision |
| Read pasted alignment | 315 | 8 | -97.3% | -97.3% | -97.4% | 37.2% | lower time in every pair, beyond control spread |
| Serialize aligned heading | 521 | 503 | -5.5% | -5.5% | 5.6% | 48.7% | unestablished at this precision |
| Align a heading and paragraph | 2715 | 2177 | -18.1% | -23.8% | -12.6% | 19.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-text-align/bench/results/node-isolated.json node packages/vtiptap-extension-text-align/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-text-align/bench/results/bun-isolated.json bun packages/vtiptap-extension-text-align/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-text-align results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
