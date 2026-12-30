# vtiptap-extension-typography measurements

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

Recorded 2026-12-30T01:13:52.396Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Initialize typing rules | 384 | 448 | 16.8% | 16.3% | 16.9% | 5.3% | higher time in every pair, beyond control spread |
| Scan 36 successive keystrokes | 11253 | 11182 | 0% | -0.9% | 0.2% | 1.1% | unestablished at this precision |
| Recognize six shorthand endings | 969 | 966 | -0.6% | -0.7% | -0.1% | 0.3% | unestablished at this precision |
| Reject a 480-digit number | 370980 | 7745 | -97.9% | -97.9% | -97.9% | 1.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-30T01:14:13.635Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Initialize typing rules | 653 | 626 | -4.5% | -4% | -4.5% | 7.4% | unestablished at this precision |
| Scan 36 successive keystrokes | 11742 | 11581 | -1.1% | -0.9% | -1.1% | 0.4% | unestablished at this precision |
| Recognize six shorthand endings | 928 | 925 | -0.3% | -0.4% | -0.2% | 1% | unestablished at this precision |
| Reject a 480-digit number | 222013 | 12940 | -94.2% | -94.2% | -94.2% | 1.3% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-typography/bench/results/node-isolated.json node packages/vtiptap-extension-typography/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-typography/bench/results/bun-isolated.json bun packages/vtiptap-extension-typography/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-typography results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
