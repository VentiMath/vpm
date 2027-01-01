# vjsdom measurements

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

Recorded 2027-01-01T04:23:26.102Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Escaped dialog title lookup | 1476 | 455 | -67.6% | -66.6% | -67.6% | 1.5% | lower time in every pair, beyond control spread |
| Read scroll axes | 55006 | 2401 | -95.5% | -95.7% | -95.2% | 2.3% | lower time in every pair, beyond control spread |
| Create and close a test window | 3035564 | 320389 | -89.3% | -91.8% | -86.5% | 10.1% | lower time in every pair, beyond control spread |
| Replace and query 12 questions | 657059 | 106128 | -85.6% | -85.6% | -85% | 1.9% | lower time in every pair, beyond control spread |
| Delegated click and DOM update | 13144 | 2877 | -75.5% | -79.4% | -75.1% | 4.9% | lower time in every pair, beyond control spread |
| Compute visibility | 60106 | 3836 | -93.6% | -93.8% | -92.7% | 8% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T04:24:14.937Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Escaped dialog title lookup | 565 | 240 | -57.3% | -56.9% | -57.4% | 5.8% | lower time in every pair, beyond control spread |
| Read scroll axes | 29547 | 1137 | -96.2% | -96.3% | -96% | 4% | lower time in every pair, beyond control spread |
| Create and close a test window | 1461518 | 130570 | -90.8% | -92.3% | -89.2% | 12.3% | lower time in every pair, beyond control spread |
| Replace and query 12 questions | 424790 | 62159 | -85.1% | -83.5% | -88.2% | 5% | lower time in every pair, beyond control spread |
| Delegated click and DOM update | 4655 | 1153 | -75.3% | -75.3% | -76.1% | 2.7% | lower time in every pair, beyond control spread |
| Compute visibility | 31909 | 1706 | -94.6% | -94.1% | -95.4% | 2.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vjsdom/bench/results/node-isolated.json node packages/vjsdom/bench/compare.cjs
OUTPUT=packages/vjsdom/bench/results/bun-isolated.json bun packages/vjsdom/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vjsdom results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
