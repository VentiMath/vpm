# vstripe measurements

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

Recorded 2027-01-02T02:40:28.109Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct scoped client | 45643 | 365 | -99.2% | -99.2% | -99.2% | 2.5% | lower time in every pair, beyond control spread |
| verify Checkout string event | 3622 | 3510 | -3.1% | -5.3% | -1.1% | 9.1% | unestablished at this precision |
| verify 32 KiB string event | 30964 | 30955 | 0% | 0% | -0.5% | 1.6% | unestablished at this precision |
| verify Checkout bytes event | 4036 | 3761 | -6.5% | -5.3% | -8% | 10.6% | unestablished at this precision |
| verify 32 KiB bytes event | 35159 | 31065 | -11.2% | -8.8% | -11.9% | 1.2% | lower time in every pair, beyond control spread |
| Checkout request pipeline / synthetic Fetch | 30760 | 10251 | -66.7% | -67.4% | -64.6% | 1.2% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T02:42:36.863Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| construct scoped client | 50468 | 157 | -99.7% | -99.7% | -99.7% | 3.9% | lower time in every pair, beyond control spread |
| verify Checkout string event | 1185 | 1069 | -9.9% | -7.1% | -13.5% | 3.1% | lower time in every pair, beyond control spread |
| verify 32 KiB string event | 22004 | 19361 | -12.6% | -9.7% | -13.2% | 1.6% | lower time in every pair, beyond control spread |
| verify Checkout bytes event | 1388 | 1272 | -6% | -5.4% | -9.5% | 1.9% | lower time in every pair, beyond control spread |
| verify 32 KiB bytes event | 27089 | 22498 | -16.4% | -16.7% | -16% | 1.7% | lower time in every pair, beyond control spread |
| Checkout request pipeline / synthetic Fetch | 20009 | 7310 | -62.8% | -64.3% | -62.3% | 2.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/application.cjs:

```sh
OUTPUT=packages/vstripe/bench/integration/node-isolated.json node packages/vstripe/bench/application.cjs
OUTPUT=packages/vstripe/bench/integration/bun-isolated.json bun packages/vstripe/bench/application.cjs
node scripts/render-bench-report.cjs packages/vstripe integration application.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
