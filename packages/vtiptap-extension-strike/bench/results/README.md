# vtiptap-extension-strike measurements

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

Recorded 2026-12-30T04:35:42.527Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 166550 | 170345 | -0.2% | -2.1% | 4.9% | 10.2% | unestablished at this precision |
| Serialize a toolbar mark | 76 | 76 | 0.2% | 1.1% | -0.6% | 0.5% | unestablished at this precision |
| Read four decoration styles | 52 | 34 | -35.2% | -34.7% | -36.1% | 1.3% | lower time in every pair, beyond control spread |
| Scan four typed endings | 83 | 79 | -3.9% | -3.6% | -4.9% | 1.4% | lower time in every pair, beyond control spread |
| Find two pasted corrections | 110 | 112 | 1.6% | 0.8% | 1.7% | 1% | unestablished at this precision |
| Toggle a toolbar selection | 2701 | 2814 | 2.2% | -1.2% | 13.6% | 9.8% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-30T04:36:06.214Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit | 168687 | 171983 | 2.3% | 1.1% | 3.2% | 14% | unestablished at this precision |
| Serialize a toolbar mark | 247 | 254 | -3.5% | -9.5% | 8.3% | 5.6% | unestablished at this precision |
| Read four decoration styles | 49 | 33 | -33.4% | -33% | -33.6% | 4.2% | lower time in every pair, beyond control spread |
| Scan four typed endings | 65 | 64 | -2.4% | 0% | -3.3% | 2.5% | unestablished at this precision |
| Find two pasted corrections | 86 | 86 | -0.4% | 1.2% | -0.6% | 5.9% | unestablished at this precision |
| Toggle a toolbar selection | 1733 | 1842 | 5.1% | 1% | 6.3% | 18.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-strike/bench/results/node-isolated.json node packages/vtiptap-extension-strike/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-strike/bench/results/bun-isolated.json bun packages/vtiptap-extension-strike/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-strike results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
