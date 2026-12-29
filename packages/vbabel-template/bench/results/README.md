# vbabel-template measurements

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

Recorded 2026-12-29T06:12:07.587Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Reuse a named statement template | 1722 | 1557 | -9.1% | -9.1% | -7.8% | 4.9% | unestablished at this precision |
| Reuse tagged member and argument substitutions | 1665 | 1559 | -5.2% | -3.2% | -6% | 7% | unestablished at this precision |
| Build a helper program with comments | 12778 | 10381 | -18.9% | -18.9% | -19.9% | 5.1% | lower time in every pair, beyond control spread |
| Compile and fill a fresh TSX template | 21340 | 10088 | -52.7% | -50.9% | -58.6% | 1.1% | lower time in every pair, beyond control spread |

## Bun 1.4.4

Recorded 2026-12-29T06:12:28.900Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Reuse a named statement template | 3498 | 510 | -84.4% | -88.9% | -84.4% | 140.8% | unestablished at this precision |
| Reuse tagged member and argument substitutions | 2932 | 729 | -75.1% | -76.8% | -72.4% | 40.5% | lower time in every pair, beyond control spread |
| Build a helper program with comments | 22757 | 9097 | -59.2% | -59.7% | -59.2% | 74.3% | unestablished at this precision |
| Compile and fill a fresh TSX template | 22372 | 10008 | -57.1% | -57.1% | -61.2% | 21.6% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vbabel-template/bench/results/node-isolated.json node packages/vbabel-template/bench/compare.cjs
OUTPUT=packages/vbabel-template/bench/results/bun-isolated.json bun packages/vbabel-template/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vbabel-template results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
