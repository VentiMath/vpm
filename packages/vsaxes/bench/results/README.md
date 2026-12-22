# vsaxes measurements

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

Recorded 2026-12-22T11:56:46.539Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| XML fragment | 1203 | 2759 | 129.9% | 129.9% | 129.4% | 1.7% | higher time in every pair, beyond control spread |
| VLX formula | 16739 | 34047 | 102.2% | 101.3% | 103.8% | 1.2% | higher time in every pair, beyond control spread |
| jsdom VLX DOMParser | 570508 | 493083 | -13.4% | -25.9% | -10.3% | 10.6% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T11:57:03.229Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| XML fragment | 1259 | 1921 | 53.4% | 1.2% | 53.4% | 47.4% | unestablished at this precision |
| VLX formula | 17908 | 26773 | 49.5% | 57.2% | 40.6% | 67.3% | unestablished at this precision |
| jsdom VLX DOMParser | 307509 | 307983 | 0.2% | -1.3% | 2.9% | 23.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vsaxes/bench/results/node-isolated.json node packages/vsaxes/bench/compare.cjs
OUTPUT=packages/vsaxes/bench/results/bun-isolated.json bun packages/vsaxes/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vsaxes results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
