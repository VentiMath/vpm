# vxmlbuilder measurements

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

Recorded 2026-12-27T09:30:30.291Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Bundle metadata | 6995 | 2246 | -68.2% | -63.9% | -76.8% | 145.7% | unestablished at this precision |
| Application Info.plist with debug key | 36110 | 19085 | -48.5% | -33.5% | -48.5% | 40.6% | unestablished at this precision |
| Nested settings array | 175358 | 83062 | -52.2% | -60.6% | -44.5% | 91.3% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-27T09:30:45.057Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Bundle metadata | 6018 | 2431 | -60.2% | -60.2% | -31.8% | 26.8% | unestablished at this precision |
| Application Info.plist with debug key | 34875 | 15801 | -55.7% | -57.5% | -53.9% | 21.2% | lower time in every pair, beyond control spread |
| Nested settings array | 183072 | 64805 | -64.5% | -62.9% | -65.5% | 17.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vxmlbuilder/bench/results/node-isolated.json node packages/vxmlbuilder/bench/compare.cjs
OUTPUT=packages/vxmlbuilder/bench/results/bun-isolated.json bun packages/vxmlbuilder/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vxmlbuilder results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
