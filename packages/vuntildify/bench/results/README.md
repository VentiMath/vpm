# vuntildify measurements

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

Recorded 2026-12-22T21:04:02.901Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Ordinary project path | 30 | 2 | -93.8% | -93.6% | -94.1% | 16.8% | lower time in every pair, beyond control spread |
| Current home | 58 | 13 | -77.1% | -77.4% | -77.1% | 4.2% | lower time in every pair, beyond control spread |
| Named home | 79 | 40 | -49.2% | -48.6% | -49.7% | 5.3% | lower time in every pair, beyond control spread |
| Other account | 68 | 31 | -53.7% | -53.7% | -62.5% | 1.4% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-22T21:04:19.884Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Ordinary project path | 6 | 1 | -89% | -89% | -88.8% | 1.4% | lower time in every pair, beyond control spread |
| Current home | 57 | 12 | -79.3% | -76.2% | -79.8% | 20.5% | lower time in every pair, beyond control spread |
| Named home | 54 | 24 | -55.5% | -48.8% | -61.7% | 15.1% | lower time in every pair, beyond control spread |
| Other account | 50 | 20 | -61.1% | -53.6% | -67.7% | 46.9% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vuntildify/bench/results/node-isolated.json node packages/vuntildify/bench/compare.cjs
OUTPUT=packages/vuntildify/bench/results/bun-isolated.json bun packages/vuntildify/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vuntildify results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
