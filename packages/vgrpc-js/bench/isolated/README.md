# vgrpc-js measurements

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

Recorded 2027-01-01T22:12:30.914Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| decode / complete 128B | 314 | 93 | -70.3% | -70.7% | -70.3% | 0.5% | lower time in every pair, beyond control spread |
| decode / complete 16KiB | 1316 | 899 | -31.3% | -36.3% | -30.8% | 3.4% | lower time in every pair, beyond control spread |
| decode / coalesced 16 x 128B | 4899 | 1216 | -75.1% | -74.9% | -75.2% | 1.7% | lower time in every pair, beyond control spread |
| decode / fragmented 16KiB | 1777 | 2032 | 14% | 14% | 13.7% | 6.5% | higher time in every pair, beyond control spread |
| metadata / parse six headers | 797 | 1088 | 35.9% | 35.9% | 36% | 3.3% | higher time in every pair, beyond control spread |
| metadata / outgoing six headers | 209 | 886 | 323.1% | 323.1% | 314.1% | 2.3% | higher time in every pair, beyond control spread |
| metadata / clone six headers | 292 | 281 | -3.3% | -4.6% | -2.7% | 2.8% | unestablished at this precision |
| construct / service client class | 2602 | 2869 | 10.5% | 11% | 8.9% | 18.7% | unestablished at this precision |
| RPC / unary echo | 157432 | 149254 | -9.1% | 3.5% | -17.1% | 40.1% | unestablished at this precision |
| RPC / server stream of 16 | 246389 | 236410 | -3.6% | 0% | -14.5% | 48.9% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T22:13:14.245Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| decode / complete 128B | 279 | 64 | -77.1% | -68.1% | -78.5% | 6.7% | lower time in every pair, beyond control spread |
| decode / complete 16KiB | 1094 | 910 | -14.8% | -10.3% | -21.6% | 10.2% | unestablished at this precision |
| decode / coalesced 16 x 128B | 4256 | 972 | -77.6% | -69% | -77.9% | 10.8% | lower time in every pair, beyond control spread |
| decode / fragmented 16KiB | 2066 | 2240 | 3.7% | 2.4% | 14.6% | 13.1% | unestablished at this precision |
| metadata / parse six headers | 555 | 604 | 9% | 6.1% | 13% | 8.6% | unestablished at this precision |
| metadata / outgoing six headers | 87 | 212 | 142.5% | 138.5% | 149.6% | 2.2% | higher time in every pair, beyond control spread |
| metadata / clone six headers | 273 | 264 | -3.4% | -7.3% | 17.2% | 6.5% | unestablished at this precision |
| construct / service client class | 1275 | 1411 | 12.4% | 12.4% | 17% | 42.7% | unestablished at this precision |
| RPC / unary echo | 84257 | 78121 | -7.5% | -8.2% | 6.2% | 42.2% | unestablished at this precision |
| RPC / server stream of 16 | 116231 | 100723 | -9% | -14.2% | -9% | 26.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vgrpc-js/bench/isolated/node-isolated.json node packages/vgrpc-js/bench/compare.cjs
OUTPUT=packages/vgrpc-js/bench/isolated/bun-isolated.json bun packages/vgrpc-js/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vgrpc-js isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
