# vtailwindcss-typography measurements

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

Recorded 2027-01-01T07:34:10.190Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Help Center prose build | 11859531 | 9462068 | -20.2% | -20.2% | -20.2% | 8.3% | lower time in every pair, beyond control spread |
| All site prose classes | 11630943 | 9321375 | -20.8% | -17.2% | -25.6% | 1.9% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T07:34:32.631Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Help Center prose build | 9214651 | 6734963 | -26.6% | -26.6% | -26.6% | 4.3% | lower time in every pair, beyond control spread |
| All site prose classes | 8943052 | 6771542 | -23.9% | -2.6% | -25.7% | 5.7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtailwindcss-typography/bench/release/node-isolated.json node packages/vtailwindcss-typography/bench/compare.cjs
OUTPUT=packages/vtailwindcss-typography/bench/release/bun-isolated.json bun packages/vtailwindcss-typography/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtailwindcss-typography release compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
