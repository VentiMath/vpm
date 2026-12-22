# vdecimal-js measurements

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

Recorded 2026-12-22T10:17:20.341Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| WARML duration validity | 597 | 154 | -74.2% | -73.6% | -74.6% | 4.6% | lower time in every pair, beyond control spread |
| Fractional step mismatch | 1331 | 799 | -39.9% | 74.9% | -43% | 3.6% | unestablished at this precision |
| Adjust relative to a fractional base | 1671 | 1250 | -26.2% | -26.2% | -25.8% | 6.1% | lower time in every pair, beyond control spread |
| Date input step | 847 | 218 | -74.6% | -73.8% | -74.6% | 2.3% | lower time in every pair, beyond control spread |
| jsdom slider up and down | 7310 | 4567 | -38.7% | 171% | -38.7% | 1.9% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-22T10:17:45.645Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| WARML duration validity | 433 | 87 | -79.9% | -78.8% | -80.9% | 2.5% | lower time in every pair, beyond control spread |
| Fractional step mismatch | 1107 | 577 | -47.1% | -47.1% | -50.1% | 3.8% | lower time in every pair, beyond control spread |
| Adjust relative to a fractional base | 1460 | 1016 | -30.6% | -30.6% | -29.8% | 26% | unestablished at this precision |
| Date input step | 753 | 161 | -78.3% | -80.6% | -78% | 5.3% | lower time in every pair, beyond control spread |
| jsdom slider up and down | 5273 | 3462 | -33% | -38.6% | -31.2% | 8.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vdecimal-js/bench/results/node-isolated.json node packages/vdecimal-js/bench/compare.cjs
OUTPUT=packages/vdecimal-js/bench/results/bun-isolated.json bun packages/vdecimal-js/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vdecimal-js results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
