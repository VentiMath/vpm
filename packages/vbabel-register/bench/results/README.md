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

Recorded 2026-12-29T01:44:28.603Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and revert | 2082 | 1578 | -24.2% | -24.2% | -22.9% | 7% | lower time in every pair, beyond control spread |
| TypeScript transform | 1595516 | 1590802 | -0.6% | 28.8% | -17.5% | 4.3% | unestablished at this precision |
| Cached TypeScript reload | 125060 | 116642 | -7.3% | -14% | -7.3% | 5.4% | unestablished at this precision |
| Ignored file | 35173 | 35828 | 2.7% | 5.9% | 2.7% | 4.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T01:44:47.987Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register and revert | 3803 | 2978 | -21.1% | -21.1% | -19.9% | 1.5% | lower time in every pair, beyond control spread |
| TypeScript transform | 1639229 | 1672625 | 1.9% | 8.1% | -2.9% | 27.6% | unestablished at this precision |
| Cached TypeScript reload | 136469 | 136822 | 0.4% | 0.4% | 0.8% | 6.3% | unestablished at this precision |
| Ignored file | 39378 | 39804 | 1.2% | 1.2% | -5.3% | 7.4% | unestablished at this precision |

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
