# vtiptap-extension-hard-break measurements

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

Recorded 2026-12-30T09:01:47.486Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit and Text Align | 165205 | 171903 | 3.5% | 2.8% | 3.9% | 4.9% | unestablished at this precision |
| Serialize an inline break | 74 | 75 | -0.4% | -0.4% | 1.7% | 4.4% | unestablished at this precision |
| Break a plain paragraph | 45429 | 20662 | -53.9% | -54.6% | -53% | 1.5% | lower time in every pair, beyond control spread |
| Continue bold text | 45281 | 20824 | -54% | -55.9% | -51.5% | 1.1% | lower time in every pair, beyond control spread |
| Leave a code block | 21143 | 21646 | 2.7% | 2.7% | 4.3% | 1% | higher time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2026-12-30T09:02:08.050Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register with StarterKit and Text Align | 172950 | 174173 | 0.5% | -2% | 7.2% | 10.4% | unestablished at this precision |
| Serialize an inline break | 250 | 256 | 6% | -6.7% | 7.6% | 28.3% | unestablished at this precision |
| Break a plain paragraph | 37611 | 17783 | -54.4% | -46% | -57.3% | 19.2% | lower time in every pair, beyond control spread |
| Continue bold text | 38038 | 17278 | -55% | -50.1% | -55.7% | 15.2% | lower time in every pair, beyond control spread |
| Leave a code block | 17836 | 18663 | 8% | -8.5% | 9.6% | 14.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-hard-break/bench/results/node-isolated.json node packages/vtiptap-extension-hard-break/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-hard-break/bench/results/bun-isolated.json bun packages/vtiptap-extension-hard-break/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-hard-break results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
