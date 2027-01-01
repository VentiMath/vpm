# vgoogle-logging-utils measurements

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

Recorded 2027-01-01T11:19:59.848Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Disabled metadata logger lookup | 255 | 239 | -4.4% | -3.8% | -4.9% | 1% | unestablished at this precision |
| Disabled request debug | 22 | 5 | -79.4% | -77.3% | -79.6% | 3.2% | lower time in every pair, beyond control spread |
| Structured metadata record | 284 | 228 | -20.1% | -20.1% | -24.1% | 4.2% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T11:20:14.393Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Disabled metadata logger lookup | 1 | 1 | 26.3% | 50.8% | 26.3% | 63% | unestablished at this precision |
| Disabled request debug | 33 | 0 | -99% | -99% | -99.2% | 32.8% | lower time in every pair, beyond control spread |
| Structured metadata record | 199 | 196 | -0.4% | -0.4% | 3.1% | 20.7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vgoogle-logging-utils/bench/isolated/node-isolated.json node packages/vgoogle-logging-utils/bench/isolated.cjs
OUTPUT=packages/vgoogle-logging-utils/bench/isolated/bun-isolated.json bun packages/vgoogle-logging-utils/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vgoogle-logging-utils isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
