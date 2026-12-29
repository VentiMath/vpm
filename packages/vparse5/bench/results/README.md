# vparse5 measurements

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

Recorded 2026-12-29T13:38:52.497Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Empty document | 1322 | 896 | -30.8% | -29.5% | -32.1% | 2.2% | lower time in every pair, beyond control spread |
| Question fragment | 4208 | 3844 | -8.2% | -7.6% | -8.2% | 3% | lower time in every pair, beyond control spread |
| Serialize 12 questions | 10607 | 11242 | 6.1% | 4.1% | 7.8% | 0.7% | higher time in every pair, beyond control spread |
| jsdom innerHTML round trip | 76010 | 58306 | -23.2% | -21.2% | -23.2% | 4.6% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T13:39:10.631Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Empty document | 1156 | 939 | -18.8% | -18.5% | -18.8% | 5.5% | lower time in every pair, beyond control spread |
| Question fragment | 4369 | 3374 | -22.8% | -24.9% | -22.8% | 4.1% | lower time in every pair, beyond control spread |
| Serialize 12 questions | 8816 | 9309 | 4.8% | 4% | 6.3% | 2.2% | higher time in every pair, beyond control spread |
| jsdom innerHTML round trip | 46028 | 35282 | -22.7% | -22.7% | -23.6% | 4.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vparse5/bench/results/node-isolated.json node packages/vparse5/bench/compare.cjs
OUTPUT=packages/vparse5/bench/results/bun-isolated.json bun packages/vparse5/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vparse5 results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
