# vtiptap-extension-italic measurements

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

Recorded 2026-12-30T03:49:18.293Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 177044 | 171905 | -2.8% | -1.6% | -2.8% | 11% | unestablished at this precision |
| Serialize a toolbar mark | 76 | 76 | 0.5% | 0.8% | -0.7% | 2.2% | unestablished at this precision |
| Scan four typed endings | 102 | 109 | 6.4% | 6.1% | 6.4% | 0.1% | higher time in every pair, beyond control spread |
| Scan two pasted spans | 152 | 152 | -0.1% | -0.9% | 2.1% | 0.6% | unestablished at this precision |
| Toggle a toolbar selection | 2819 | 2744 | -2.1% | -3.1% | -2.1% | 5% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T03:49:37.742Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 176821 | 174444 | -2.3% | 0.7% | -3.1% | 4.1% | unestablished at this precision |
| Serialize a toolbar mark | 254 | 245 | -3.4% | -20.8% | 35.4% | 18.9% | unestablished at this precision |
| Scan four typed endings | 70 | 73 | 3.3% | 4.4% | 2.4% | 2.3% | unestablished at this precision |
| Scan two pasted spans | 92 | 93 | 0.1% | 0.1% | 2.8% | 3.2% | unestablished at this precision |
| Toggle a toolbar selection | 1807 | 1616 | -9.2% | -10.5% | -2.8% | 28.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-italic/bench/results/node-isolated.json node packages/vtiptap-extension-italic/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-italic/bench/results/bun-isolated.json bun packages/vtiptap-extension-italic/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-italic results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
