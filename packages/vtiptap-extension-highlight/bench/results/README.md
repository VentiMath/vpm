# vtiptap-extension-highlight measurements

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

Recorded 2026-12-29T23:33:35.411Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register mark with StarterKit | 310703 | 196477 | -26.4% | -22.6% | -36.9% | 22.7% | unestablished at this precision |
| Serialize selection to DOM spec | 329 | 311 | -0.3% | 24.2% | -5.7% | 2.8% | unestablished at this precision |
| Read pasted formatting | 8 | 84 | 993.8% | 1183% | 845.6% | 26.5% | higher time in every pair, beyond control spread |
| Apply selection transaction | 4443 | 5737 | 29.2% | 24.4% | 29.2% | 43.7% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-29T23:34:00.983Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register mark with StarterKit | 286936 | 1029663 | 198% | 198% | 518.4% | 160.2% | unestablished at this precision |
| Serialize selection to DOM spec | 868 | 1073 | 20.2% | -13.9% | 50.7% | 101.4% | unestablished at this precision |
| Read pasted formatting | 7 | 31 | 335.5% | 607% | 332.3% | 59.2% | higher time in every pair, beyond control spread |
| Apply selection transaction | 4060 | 3674 | 30.7% | -31.8% | 71.9% | 14.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-highlight/bench/results/node-isolated.json node packages/vtiptap-extension-highlight/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-highlight/bench/results/bun-isolated.json bun packages/vtiptap-extension-highlight/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-highlight results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
