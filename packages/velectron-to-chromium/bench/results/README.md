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

Recorded 2026-12-29T06:37:33.857Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Resolve the production browser query | 93317 | 96971 | 4% | 2.9% | 4% | 4.6% | unestablished at this precision |
| Resolve the development browser query | 33216 | 33532 | 0.9% | 2.7% | 0.9% | 3.8% | unestablished at this precision |
| Select an Electron patch release | 80167 | 77553 | -1.8% | -3.5% | -0.6% | 4.5% | unestablished at this precision |
| Map the last three Electron major lines | 69193 | 68118 | -1% | -1.1% | -0.6% | 3.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T06:37:50.019Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Resolve the production browser query | 65428 | 66326 | -0.1% | -3% | 0.9% | 2.3% | unestablished at this precision |
| Resolve the development browser query | 25810 | 23616 | -8% | -7.6% | -8.8% | 2% | lower time in every pair, beyond control spread |
| Select an Electron patch release | 53442 | 52693 | -2.4% | -2.4% | -1.5% | 2.3% | unestablished at this precision |
| Map the last three Electron major lines | 45505 | 45176 | -1.6% | 0.2% | -2.3% | 5.8% | unestablished at this precision |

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
