# vtiptap-extension-underline measurements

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

Recorded 2026-12-29T23:28:15.041Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register mark with StarterKit | 287923 | 237813 | -10% | -22.7% | -4.9% | 49.5% | unestablished at this precision |
| Serialize selection to DOM spec | 129 | 101 | -22.8% | 6.5% | -36% | 15.1% | unestablished at this precision |
| Read pasted formatting | 25 | 38 | 40.6% | 17% | 75.2% | 18.5% | unestablished at this precision |
| Apply selection transaction | 5411 | 5106 | -6.7% | 32.1% | -14% | 34% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-29T23:28:43.082Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Register mark with StarterKit | 185909 | 276024 | 64.6% | 50% | 68.6% | 20.3% | unestablished at this precision |
| Serialize selection to DOM spec | 470 | 575 | -11.5% | -19.9% | 50.5% | 17.8% | unestablished at this precision |
| Read pasted formatting | 10 | 10 | 11.7% | -12.5% | 36.8% | 75.9% | unestablished at this precision |
| Apply selection transaction | 4788 | 4103 | 9.4% | 38.2% | 4.9% | 32.7% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-extension-underline/bench/results/node-isolated.json node packages/vtiptap-extension-underline/bench/compare.cjs
OUTPUT=packages/vtiptap-extension-underline/bench/results/bun-isolated.json bun packages/vtiptap-extension-underline/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-extension-underline results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
