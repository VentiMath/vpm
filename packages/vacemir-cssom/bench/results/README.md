# vacemir-cssom measurements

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

Recorded 2026-12-23T08:47:10.804Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Insert and delete rule | 18150 | 3672 | -80.2% | -80.6% | -79% | 4.1% | lower time in every pair, beyond control spread |
| Theme variables | 80263 | 43113 | -46.9% | -46.8% | -47% | 2.4% | lower time in every pair, beyond control spread |
| Media and style text | 22998 | 4132 | -82.3% | -82.9% | -81.5% | 15.4% | lower time in every pair, beyond control spread |
| Animation rules | 17300 | 2058 | -88% | -88.4% | -87.1% | 4.6% | lower time in every pair, beyond control spread |
| Read rule list | 774 | 646 | -16.8% | -16.9% | 7.4% | 5.7% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-23T08:47:36.044Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Insert and delete rule | 13977 | 2705 | -81.3% | -83.2% | -80% | 6.2% | lower time in every pair, beyond control spread |
| Theme variables | 135279 | 37516 | -72.3% | -61.5% | -72.3% | 2% | lower time in every pair, beyond control spread |
| Media and style text | 20437 | 3147 | -85.5% | -85.5% | -85.4% | 16.1% | lower time in every pair, beyond control spread |
| Animation rules | 8623 | 1531 | -81.6% | -82.7% | -81.5% | 17.4% | lower time in every pair, beyond control spread |
| Read rule list | 173 | 357 | 105.8% | 108.8% | 103.5% | 17.2% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vacemir-cssom/bench/results/node-isolated.json node packages/vacemir-cssom/bench/compare.cjs
OUTPUT=packages/vacemir-cssom/bench/results/bun-isolated.json bun packages/vacemir-cssom/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vacemir-cssom results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
