# velectron-to-chromium measurements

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

Recorded 2026-12-29T06:52:34.338Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Resolve the production browser query | 82251 | 81319 | -1.8% | 0% | -3.8% | 3.5% | unestablished at this precision |
| Resolve the development browser query | 30202 | 30630 | 1.8% | 0.7% | 1.8% | 3.8% | unestablished at this precision |
| Select an Electron patch release | 72041 | 73164 | 1.1% | 3.6% | 0.3% | 2.7% | unestablished at this precision |
| Map the last three Electron major lines | 62216 | 63063 | 1.4% | 2.5% | -0.3% | 1.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T06:52:50.319Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Resolve the production browser query | 62962 | 62050 | -1.3% | -1.2% | -1.3% | 1.6% | unestablished at this precision |
| Resolve the development browser query | 22907 | 22655 | -1.1% | 0.6% | -2.5% | 2.2% | unestablished at this precision |
| Select an Electron patch release | 50048 | 49447 | -1.2% | -1.2% | 0% | 1.8% | unestablished at this precision |
| Map the last three Electron major lines | 42960 | 42582 | -0.9% | -0.7% | -1.3% | 2.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/velectron-to-chromium/bench/results/node-isolated.json node packages/velectron-to-chromium/bench/compare.cjs
OUTPUT=packages/velectron-to-chromium/bench/results/bun-isolated.json bun packages/velectron-to-chromium/bench/compare.cjs
node scripts/render-bench-report.cjs packages/velectron-to-chromium results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
