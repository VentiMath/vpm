# vpend measurements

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

Recorded 2026-12-27T17:31:41.234Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 16 sequential reads | 271 | 205 | -24.4% | 2.8% | -51.6% | 1.3% | unestablished at this precision |
| 32 outstanding reads | 1405 | 960 | -31.8% | -31.5% | -32.1% | 2.4% | lower time in every pair, beyond control spread |
| 256 cancelled reads | 16772 | 4998 | -70.4% | -70.4% | -68.7% | 2.5% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T17:31:53.914Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 16 sequential reads | 430 | 259 | -44.6% | -52.4% | -39.4% | 3.6% | lower time in every pair, beyond control spread |
| 32 outstanding reads | 965 | 761 | -17.8% | -17.8% | -20.8% | 2.2% | lower time in every pair, beyond control spread |
| 256 cancelled reads | 14201 | 5092 | -64.1% | -64.1% | -63.4% | 7.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vpend/bench/results/node-isolated.json node packages/vpend/bench/compare.cjs
OUTPUT=packages/vpend/bench/results/bun-isolated.json bun packages/vpend/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vpend results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
