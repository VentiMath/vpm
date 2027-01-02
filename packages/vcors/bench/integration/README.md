# vcors measurements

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

Recorded 2027-01-02T01:07:05.804Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| onRequest GET | 381 | 337 | -13.1% | -13.1% | -12.2% | 1.9% | lower time in every pair, beyond control spread |
| onRequest preflight | 901 | 764 | -14.8% | -12.5% | -17% | 1.5% | lower time in every pair, beyond control spread |
| onCall preflight | 919 | 795 | -13.3% | -11% | -14.3% | 4% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T01:07:18.864Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| onRequest GET | 399 | 250 | -35.2% | -22.3% | -35.2% | 13.6% | unestablished at this precision |
| onRequest preflight | 815 | 636 | -20.9% | -21.9% | -9% | 4.9% | unestablished at this precision |
| onCall preflight | 894 | 654 | -22.3% | -26.7% | -1.8% | 6.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/functions.cjs:

```sh
OUTPUT=packages/vcors/bench/integration/node-isolated.json node packages/vcors/bench/functions.cjs
OUTPUT=packages/vcors/bench/integration/bun-isolated.json bun packages/vcors/bench/functions.cjs
node scripts/render-bench-report.cjs packages/vcors integration functions.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
