# vmdn-data measurements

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

Recorded 2026-12-23T03:06:23.148Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode three JSON tables | 1026210 | 166490 | -83.3% | -82.1% | -84.6% | 3.8% | lower time in every pair, beyond control spread |
| Fork and match an inline color | 1394996 | 724203 | -44.8% | -19% | -44.8% | 12.2% | unestablished at this precision |
| Calendar tracks | 4907 | 4471 | -8.8% | -31.2% | 7.9% | 0.7% | unestablished at this precision |
| Background gradient | 5256 | 4640 | -7.5% | -0.5% | -7.5% | 5.2% | unestablished at this precision |
| Panel positioning | 1429 | 1553 | 4.5% | -0.5% | 4.5% | 17.1% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-23T03:06:49.205Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode three JSON tables | 618297 | 69339 | -89.4% | -89.4% | -90.1% | 138.4% | unestablished at this precision |
| Fork and match an inline color | 589072 | 400729 | -39.3% | -21.6% | -41.9% | 11.2% | unestablished at this precision |
| Calendar tracks | 3364 | 3874 | 15.7% | 16% | 15.7% | 175.3% | unestablished at this precision |
| Background gradient | 3863 | 3832 | 1.2% | -8.8% | 62.3% | 99.2% | unestablished at this precision |
| Panel positioning | 1340 | 1387 | -1.2% | -1.5% | 9.8% | 12.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vmdn-data/bench/results/node-isolated.json node packages/vmdn-data/bench/compare.cjs
OUTPUT=packages/vmdn-data/bench/results/bun-isolated.json bun packages/vmdn-data/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vmdn-data results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
