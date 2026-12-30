# vtiptap-extension-horizontal-rule measurements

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

Recorded 2026-12-30T06:03:30.938Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 173131 | 181059 | 6% | 6% | 6% | 19.4% | unestablished at this precision |
| Serialize saved divider | 74 | 76 | 2.9% | 3.1% | 2.6% | 4.8% | unestablished at this precision |
| Check 13 separator prefixes | 155 | 154 | -0.5% | -0.5% | 1.5% | 1% | unestablished at this precision |
| Insert before a heading | 36829 | 21855 | -40.7% | -42.7% | -37.1% | 5.1% | lower time in every pair, beyond control spread |
| Split a paragraph | 35478 | 21629 | -39% | -41.7% | -35.8% | 0.8% | lower time in every pair, beyond control spread |
| Insert at the end and continue typing | 36425 | 23990 | -33.4% | -33.4% | -35.5% | 2.7% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-30T06:03:54.925Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 165726 | 170222 | 0.9% | -2.7% | 4.6% | 4.1% | unestablished at this precision |
| Serialize saved divider | 247 | 245 | 1.1% | -14.1% | 11.1% | 19.3% | unestablished at this precision |
| Check 13 separator prefixes | 122 | 73 | -40.4% | -40.4% | -40.4% | 0.2% | lower time in every pair, beyond control spread |
| Insert before a heading | 30209 | 19539 | -36.9% | -34.4% | -38.5% | 6.5% | lower time in every pair, beyond control spread |
| Split a paragraph | 27548 | 17744 | -37.6% | -36.4% | -37.6% | 4.9% | lower time in every pair, beyond control spread |
| Insert at the end and continue typing | 30907 | 18218 | -40.7% | -39.2% | -41% | 4.7% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-horizontal-rule/bench/results/node-isolated.json node packages/vtiptap-extension-horizontal-rule/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-horizontal-rule/bench/results/bun-isolated.json bun packages/vtiptap-extension-horizontal-rule/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-horizontal-rule results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
