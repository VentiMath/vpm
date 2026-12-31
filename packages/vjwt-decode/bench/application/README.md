# vjwt-decode measurements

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

Recorded 2026-12-31T22:11:03.555Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Mock refresh by UUID | 12607 | 566 | -95.5% | -95.5% | -95.5% | 1.7% | lower time in every pair, beyond control spread |
| Mock refresh by Unicode ID | 11060 | 1145 | -89.8% | -90.1% | -89% | 0.9% | lower time in every pair, beyond control spread |
| Removed mock user | 8866 | 519 | -94.1% | -94.1% | -94.3% | 0.2% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T22:11:42.129Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Mock refresh by UUID | 11099 | 305 | -97.2% | -97.2% | -97.2% | 2% | lower time in every pair, beyond control spread |
| Mock refresh by Unicode ID | 10125 | 554 | -94.5% | -94.7% | -94.4% | 1.6% | lower time in every pair, beyond control spread |
| Removed mock user | 8161 | 265 | -96.7% | -96.9% | -96.7% | 2.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/application.cjs:

```sh
OUTPUT=packages/vjwt-decode/bench/application/node-isolated.json node packages/vjwt-decode/bench/application.cjs
OUTPUT=packages/vjwt-decode/bench/application/bun-isolated.json bun packages/vjwt-decode/bench/application.cjs
node scripts/render-bench-report.cjs packages/vjwt-decode application application.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
