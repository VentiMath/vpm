# vgtoken measurements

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

Recorded 2027-01-01T11:13:03.842Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Reuse cached token | 823 | 142 | -82.6% | -82.5% | -82.7% | 5.6% | lower time in every pair, beyond control spread |
| Refresh service access | 864754 | 577011 | -33.4% | -33.4% | -33.7% | 4.9% | lower time in every pair, beyond control spread |
| Sign audience-specific ID request | 854760 | 576218 | -33.5% | -33.9% | -32.2% | 3.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T11:13:18.426Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Reuse cached token | 619 | 84 | -86.4% | -85.9% | -86.7% | 1.1% | lower time in every pair, beyond control spread |
| Refresh service access | 599750 | 504447 | -15.8% | -15.9% | -15.3% | 1.5% | lower time in every pair, beyond control spread |
| Sign audience-specific ID request | 597981 | 508103 | -14.9% | -15.5% | -14.2% | 1.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vgtoken/bench/isolated/node-isolated.json node packages/vgtoken/bench/isolated.cjs
OUTPUT=packages/vgtoken/bench/isolated/bun-isolated.json bun packages/vgtoken/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vgtoken isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
