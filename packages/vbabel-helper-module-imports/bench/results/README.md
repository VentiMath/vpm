# vbabel-helper-module-imports measurements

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

Recorded 2026-12-28T10:06:35.040Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Merge named import | 124805 | 103169 | -17.3% | -32.2% | 6.3% | 3.9% | unestablished at this precision |
| Default with collision | 94526 | 79883 | -13.9% | -13.9% | -13.1% | 12.5% | unestablished at this precision |
| Namespace and side effect | 108567 | 79463 | -27.4% | -27.4% | -21.5% | 7.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-28T10:06:48.989Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Merge named import | 72402 | 74749 | 4.7% | 23.2% | -15% | 19.7% | unestablished at this precision |
| Default with collision | 77120 | 66648 | -7.1% | -6.9% | -17.7% | 37.9% | unestablished at this precision |
| Namespace and side effect | 69161 | 61586 | -10% | -12% | -10% | 23.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-helper-module-imports/bench/results/node-isolated.json node packages/vbabel-helper-module-imports/bench/compare.cjs
OUTPUT=packages/vbabel-helper-module-imports/bench/results/bun-isolated.json bun packages/vbabel-helper-module-imports/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-helper-module-imports results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
