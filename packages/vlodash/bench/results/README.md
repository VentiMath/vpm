# vlodash measurements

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

Recorded 2026-12-31T20:48:04.571Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Count repeated navigation titles | 1600 | 1134 | -29% | -29% | -27.7% | 4.7% | lower time in every pair, beyond control spread |
| Find navigation item | 153 | 75 | -50.9% | -50% | -52% | 6.1% | lower time in every pair, beyond control spread |
| Merge layout settings | 3349 | 1408 | -57.8% | -57.5% | -58.2% | 3% | lower time in every pair, beyond control spread |
| Compare unchanged form | 6474 | 3982 | -38.9% | -38.2% | -39% | 5.8% | lower time in every pair, beyond control spread |
| Sort notifications | 6751 | 5793 | -13.9% | -13.2% | -13.9% | 2.7% | lower time in every pair, beyond control spread |
| Clone chart data | 28741 | 13708 | -52.2% | -50.7% | -53% | 10.1% | lower time in every pair, beyond control spread |
| Normalize search text | 231 | 196 | -14.7% | -15.6% | -14.7% | 4.1% | lower time in every pair, beyond control spread |
| Toggle a label | 199 | 56 | -71.7% | -72.2% | -71.6% | 2.4% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-31T20:48:37.757Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Count repeated navigation titles | 548 | 516 | -6.6% | -6.7% | -4.8% | 3.2% | unestablished at this precision |
| Find navigation item | 138 | 67 | -52.5% | -56.1% | -52.1% | 10.5% | lower time in every pair, beyond control spread |
| Merge layout settings | 1838 | 854 | -53.7% | -53.4% | -55.2% | 5.1% | lower time in every pair, beyond control spread |
| Compare unchanged form | 4045 | 1929 | -53.4% | -49.3% | -55.4% | 8.5% | lower time in every pair, beyond control spread |
| Sort notifications | 5171 | 4382 | -15.8% | -13.7% | -19.9% | 1.3% | lower time in every pair, beyond control spread |
| Clone chart data | 24098 | 8535 | -64.7% | -64.6% | -64.9% | 4.4% | lower time in every pair, beyond control spread |
| Normalize search text | 204 | 131 | -36% | -36% | -37.4% | 5.7% | lower time in every pair, beyond control spread |
| Toggle a label | 173 | 28 | -84.3% | -83.7% | -84.3% | 10.8% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vlodash/bench/results/node-isolated.json node packages/vlodash/bench/compare.cjs
OUTPUT=packages/vlodash/bench/results/bun-isolated.json bun packages/vlodash/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vlodash results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
