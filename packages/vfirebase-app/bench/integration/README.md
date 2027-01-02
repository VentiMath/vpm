# vfirebase-app measurements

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

Recorded 2027-01-02T02:48:37.519Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| look up the default app | 6 | 6 | -0.1% | 2.4% | -4.2% | 1.1% | unestablished at this precision |
| repeat initialization | 219 | 159 | -27.7% | -27.8% | -27.7% | 2.6% | lower time in every pair, beyond control spread |
| create and delete a named app | 2061 | 2041 | -1% | -0.9% | -1% | 1.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-02T02:48:47.885Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| look up the default app | 1 | 1 | 2.4% | 2.9% | 2.3% | 2.6% | unestablished at this precision |
| repeat initialization | 120 | 36 | -70.1% | -69.8% | -70.1% | 13.2% | lower time in every pair, beyond control spread |
| create and delete a named app | 1748 | 1451 | -17.9% | -16.2% | -21.7% | 2.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/application.cjs:

```sh
OUTPUT=packages/vfirebase-app/bench/integration/node-isolated.json node packages/vfirebase-app/bench/application.cjs
OUTPUT=packages/vfirebase-app/bench/integration/bun-isolated.json bun packages/vfirebase-app/bench/application.cjs
node scripts/render-bench-report.cjs packages/vfirebase-app integration application.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
