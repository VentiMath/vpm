# vplist measurements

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

Recorded 2026-12-27T09:41:58.693Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Read application Info.plist | 43769 | 68589 | 52.9% | 39.3% | 69.2% | 16.1% | higher time in every pair, beyond control spread |
| Write application Info.plist | 34786 | 16222 | -53.3% | -53.3% | -53.3% | 6.3% | lower time in every pair, beyond control spread |
| Add debug key and serialize | 79011 | 91287 | 15.8% | -0.1% | 28.2% | 3.1% | unestablished at this precision |
| Read XML device payload | 15354 | 24216 | 57.8% | 47.7% | 71.3% | 9.2% | higher time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-27T09:42:15.640Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Read application Info.plist | 37079 | 46493 | 27.8% | 27.8% | 75.2% | 10.8% | higher time in every pair, beyond control spread |
| Write application Info.plist | 28085 | 10817 | -61% | -62.8% | -60.4% | 6.6% | lower time in every pair, beyond control spread |
| Add debug key and serialize | 65208 | 55194 | -15.1% | -19.5% | -7.6% | 6.1% | unestablished at this precision |
| Read XML device payload | 12443 | 17221 | 39.4% | 33.1% | 45.3% | 8.4% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vplist/bench/results/node-isolated.json node packages/vplist/bench/compare.cjs
OUTPUT=packages/vplist/bench/results/bun-isolated.json bun packages/vplist/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vplist results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
