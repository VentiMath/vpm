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

Recorded 2026-12-29T06:30:04.965Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Resolve the production browser query | 125744 | 128583 | 2.6% | 2.6% | 2.3% | 2.2% | unestablished at this precision |
| Resolve the development browser query | 33811 | 34718 | 2.9% | 3.2% | 2.7% | 5.4% | unestablished at this precision |
| Select an Electron patch release | 27594 | 27484 | -0.4% | -1% | -0.4% | 3.8% | unestablished at this precision |
| Map the last three Electron major lines | 62139 | 63486 | 0.6% | 2.2% | -0.7% | 5.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T06:30:21.341Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Resolve the production browser query | 79097 | 77841 | 0% | 0.2% | -0.4% | 8.5% | unestablished at this precision |
| Resolve the development browser query | 26622 | 26149 | -0.4% | -0.3% | -3.3% | 0.9% | unestablished at this precision |
| Select an Electron patch release | 19678 | 20091 | 2.4% | 3.4% | 0% | 6.9% | unestablished at this precision |
| Map the last three Electron major lines | 43195 | 43585 | 1.3% | -1.4% | 3.9% | 1% | unestablished at this precision |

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
