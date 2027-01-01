# vjson-bigint measurements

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

Recorded 2027-01-01T11:20:58.791Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Project metadata with 64-bit identifier | 1007 | 659 | -34.6% | -46% | -31.6% | 0.2% | lower time in every pair, beyond control spread |
| Native bigint event | 934 | 462 | -50% | -50.3% | -49.1% | 4.4% | lower time in every pair, beyond control spread |
| Ordinary metadata record | 799 | 519 | -34.4% | -34.4% | -32.9% | 1.2% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T11:21:10.981Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Project metadata with 64-bit identifier | 707 | 418 | -40.8% | -42.1% | -38.4% | 8% | lower time in every pair, beyond control spread |
| Native bigint event | 659 | 400 | -38% | -38% | -40.4% | 9.6% | lower time in every pair, beyond control spread |
| Ordinary metadata record | 433 | 433 | -2.1% | 0.4% | -3.2% | 6.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vjson-bigint/bench/isolated/node-isolated.json node packages/vjson-bigint/bench/isolated.cjs
OUTPUT=packages/vjson-bigint/bench/isolated/bun-isolated.json bun packages/vjson-bigint/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vjson-bigint isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
