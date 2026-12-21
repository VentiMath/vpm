# vstylex measurements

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

Recorded 2026-12-21T00:30:16.275Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Astryx Stack classes | 297 | 388 | 30.8% | 27.1% | 46.2% | 9.5% | higher time in every pair, beyond control spread |
| Astryx Stack with dynamic color | 405 | 456 | 12.2% | 11.6% | 13.8% | 1% | higher time in every pair, beyond control spread |
| Astryx Stack, Text and Button static HTML | 10102 | 11102 | 10.5% | 8.7% | 16.4% | 12.1% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-21T00:30:29.266Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Astryx Stack classes | 291 | 191 | -35.4% | -36.7% | -35.4% | 3.6% | lower time in every pair, beyond control spread |
| Astryx Stack with dynamic color | 398 | 236 | -41% | -40.1% | -41% | 4% | lower time in every pair, beyond control spread |
| Astryx Stack, Text and Button static HTML | 9677 | 9840 | 3.3% | 3.3% | 1% | 2.9% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vstylex/bench/results/node-isolated.json node packages/vstylex/bench/compare.cjs
OUTPUT=packages/vstylex/bench/results/bun-isolated.json bun packages/vstylex/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vstylex results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
