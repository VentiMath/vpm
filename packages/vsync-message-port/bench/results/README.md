# vsync-message-port measurements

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

Recorded 2026-12-24T08:50:12.437Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Empty nonblocking poll | 37 | 38 | 2.7% | 12.4% | -8.4% | 13.4% | unestablished at this precision |
| Queued exit notice | 888 | 846 | -5.8% | -9% | -5.8% | 16.6% | unestablished at this precision |
| Worker round trip, 4 KiB transferred | 19816 | 16580 | -6.6% | -35.7% | 11.1% | 2.8% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-24T08:50:25.387Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Empty nonblocking poll | 9 | 9 | 3.9% | 3.9% | 3.4% | 5% | unestablished at this precision |
| Queued exit notice | 274 | 229 | -16.2% | -15.7% | -16.5% | 7.3% | lower time in every pair, beyond control spread |
| Worker round trip, 4 KiB transferred | 16257 | 16652 | 10% | 10% | 18.9% | 79.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vsync-message-port/bench/results/node-isolated.json node packages/vsync-message-port/bench/compare.cjs
OUTPUT=packages/vsync-message-port/bench/results/bun-isolated.json bun packages/vsync-message-port/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vsync-message-port results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
