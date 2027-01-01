# vanynum measurements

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

Recorded 2027-01-01T12:49:01.120Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ASCII decimal | 25 | 16 | -36.8% | -35.1% | -38.3% | 6.3% | lower time in every pair, beyond control spread |
| Multipart key | 129 | 20 | -84.5% | -83.7% | -84.5% | 15.9% | lower time in every pair, beyond control spread |
| Multilingual object name | 76 | 65 | -14.7% | -9.1% | -18.7% | 1.6% | lower time in every pair, beyond control spread |
| Unicode minus and digits | 208 | 192 | -7.2% | -4.7% | -9.6% | 4.3% | unestablished at this precision |
| Non-BMP mathematical digits | 224 | 247 | 10.6% | 10.6% | 10.3% | 3.8% | higher time in every pair, beyond control spread |
| Dense mixed digits | 65346 | 60704 | -8% | -7.1% | -10.7% | 5.2% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T12:49:24.565Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| ASCII decimal | 18 | 17 | -9.3% | -9% | -9.3% | 1.2% | lower time in every pair, beyond control spread |
| Multipart key | 76 | 29 | -61.6% | -61.9% | -61.3% | 1.9% | lower time in every pair, beyond control spread |
| Multilingual object name | 37 | 33 | -8.7% | -8.7% | -8.5% | 0.8% | lower time in every pair, beyond control spread |
| Unicode minus and digits | 97 | 99 | 0.7% | 3.8% | 0.7% | 2.6% | unestablished at this precision |
| Non-BMP mathematical digits | 110 | 117 | 8.7% | -1.5% | 8.7% | 5.3% | unestablished at this precision |
| Dense mixed digits | 26066 | 32692 | 26% | 24.4% | 27.4% | 6% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vanynum/bench/isolated/node-isolated.json node packages/vanynum/bench/isolated.cjs
OUTPUT=packages/vanynum/bench/isolated/bun-isolated.json bun packages/vanynum/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vanynum isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
