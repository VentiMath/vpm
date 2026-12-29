# vtailwindcss-node measurements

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

Recorded 2026-12-29T21:33:19.819Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Theme and plugin compilation | 12416698 | 11878771 | -4.3% | -2.3% | -6% | 4.1% | unestablished at this precision |
| Encode stylesheet map | 225050 | 151024 | -33.7% | -37.6% | -29.7% | 4% | lower time in every pair, beyond control spread |
| Minify and compose media map | 174088 | 164663 | -5.4% | 1% | -5.4% | 1.3% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-29T21:33:41.493Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Theme and plugin compilation | 9792531 | 9196896 | -4.7% | -2.2% | -7.3% | 2.5% | unestablished at this precision |
| Encode stylesheet map | 143618 | 138771 | -3.6% | -8.9% | -0.3% | 9.6% | unestablished at this precision |
| Minify and compose media map | 154851 | 157700 | 0.9% | -1.1% | 1% | 1.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtailwindcss-node/bench/results/node-isolated.json node packages/vtailwindcss-node/bench/compare.cjs
OUTPUT=packages/vtailwindcss-node/bench/results/bun-isolated.json bun packages/vtailwindcss-node/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtailwindcss-node results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
