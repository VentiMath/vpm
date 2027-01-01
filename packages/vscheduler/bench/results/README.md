# vscheduler measurements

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

Recorded 2027-01-01T05:59:59.819Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| schedule and drain 32 mixed-priority callbacks | 1903 | 1495 | -28.7% | -19.5% | -37.8% | 0.4% | lower time in every pair, beyond control spread |
| schedule and cancel 32 delayed callbacks | 1792 | 1025 | -39.9% | -42.1% | -36.8% | 27% | lower time in every pair, beyond control spread |
| drain 16 two-stage continuations | 2340 | 1967 | -14.6% | -10.4% | -20.2% | 22.1% | unestablished at this precision |
| real host batch of 32 callbacks | 19598 | 16597 | -11.9% | 49.7% | -19.6% | 83.9% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T05:59:41.850Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| schedule and drain 32 mixed-priority callbacks | 1116 | 1354 | 21.3% | 22.6% | 21.3% | 5.2% | higher time in every pair, beyond control spread |
| schedule and cancel 32 delayed callbacks | 1388 | 1487 | 7.2% | 10% | 7.2% | 15.3% | unestablished at this precision |
| drain 16 two-stage continuations | 1053 | 1450 | 37.3% | 37.3% | 41.5% | 55% | unestablished at this precision |
| real host batch of 32 callbacks | 5084 | 3524 | -31.5% | -31.5% | -31.7% | 23.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/run.cjs:

```sh
OUTPUT=packages/vscheduler/bench/results/node-isolated.json node packages/vscheduler/bench/run.cjs
OUTPUT=packages/vscheduler/bench/results/bun-isolated.json bun packages/vscheduler/bench/run.cjs
node scripts/render-bench-report.cjs packages/vscheduler results run.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
