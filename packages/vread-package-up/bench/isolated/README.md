# vread-package-up measurements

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

Recorded 2027-01-01T12:53:47.950Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Functions loader in lib | 90115 | 81358 | -13.5% | -13.5% | -13.4% | 11.3% | unestablished at this precision |
| Nested handler | 124392 | 94065 | -26.3% | -25.7% | -26.3% | 9.3% | lower time in every pair, beyond control spread |
| Local manifest | 72762 | 58321 | -22.7% | -15.6% | -25.2% | 17.3% | unestablished at this precision |
| Synchronous nested lookup | 28524 | 30759 | 6.7% | 5.3% | 8.7% | 7% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T12:54:04.055Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Functions loader in lib | 52518 | 66409 | 26.5% | 26.5% | 27.5% | 16.1% | higher time in every pair, beyond control spread |
| Nested handler | 79510 | 92392 | 19.9% | 35.8% | -1.4% | 9.4% | unestablished at this precision |
| Local manifest | 41316 | 49946 | 30% | 19.7% | 47.6% | 7.3% | higher time in every pair, beyond control spread |
| Synchronous nested lookup | 26060 | 25557 | -0.9% | -0.9% | 1.2% | 0.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vread-package-up/bench/isolated/node-isolated.json node packages/vread-package-up/bench/isolated.cjs
OUTPUT=packages/vread-package-up/bench/isolated/bun-isolated.json bun packages/vread-package-up/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vread-package-up isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
