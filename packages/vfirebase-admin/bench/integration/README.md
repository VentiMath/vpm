# vfirebase-admin measurements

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

Recorded 2027-01-02T01:01:47.686Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Auth / construct application service | 6386 | 2463 | -61.2% | -61.3% | -60.9% | 3.6% | lower time in every pair, beyond control spread |
| Auth / validate update disabled | 45 | 33 | -24.6% | -24.6% | -25.1% | 2.6% | lower time in every pair, beyond control spread |
| Auth / validate profile and linked provider | 562 | 850 | 49.7% | 49.7% | 50% | 4.1% | higher time in every pair, beyond control spread |
| App Check / construct verifier service | 756 | 1702 | 123.4% | 129.1% | 115.7% | 9.6% | higher time in every pair, beyond control spread |
| App Check / verify real signature with cached key | 48842 | 30246 | -37.9% | -38.7% | -37.5% | 1.1% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T01:02:08.911Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Auth / construct application service | 3389 | 1684 | -49.9% | -49.9% | -50.2% | 3.5% | lower time in every pair, beyond control spread |
| Auth / validate update disabled | 44 | 12 | -74% | -74.6% | -73.2% | 3.2% | lower time in every pair, beyond control spread |
| Auth / validate profile and linked provider | 409 | 460 | 14.8% | 21.7% | 13.4% | 2.7% | higher time in every pair, beyond control spread |
| App Check / construct verifier service | 472 | 1090 | 137.3% | 141% | 133.5% | 1.1% | higher time in every pair, beyond control spread |
| App Check / verify real signature with cached key | 23095 | 18230 | -20.7% | -21.5% | -19.7% | 6.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/completion.cjs:

```sh
OUTPUT=packages/vfirebase-admin/bench/integration/node-isolated.json node packages/vfirebase-admin/bench/completion.cjs
OUTPUT=packages/vfirebase-admin/bench/integration/bun-isolated.json bun packages/vfirebase-admin/bench/completion.cjs
node scripts/render-bench-report.cjs packages/vfirebase-admin integration completion.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
