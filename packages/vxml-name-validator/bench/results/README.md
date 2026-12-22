# vxml-name-validator measurements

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

Recorded 2026-12-22T03:19:31.643Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| DOM names | 21 | 14 | -30.5% | -27.4% | -33.2% | 9.7% | lower time in every pair, beyond control spread |
| Qualified names | 37 | 18 | -50.6% | -48.9% | -54.1% | 6.6% | lower time in every pair, beyond control spread |
| Unicode and invalid names | 37 | 18 | -52.7% | -52.1% | -53.1% | 15.9% | lower time in every pair, beyond control spread |
| jsdom SVG group and attributes | 3097 | 3094 | 1.4% | -4.3% | 5% | 10.9% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T03:19:51.964Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| DOM names | 8 | 8 | -0.9% | -0.1% | -30% | 1.9% | unestablished at this precision |
| Qualified names | 17 | 8 | -49.7% | -49.7% | -53.8% | 3.7% | lower time in every pair, beyond control spread |
| Unicode and invalid names | 19 | 14 | -27.7% | -27.7% | -29% | 3.2% | lower time in every pair, beyond control spread |
| jsdom SVG group and attributes | 1547 | 1561 | 3.5% | -6.7% | 8.7% | 6.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vxml-name-validator/bench/results/node-isolated.json node packages/vxml-name-validator/bench/compare.cjs
OUTPUT=packages/vxml-name-validator/bench/results/bun-isolated.json bun packages/vxml-name-validator/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vxml-name-validator results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
