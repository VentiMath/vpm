# vfirebase-functions measurements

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

Recorded 2027-01-02T01:03:26.669Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| declaration / app task queue | 1094 | 1388 | 25.7% | 27% | 22.6% | 2.9% | higher time in every pair, beyond control spread |
| task / initialized emulator request | 1539 | 1948 | 27.7% | 29.5% | 27.7% | 5.8% | higher time in every pair, beyond control spread |
| parameter / validation specification | 63 | 96 | 52.7% | 55.2% | 49.9% | 1.7% | higher time in every pair, beyond control spread |
| logger / formatted status | 474 | 343 | -27.5% | -28.5% | -25% | 3.7% | lower time in every pair, beyond control spread |
| logger / structured request | 568 | 595 | 4.6% | 3% | 10.9% | 2.6% | unestablished at this precision |
| logger / nested data | 6331 | 4182 | -35% | -35.9% | -33.9% | 1.3% | lower time in every pair, beyond control spread |
| initializer / already initialized handler | 58 | 61 | 6.2% | 5.7% | 8.2% | 0.7% | higher time in every pair, beyond control spread |
| declaration / HTTP endpoint | 985 | 819 | -14.7% | -14.7% | 13.4% | 4.2% | unestablished at this precision |
| declaration / serialize 64 fresh endpoints | 47196 | 57888 | 23.1% | 12.5% | 75.3% | 0.4% | higher time in every pair, beyond control spread |
| request / initialized HTTP handler | 231 | 213 | -7.9% | -11.4% | -5.7% | 0.2% | lower time in every pair, beyond control spread |
| callable / encode structured payload | 852 | 1205 | 41.9% | 42.5% | 41% | 2% | higher time in every pair, beyond control spread |
| callable / decode structured payload | 1051 | 1222 | 16.6% | 16.7% | 16.1% | 21.8% | unestablished at this precision |
| request / callable without token headers | 2041 | 2359 | 15.6% | 9.7% | 16.3% | 5% | unestablished at this precision |
| trace / portable header extraction | 260 | 212 | -18.7% | -22.3% | -18.7% | 37.6% | unestablished at this precision |
| trace / legacy decimal span extraction | 245 | 227 | -7.4% | -15.3% | 7.4% | 3% | unestablished at this precision |
| discovery / 64 grouped endpoints | 11761 | 22563 | 92.6% | 92.6% | 93.3% | 2.4% | higher time in every pair, beyond control spread |
| secret / runtime string read | 507 | 508 | 0.7% | 0.7% | 1.2% | 2.5% | unestablished at this precision |
| declaration / Firestore written trigger | 855 | 936 | 9.3% | 9.6% | 9.3% | 1% | higher time in every pair, beyond control spread |
| event / materialize changed protobuf documents | 3195 | 1561 | -50.9% | -50.8% | -51% | 1.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T01:04:42.225Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| declaration / app task queue | 524 | 662 | 24.7% | 21.9% | 31.6% | 3.2% | higher time in every pair, beyond control spread |
| task / initialized emulator request | 995 | 1223 | 24.6% | -15.9% | 26.3% | 2.4% | unestablished at this precision |
| parameter / validation specification | 122 | 243 | 97.7% | 56.6% | 101.6% | 2.4% | higher time in every pair, beyond control spread |
| logger / formatted status | 242 | 207 | -16.5% | -14.6% | -16.5% | 2.8% | lower time in every pair, beyond control spread |
| logger / structured request | 254 | 257 | -0.1% | -1.7% | 0.5% | 4.5% | unestablished at this precision |
| logger / nested data | 7135 | 3659 | -48.7% | -47.4% | -48.8% | 5.2% | lower time in every pair, beyond control spread |
| initializer / already initialized handler | 53 | 58 | 9.3% | 4% | 13.1% | 2.4% | unestablished at this precision |
| declaration / HTTP endpoint | 366 | 484 | 33.3% | 29.5% | 33.5% | 5.6% | higher time in every pair, beyond control spread |
| declaration / serialize 64 fresh endpoints | 32994 | 36917 | 12.5% | 11% | 12.5% | 1.3% | higher time in every pair, beyond control spread |
| request / initialized HTTP handler | 213 | 203 | -4.8% | -4.4% | -4.8% | 4.3% | unestablished at this precision |
| callable / encode structured payload | 996 | 875 | -12.3% | -12.3% | -11% | 3.2% | lower time in every pair, beyond control spread |
| callable / decode structured payload | 1089 | 792 | -26.6% | -27% | -26.6% | 4.4% | lower time in every pair, beyond control spread |
| request / callable without token headers | 1327 | 1561 | 19.1% | 14.5% | 19.6% | 3.8% | higher time in every pair, beyond control spread |
| trace / portable header extraction | 192 | 142 | -25.3% | -28.1% | -25.3% | 0.8% | lower time in every pair, beyond control spread |
| trace / legacy decimal span extraction | 185 | 143 | -22.3% | -14.7% | -22.6% | 1.3% | lower time in every pair, beyond control spread |
| discovery / 64 grouped endpoints | 8935 | 10885 | 23.1% | 19.1% | 24.4% | 4.7% | higher time in every pair, beyond control spread |
| secret / runtime string read | 5 | 5 | 0.7% | 0.7% | 0.5% | 1.8% | unestablished at this precision |
| declaration / Firestore written trigger | 518 | 725 | 39.9% | 31.4% | 40.4% | 10.4% | higher time in every pair, beyond control spread |
| event / materialize changed protobuf documents | 2341 | 1129 | -51.3% | -57.7% | -49.9% | 19.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfirebase-functions/bench/integration/node-isolated.json node packages/vfirebase-functions/bench/compare.cjs
OUTPUT=packages/vfirebase-functions/bench/integration/bun-isolated.json bun packages/vfirebase-functions/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfirebase-functions integration compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
