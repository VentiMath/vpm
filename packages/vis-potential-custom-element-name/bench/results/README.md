# vis-potential-custom-element-name measurements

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

Recorded 2026-12-22T03:25:09.128Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Ordinary HTML | 21 | 12 | -40.8% | -40.3% | -41.7% | 4.9% | lower time in every pair, beyond control spread |
| Candidate names | 22 | 19 | -14.7% | -14.4% | -14.7% | 3% | lower time in every pair, beyond control spread |
| Unicode candidates | 23 | 12 | -46.3% | -49% | -43.5% | 3.5% | lower time in every pair, beyond control spread |
| Longer Unicode candidates | 25 | 21 | -14.3% | -4.9% | -14.3% | 7% | unestablished at this precision |
| Invalid candidates | 20 | 10 | -49.8% | -51% | -43.1% | 1.8% | lower time in every pair, beyond control spread |
| jsdom HTML element creation | 2683 | 2606 | -3.5% | -4.3% | 53.5% | 6.3% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T03:25:35.676Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Ordinary HTML | 27 | 7 | -74.8% | -74.7% | -74.8% | 4.2% | lower time in every pair, beyond control spread |
| Candidate names | 27 | 10 | -62.1% | -62.2% | -62.1% | 2.9% | lower time in every pair, beyond control spread |
| Unicode candidates | 23 | 12 | -48.7% | -47.6% | -48.7% | 2.7% | lower time in every pair, beyond control spread |
| Longer Unicode candidates | 30 | 18 | -40.9% | -64.4% | -39.3% | 2.9% | lower time in every pair, beyond control spread |
| Invalid candidates | 21 | 10 | -53.9% | -54% | -53.7% | 2.4% | lower time in every pair, beyond control spread |
| jsdom HTML element creation | 1002 | 974 | -3.1% | -3.3% | -2.3% | 1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vis-potential-custom-element-name/bench/results/node-isolated.json node packages/vis-potential-custom-element-name/bench/compare.cjs
OUTPUT=packages/vis-potential-custom-element-name/bench/results/bun-isolated.json bun packages/vis-potential-custom-element-name/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vis-potential-custom-element-name results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
