# vvitejs-plugin-react measurements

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

Recorded 2026-12-29T08:45:40.228Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create plugin set | 1960 | 31 | -98.4% | -98.4% | -98.5% | 16.1% | lower time in every pair, beyond control spread |
| Resolve development config | 1080167 | 927457 | -18.4% | -18.4% | -21.4% | 24.8% | unestablished at this precision |
| Resolve build config | 729777 | 817195 | 15.4% | 44.8% | 0.6% | 12% | unestablished at this precision |
| Configured Oxc TSX transform | 16021 | 16329 | 1.9% | 0.2% | 2% | 10.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T08:46:07.806Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Create plugin set | 623 | 38 | -93.7% | -93.9% | -93.7% | 8.8% | lower time in every pair, beyond control spread |
| Resolve development config | 631126 | 477260 | -29.2% | -17.9% | -30.8% | 21.3% | unestablished at this precision |
| Resolve build config | 398917 | 462640 | 13.7% | 13.7% | 16.4% | 33.7% | unestablished at this precision |
| Configured Oxc TSX transform | 14768 | 14450 | -0.6% | -0.6% | -2.1% | 21.7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vvitejs-plugin-react/bench/results/node-isolated.json node packages/vvitejs-plugin-react/bench/compare.cjs
OUTPUT=packages/vvitejs-plugin-react/bench/results/bun-isolated.json bun packages/vvitejs-plugin-react/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vvitejs-plugin-react results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
