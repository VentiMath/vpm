# velementtree measurements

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

Recorded 2026-12-27T09:57:24.929Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Platform XML and SDK fields | 20071 | 11710 | -40.9% | -41.5% | -40.9% | 3.1% | lower time in every pair, beyond control spread |
| Build tools without API level | 12906 | 6891 | -46.6% | -46.6% | -44.6% | 1.3% | lower time in every pair, beyond control spread |
| Repeat lookups on a parsed tree | 706 | 743 | 5.7% | 7.1% | 4.2% | 12.1% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-27T09:57:37.365Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Platform XML and SDK fields | 21131 | 8397 | -59.9% | -59.6% | -60.2% | 6.9% | lower time in every pair, beyond control spread |
| Build tools without API level | 14044 | 6404 | -56.3% | -57.4% | -52.7% | 4.1% | lower time in every pair, beyond control spread |
| Repeat lookups on a parsed tree | 742 | 596 | -18.5% | -16.2% | -19.8% | 3.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/velementtree/bench/results/node-isolated.json node packages/velementtree/bench/compare.cjs
OUTPUT=packages/velementtree/bench/results/bun-isolated.json bun packages/velementtree/bench/compare.cjs
node scripts/render-bench-report.cjs packages/velementtree results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
