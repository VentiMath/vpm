# vgaxios measurements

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

Recorded 2027-01-01T11:51:19.107Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Authenticated JSON | 8836 | 9120 | 4% | 4.8% | 4% | 6.5% | unestablished at this precision |
| OAuth refresh | 7524 | 6790 | -9% | -10% | -7.8% | 2% | lower time in every pair, beyond control spread |
| Binary download | 9299 | 8628 | -6.3% | -8.3% | -3.8% | 7.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T11:51:30.645Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Authenticated JSON | 2789 | 3135 | 12.6% | 12.6% | 10.4% | 7% | unestablished at this precision |
| OAuth refresh | 2120 | 2163 | 1.3% | -2% | 2.7% | 5% | unestablished at this precision |
| Binary download | 3351 | 3295 | 0.1% | -6.8% | 9.7% | 4.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vgaxios/bench/isolated/node-isolated.json node packages/vgaxios/bench/isolated.cjs
OUTPUT=packages/vgaxios/bench/isolated/bun-isolated.json bun packages/vgaxios/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vgaxios isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
