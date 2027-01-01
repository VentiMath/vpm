# vtailwindcss-vite measurements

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

Recorded 2027-01-01T07:48:42.849Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Vite production CSS build | 19865844 | 25717510 | 15.7% | 29.6% | 10.6% | 2.7% | higher time in every pair, beyond control spread |
| Repeat dev transform | 3524854 | 4463905 | 28.9% | 32% | 5.1% | 46.7% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T07:49:10.541Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Vite production CSS build | 18836333 | 15169667 | -19.1% | -6.1% | -31% | 38.2% | unestablished at this precision |
| Repeat dev transform | 3433821 | 3452795 | -0.2% | 1.5% | -5.7% | 24.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtailwindcss-vite/bench/release/node-isolated.json node packages/vtailwindcss-vite/bench/compare.cjs
OUTPUT=packages/vtailwindcss-vite/bench/release/bun-isolated.json bun packages/vtailwindcss-vite/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtailwindcss-vite release compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
