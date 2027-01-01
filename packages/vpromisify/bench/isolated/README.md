# vpromisify measurements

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

Recorded 2027-01-01T11:16:25.799Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Metadata and response | 143 | 116 | -19.3% | -22.6% | -15.6% | 1.6% | lower time in every pair, beyond control spread |
| List files by prefix | 157 | 125 | -19.7% | -23.1% | -19.1% | 1.8% | lower time in every pair, beyond control spread |
| Read URL tuple | 148 | 120 | -19.2% | -17.7% | -19.2% | 2.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T11:16:37.289Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Metadata and response | 106 | 95 | -9.3% | -5.8% | -10.8% | 0.4% | lower time in every pair, beyond control spread |
| List files by prefix | 114 | 105 | -8.4% | -8.4% | -15.3% | 20.2% | unestablished at this precision |
| Read URL tuple | 109 | 98 | -9.7% | -11.2% | -9.5% | 1.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vpromisify/bench/isolated/node-isolated.json node packages/vpromisify/bench/isolated.cjs
OUTPUT=packages/vpromisify/bench/isolated/bun-isolated.json bun packages/vpromisify/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vpromisify isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
