# vxmlchars measurements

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

Recorded 2026-12-22T11:11:48.296Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| SVG attribute characters | 105 | 90 | -14% | -14.6% | -13.1% | 0.9% | lower time in every pair, beyond control spread |
| Unicode local names | 87 | 21 | -75.8% | -77.2% | -75.8% | 3% | lower time in every pair, beyond control spread |
| XML name pattern | 52 | 51 | -3% | -4.7% | -2.3% | 1.7% | unestablished at this precision |
| saxes SVG with 42 paths | 24365 | 21776 | -11.1% | -10.2% | -11.1% | 1.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-22T11:12:06.906Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| SVG attribute characters | 370 | 73 | -80.2% | -80.1% | -80.3% | 0.4% | lower time in every pair, beyond control spread |
| Unicode local names | 124 | 15 | -87.6% | -87.6% | -87.5% | 12.1% | lower time in every pair, beyond control spread |
| XML name pattern | 18 | 18 | 1.4% | -0.7% | 179.8% | 0.4% | unestablished at this precision |
| saxes SVG with 42 paths | 26515 | 24408 | -8% | -6.9% | -8% | 5.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vxmlchars/bench/results/node-isolated.json node packages/vxmlchars/bench/compare.cjs
OUTPUT=packages/vxmlchars/bench/results/bun-isolated.json bun packages/vxmlchars/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vxmlchars results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
