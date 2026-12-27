# vxmldom measurements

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

Recorded 2026-12-27T09:25:25.055Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Bundle metadata | 10041 | 14657 | 50.2% | 132.3% | 46% | 12.2% | higher time in every pair, beyond control spread |
| Application Info.plist shape | 43515 | 70901 | 57.7% | 43.5% | 77.3% | 24.8% | higher time in every pair, beyond control spread |
| Nested settings array | 233341 | 404441 | 67.6% | 57.2% | 173.5% | 17.2% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T09:25:42.138Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Bundle metadata | 7912 | 12473 | 34% | 60.8% | 22.8% | 4.7% | unestablished at this precision |
| Application Info.plist shape | 52461 | 55224 | 6.2% | -7.3% | 10.8% | 2.1% | unestablished at this precision |
| Nested settings array | 270878 | 367733 | 57.5% | 37.3% | 57.5% | 3.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vxmldom/bench/results/node-isolated.json node packages/vxmldom/bench/compare.cjs
OUTPUT=packages/vxmldom/bench/results/bun-isolated.json bun packages/vxmldom/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vxmldom results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
