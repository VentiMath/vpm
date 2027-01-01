# vcapacitor-app measurements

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

Recorded 2027-01-01T04:31:21.068Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| two foreground link events and cleanup | 435 | 316 | -27.1% | -27.1% | -26.8% | 1.1% | lower time in every pair, beyond control spread |
| read cold-start URL | 398 | 117 | -71.3% | -72.4% | -67.2% | 6% | lower time in every pair, beyond control spread |
| subscribe and remove link listener | 420 | 310 | -26.8% | -26.8% | -26.5% | 4.4% | lower time in every pair, beyond control spread |
| listen, receive link, read launch URL and remove | 792 | 380 | -51.8% | -50.6% | -52% | 4% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T04:31:37.715Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| two foreground link events and cleanup | 420 | 223 | -46.6% | -48.1% | -46.6% | 8.2% | lower time in every pair, beyond control spread |
| read cold-start URL | 237 | 60 | -74.8% | -75.7% | -74.3% | 2.7% | lower time in every pair, beyond control spread |
| subscribe and remove link listener | 405 | 209 | -48.5% | -48.5% | -48.4% | 4.3% | lower time in every pair, beyond control spread |
| listen, receive link, read launch URL and remove | 621 | 246 | -60.7% | -61.5% | -60% | 2.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vcapacitor-app/bench/results/node-isolated.json node packages/vcapacitor-app/bench/compare.cjs
OUTPUT=packages/vcapacitor-app/bench/results/bun-isolated.json bun packages/vcapacitor-app/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vcapacitor-app results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
