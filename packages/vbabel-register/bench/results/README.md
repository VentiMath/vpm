# vbabel-register measurements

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

Recorded 2026-12-29T02:23:47.238Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and revert | 2183 | 1637 | -24.8% | -21.8% | -24.8% | 13.2% | unestablished at this precision |
| TypeScript transform | 1709225 | 1828149 | 6.7% | 24.8% | -1.6% | 63.5% | unestablished at this precision |
| Cached TypeScript reload | 129260 | 154565 | 14.2% | 19.7% | -2% | 47.6% | unestablished at this precision |
| Ignored file | 40784 | 39978 | -11.9% | -18.2% | 0.4% | 43.7% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T02:24:08.583Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and revert | 4036 | 3200 | -19.5% | -19.5% | -21% | 27.1% | unestablished at this precision |
| TypeScript transform | 2613406 | 2068675 | -13% | -35.1% | 44.9% | 30.2% | unestablished at this precision |
| Cached TypeScript reload | 197794 | 178117 | -13.6% | -13.6% | 39.6% | 26.1% | unestablished at this precision |
| Ignored file | 47061 | 53283 | 9.3% | -16% | 62.1% | 20.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-register/bench/results/node-isolated.json node packages/vbabel-register/bench/compare.cjs
OUTPUT=packages/vbabel-register/bench/results/bun-isolated.json bun packages/vbabel-register/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-register results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
