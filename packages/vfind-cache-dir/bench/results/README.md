# vfind-cache-dir measurements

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

Recorded 2026-12-29T01:08:07.072Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Babel cache at package root | 4571 | 4712 | 2.5% | -2.1% | 6.8% | 4.4% | unestablished at this precision |
| Babel cache four levels below | 43827 | 13422 | -69% | -69.7% | -68.5% | 32.7% | lower time in every pair, beyond control spread |
| Three source files | 30079 | 18468 | -37.5% | -37.8% | -37.5% | 12.1% | lower time in every pair, beyond control spread |
| Ensure existing directory | 11996 | 10576 | -9.5% | -11.3% | -9.1% | 9.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-29T01:08:23.422Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Babel cache at package root | 3292 | 4135 | 25.8% | 25.8% | 17.8% | 22.1% | unestablished at this precision |
| Babel cache four levels below | 18571 | 13441 | -25.6% | -23.1% | -29.8% | 18.6% | lower time in every pair, beyond control spread |
| Three source files | 14038 | 11775 | -15% | -13.5% | -15.1% | 35.7% | unestablished at this precision |
| Ensure existing directory | 10502 | 10720 | 2% | 2.7% | 2% | 33.7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfind-cache-dir/bench/results/node-isolated.json node packages/vfind-cache-dir/bench/compare.cjs
OUTPUT=packages/vfind-cache-dir/bench/results/bun-isolated.json bun packages/vfind-cache-dir/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfind-cache-dir results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
