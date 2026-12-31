# vtiptap-pm measurements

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

Recorded 2026-12-31T17:47:38.458Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Start history and both cursor plugins | 1427 | 2500 | 72.5% | 63% | 84.8% | 9.6% | higher time in every pair, beyond control spread |
| Select between adjacent rules | 144 | 106 | -26.2% | -27.3% | -23.8% | 0.9% | lower time in every pair, beyond control spread |
| Bold text and undo | 5871 | 4541 | -26.2% | -12.9% | -34% | 13.4% | unestablished at this precision |

## Bun 1.5.0

Recorded 2026-12-31T17:47:51.308Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Start history and both cursor plugins | 1323 | 1372 | 4.8% | 7.3% | 3.8% | 3.2% | unestablished at this precision |
| Select between adjacent rules | 121 | 77 | -36.2% | -35.9% | -36.3% | 6.8% | lower time in every pair, beyond control spread |
| Bold text and undo | 3413 | 4058 | 17.1% | 17.1% | 17% | 4.4% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtiptap-pm/bench/results/node-isolated.json node packages/vtiptap-pm/bench/compare.cjs
OUTPUT=packages/vtiptap-pm/bench/results/bun-isolated.json bun packages/vtiptap-pm/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtiptap-pm results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
