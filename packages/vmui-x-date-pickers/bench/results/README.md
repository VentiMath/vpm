# vmui-x-date-pickers measurements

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

Recorded 2026-12-21T02:05:09.107Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Event start and end SSR | 2188284 | 615911 | -72.5% | -62.1% | -72.5% | 37% | unestablished at this precision |
| Empty reminder SSR | 1012498 | 396947 | -57.2% | -64.3% | -57.2% | 28.2% | lower time in every pair, beyond control spread |
| Saved reminder SSR | 931381 | 385856 | -56.1% | -73.3% | 129.2% | 44.9% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-21T02:05:30.206Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Event start and end SSR | 902482 | 275838 | -69.5% | -72.2% | -65.3% | 2.4% | lower time in every pair, beyond control spread |
| Empty reminder SSR | 424493 | 156467 | -65.6% | -64.2% | -76% | 44.5% | lower time in every pair, beyond control spread |
| Saved reminder SSR | 421689 | 146267 | -66.2% | -69.6% | -60.5% | 49.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmui-x-date-pickers/bench/results/node-isolated.json node packages/vmui-x-date-pickers/bench/compare.cjs
OUTPUT=packages/vmui-x-date-pickers/bench/results/bun-isolated.json bun packages/vmui-x-date-pickers/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmui-x-date-pickers results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
