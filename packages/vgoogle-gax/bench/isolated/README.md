# vgoogle-gax measurements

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

Recorded 2027-01-02T00:25:11.339Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| settings merge / retry and headers | 32 | 94 | 191.1% | 194% | 188% | 3% | higher time in every pair, beyond control spread |
| resource path / repeated render | 494 | 157 | -68.1% | -68.2% | -67.9% | 2.7% | lower time in every pair, beyond control spread |
| Firestore schema / cached gRPC descriptors | 128036 | 122234 | -2.5% | -4.9% | -1.9% | 3.1% | unestablished at this precision |
| Firestore SDK / unary document | 171926 | 169212 | -1.3% | -6.6% | 7.8% | 23.9% | unestablished at this precision |
| Firestore SDK / batch read stream | 187486 | 164538 | -13.2% | -13.2% | -11.1% | 4.1% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-02T00:25:34.796Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| settings merge / retry and headers | 52 | 113 | 117.5% | 119.2% | 113.1% | 2% | higher time in every pair, beyond control spread |
| resource path / repeated render | 355 | 77 | -78.3% | -78.2% | -78.9% | 0.8% | lower time in every pair, beyond control spread |
| Firestore schema / cached gRPC descriptors | 50921 | 46815 | -8.1% | -5.4% | -9.1% | 1.4% | lower time in every pair, beyond control spread |
| Firestore SDK / unary document | 85023 | 80899 | -4.3% | -4.3% | -0.3% | 16.8% | unestablished at this precision |
| Firestore SDK / batch read stream | 102919 | 85970 | -16.5% | -16.5% | -12.8% | 3.5% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/application.cjs:

```sh
OUTPUT=packages/vgoogle-gax/bench/isolated/node-isolated.json node packages/vgoogle-gax/bench/application.cjs
OUTPUT=packages/vgoogle-gax/bench/isolated/bun-isolated.json bun packages/vgoogle-gax/bench/application.cjs
node scripts/render-bench-report.cjs packages/vgoogle-gax isolated application.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
