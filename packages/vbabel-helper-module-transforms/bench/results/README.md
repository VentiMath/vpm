# vbabel-helper-module-transforms measurements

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

Recorded 2026-12-28T10:13:10.613Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Default and named imports | 676082 | 574183 | -15.3% | -15.1% | -15.5% | 6.9% | lower time in every pair, beyond control spread |
| Live counter | 198394 | 139055 | -28.6% | -29.7% | -27% | 8.5% | lower time in every pair, beyond control spread |
| Re-export and namespace | 581960 | 469897 | -17.1% | -19% | -17.1% | 2.2% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-28T10:13:24.742Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Default and named imports | 515509 | 445521 | -18.7% | -8.4% | -22.5% | 5.4% | unestablished at this precision |
| Live counter | 160425 | 112524 | -29% | -32.3% | -29% | 9.4% | lower time in every pair, beyond control spread |
| Re-export and namespace | 515496 | 424811 | -21.6% | -17.3% | -21.6% | 6.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helper-module-transforms/bench/results/node-isolated.json node packages/vbabel-helper-module-transforms/bench/compare.cjs
OUTPUT=packages/vbabel-helper-module-transforms/bench/results/bun-isolated.json bun packages/vbabel-helper-module-transforms/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helper-module-transforms results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
