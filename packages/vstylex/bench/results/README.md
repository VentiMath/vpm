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

Recorded 2026-12-31T23:40:31.623Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Astryx Stack classes | 356 | 390 | 10.8% | 34.8% | -12.4% | 63.9% | unestablished at this precision |
| Astryx Stack with dynamic color | 445 | 481 | 6.7% | 21.6% | 6.4% | 21.7% | unestablished at this precision |
| Astryx Stack, Card, nested rows, Text and Button HTML | 30367 | 35699 | 21.5% | 21.5% | 26% | 44.2% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T23:40:46.319Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Astryx Stack classes | 372 | 201 | -46.3% | -46.3% | -43.7% | 32.4% | unestablished at this precision |
| Astryx Stack with dynamic color | 578 | 279 | -48.4% | -63.7% | -41.8% | 6.5% | lower time in every pair, beyond control spread |
| Astryx Stack, Card, nested rows, Text and Button HTML | 33580 | 40365 | 30.6% | -6.3% | 50.5% | 54.8% | unestablished at this precision |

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
