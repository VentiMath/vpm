# vtiptap-extension-subscript measurements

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

Recorded 2026-12-29T22:45:55.587Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Configure and register schema | 213406 | 213718 | 2.9% | 5% | 0% | 41.2% | unestablished at this precision |
| Serialize marked text | 95 | 91 | -3.3% | -6.7% | -3.3% | 31.5% | unestablished at this precision |
| Toggle selected digit | 2761 | 2385 | -8.2% | 26.3% | -20% | 67.8% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-29T22:46:09.827Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Configure and register schema | 230944 | 248160 | -0.9% | 27.8% | -4.4% | 24.2% | unestablished at this precision |
| Serialize marked text | 361 | 317 | -8.6% | -33.1% | -7.8% | 27.3% | unestablished at this precision |
| Toggle selected digit | 1925 | 1857 | -2% | -12.1% | 2.1% | 77.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-subscript/bench/results/node-isolated.json node packages/vtiptap-extension-subscript/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-subscript/bench/results/bun-isolated.json bun packages/vtiptap-extension-subscript/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-subscript results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
