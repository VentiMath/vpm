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

Recorded 2027-01-01T07:49:48.001Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Vite production CSS build | 17461333 | 16401417 | -4.3% | -6.9% | 3.5% | 36.9% | unestablished at this precision |
| Repeat dev transform | 3227432 | 3137949 | -3.7% | -6.6% | 4.1% | 23.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T07:50:11.613Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Vite production CSS build | 14196011 | 13144948 | -7.7% | -3.6% | -16.4% | 16.8% | unestablished at this precision |
| Repeat dev transform | 3201125 | 3171219 | -2.2% | -2.2% | -3.8% | 16.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtailwindcss-vite/bench/confirmation/node-isolated.json node packages/vtailwindcss-vite/bench/compare.cjs
OUTPUT=packages/vtailwindcss-vite/bench/confirmation/bun-isolated.json bun packages/vtailwindcss-vite/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtailwindcss-vite confirmation compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
