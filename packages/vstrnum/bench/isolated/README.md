# vstrnum measurements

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

Recorded 2027-01-01T12:50:08.059Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| short integers | 272 | 131 | -51.5% | -51.5% | -52.3% | 2% | lower time in every pair, beyond control spread |
| XML default options | 295 | 126 | -57.1% | -59.6% | -54.2% | 4.7% | lower time in every pair, beyond control spread |
| non-numeric XML values | 168 | 59 | -65% | -64.9% | -65.1% | 0.2% | lower time in every pair, beyond control spread |
| decimal with trailing zeros | 412 | 272 | -34.2% | -34.6% | -33.7% | 1.4% | lower time in every pair, beyond control spread |
| scientific notation | 263 | 159 | -39.5% | -39.8% | -39.5% | 0.4% | lower time in every pair, beyond control spread |
| hex binary octal | 192 | 89 | -53.3% | -53% | -55% | 3% | lower time in every pair, beyond control spread |
| precision-preserving rejection | 345 | 299 | -14.5% | -16% | 1.9% | 1.2% | unestablished at this precision |
| Unicode normalization | 533 | 352 | -33.8% | -35% | -33.8% | 0.9% | lower time in every pair, beyond control spread |
| skip pattern | 128 | 50 | -61% | -61% | -61.2% | 1.5% | lower time in every pair, beyond control spread |
| overflow handling | 201 | 151 | -25.4% | -24.6% | -25.8% | 0.7% | lower time in every pair, beyond control spread |
| long decimal 4KiB | 8759 | 5072 | -42.3% | -42.4% | -42% | 1.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T12:50:54.324Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| short integers | 181 | 69 | -62.7% | -62.4% | -62.7% | 11.2% | lower time in every pair, beyond control spread |
| XML default options | 217 | 74 | -65.5% | -65.5% | -64.3% | 6.5% | lower time in every pair, beyond control spread |
| non-numeric XML values | 114 | 35 | -68.8% | -69.2% | -68.6% | 1.6% | lower time in every pair, beyond control spread |
| decimal with trailing zeros | 327 | 161 | -51.2% | -51.5% | -50.6% | 7.5% | lower time in every pair, beyond control spread |
| scientific notation | 181 | 83 | -53.9% | -53.7% | -53.9% | 12.1% | lower time in every pair, beyond control spread |
| hex binary octal | 163 | 40 | -75.9% | -76.4% | -75.6% | 2.6% | lower time in every pair, beyond control spread |
| precision-preserving rejection | 208 | 118 | -43.3% | -43% | -43.3% | 9.7% | lower time in every pair, beyond control spread |
| Unicode normalization | 353 | 198 | -44% | -41.9% | -44.3% | 3.5% | lower time in every pair, beyond control spread |
| skip pattern | 122 | 28 | -76.7% | -76.7% | -76.8% | 1.5% | lower time in every pair, beyond control spread |
| overflow handling | 145 | 80 | -44.8% | -44.8% | -45% | 2% | lower time in every pair, beyond control spread |
| long decimal 4KiB | 7684 | 4540 | -41.1% | -41.2% | -41.1% | 0.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vstrnum/bench/isolated/node-isolated.json node packages/vstrnum/bench/compare.cjs
OUTPUT=packages/vstrnum/bench/isolated/bun-isolated.json bun packages/vstrnum/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vstrnum isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
