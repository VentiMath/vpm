# vwrap-ansi measurements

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

Recorded 2026-12-24T21:54:28.207Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Ionic sync output vs 7.0.0 | 18717 | 700 | -96.3% | -96.4% | -96.2% | 17.9% | lower time in every pair, beyond control spread |
| CLIUI option vs 7.0.0 | 14012 | 562 | -96.1% | -96% | -96.1% | 3.1% | lower time in every pair, beyond control spread |
| Styled message vs 11.0.0 | 2829 | 1409 | -51.5% | -49.4% | -51.5% | 6.9% | lower time in every pair, beyond control spread |
| Wide label vs 11.0.0 | 16811 | 764 | -95.5% | -95.4% | -95.5% | 7.7% | lower time in every pair, beyond control spread |
| Tab stops vs 11.0.0 | 889 | 437 | -51.5% | -46.8% | -51.9% | 3.2% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-24T21:54:58.613Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Ionic sync output vs 7.0.0 | 6899 | 422 | -94% | -94.2% | -93.6% | 15% | lower time in every pair, beyond control spread |
| CLIUI option vs 7.0.0 | 5158 | 338 | -93.6% | -94.1% | -93.2% | 17% | lower time in every pair, beyond control spread |
| Styled message vs 11.0.0 | 2377 | 822 | -65.7% | -65.7% | -65.2% | 1.2% | lower time in every pair, beyond control spread |
| Wide label vs 11.0.0 | 4373 | 653 | -85.3% | -85.8% | -84.9% | 4.4% | lower time in every pair, beyond control spread |
| Tab stops vs 11.0.0 | 891 | 386 | -57.8% | -58.7% | -55.7% | 1.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vwrap-ansi/bench/results/node-isolated.json node packages/vwrap-ansi/bench/compare.cjs
OUTPUT=packages/vwrap-ansi/bench/results/bun-isolated.json bun packages/vwrap-ansi/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vwrap-ansi results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
