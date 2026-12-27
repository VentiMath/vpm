# vionic-utils-fs measurements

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

Recorded 2026-12-27T17:58:22.213Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| SDK discovery, 12 platforms | 1195492 | 680472 | -41.5% | -55.7% | -40.3% | 15.4% | lower time in every pair, beyond control spread |
| PATH, one hit and three misses | 59934 | 67889 | 18.3% | 9.6% | 20.7% | 27.4% | unestablished at this precision |
| Read AVD settings | 63745 | 56914 | -6.3% | -14.7% | 4.2% | 9.8% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-27T17:58:35.416Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| SDK discovery, 12 platforms | 1275839 | 539005 | -56.7% | -56.6% | -58.7% | 10.9% | lower time in every pair, beyond control spread |
| PATH, one hit and three misses | 46344 | 48358 | 2.5% | 8.5% | 2.5% | 1.2% | unestablished at this precision |
| Read AVD settings | 29665 | 29079 | -1.8% | -3.3% | 1.2% | 24% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vionic-utils-fs/bench/results/node-isolated.json node packages/vionic-utils-fs/bench/compare.cjs
OUTPUT=packages/vionic-utils-fs/bench/results/bun-isolated.json bun packages/vionic-utils-fs/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vionic-utils-fs results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
