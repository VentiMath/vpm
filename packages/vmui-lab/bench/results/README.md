# vmui-lab measurements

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

Recorded 2026-12-21T01:44:11.366Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Notes grid, 12 cards SSR | 136259 | 130883 | -4.1% | -2.5% | -5.3% | 1% | unestablished at this precision |
| Notification grid, 48 cards SSR | 147047 | 139271 | -4.7% | -4.7% | -7.5% | 2% | lower time in every pair, beyond control spread |
| Activity timeline, 12 entries SSR | 406543 | 413504 | 2% | 2.4% | 2% | 3.4% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-21T01:44:24.241Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Notes grid, 12 cards SSR | 82476 | 77160 | -5.8% | -5% | -5.8% | 1.7% | lower time in every pair, beyond control spread |
| Notification grid, 48 cards SSR | 98475 | 95081 | -3.3% | -2.8% | -6% | 2.6% | unestablished at this precision |
| Activity timeline, 12 entries SSR | 315527 | 275897 | -11.6% | -10.2% | -11.6% | 1.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmui-lab/bench/results/node-isolated.json node packages/vmui-lab/bench/compare.cjs
OUTPUT=packages/vmui-lab/bench/results/bun-isolated.json bun packages/vmui-lab/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmui-lab results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
