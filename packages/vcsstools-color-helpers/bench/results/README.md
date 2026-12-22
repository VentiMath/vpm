# vcsstools-color-helpers measurements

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

Recorded 2026-12-22T23:22:48.700Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| sRGB to D50 | 55 | 55 | -0.3% | 3% | -4% | 5.8% | unestablished at this precision |
| D50 to OKLCH | 87 | 88 | 1.2% | 8% | 1.2% | 1.9% | unestablished at this precision |
| HSL to D50 | 86 | 92 | 7.2% | 8.3% | 2.4% | 1.6% | unestablished at this precision |
| P3 to sRGB | 122 | 128 | 7% | 10.4% | 4.4% | 2.3% | higher time in every pair, beyond control spread |
| WCAG contrast | 216 | 75 | -65.4% | -65.8% | -65% | 2.9% | lower time in every pair, beyond control spread |
| Rotating sRGB to D50 | 60 | 63 | 7.3% | 7.3% | 30.2% | 3.7% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T23:23:12.632Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| sRGB to D50 | 14 | 54 | 276.2% | 142.5% | 284.9% | 4.5% | unestablished at this precision |
| D50 to OKLCH | 55 | 68 | 25.3% | 21% | 26.3% | 4.3% | higher time in every pair, beyond control spread |
| HSL to D50 | 75 | 89 | 18.8% | 17.6% | 21.4% | 4.5% | higher time in every pair, beyond control spread |
| P3 to sRGB | 120 | 128 | 4.3% | 5.9% | 3.5% | 12% | unestablished at this precision |
| WCAG contrast | 121 | 63 | -47.4% | -25.4% | -48.2% | 4.9% | unestablished at this precision |
| Rotating sRGB to D50 | 64 | 59 | -7.5% | -5.4% | -10.5% | 4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcsstools-color-helpers/bench/results/node-isolated.json node packages/vcsstools-color-helpers/bench/compare.cjs
OUTPUT=packages/vcsstools-color-helpers/bench/results/bun-isolated.json bun packages/vcsstools-color-helpers/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcsstools-color-helpers results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
