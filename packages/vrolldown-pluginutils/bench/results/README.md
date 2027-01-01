# vrolldown-pluginutils measurements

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

Recorded 2027-01-01T08:17:18.311Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build hook rules | 32 | 26 | -19.9% | -22.4% | -15.3% | 4.6% | lower time in every pair, beyond control spread |
| Check 32 module IDs | 2276 | 2500 | 9.2% | 11% | 8% | 1.7% | higher time in every pair, beyond control spread |
| Extend query matchers | 299 | 286 | -4.8% | -4.9% | -3.9% | 0.4% | lower time in every pair, beyond control spread |
| Virtual runtime ID | 273 | 104 | -61.7% | -62.1% | -61% | 4.8% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T08:17:34.355Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Build hook rules | 63 | 50 | -14.7% | -23.7% | -6.2% | 17.8% | unestablished at this precision |
| Check 32 module IDs | 1684 | 1719 | 1.8% | 1.8% | 1.5% | 1.4% | unestablished at this precision |
| Extend query matchers | 224 | 222 | -0.6% | 0.2% | -0.6% | 0.8% | unestablished at this precision |
| Virtual runtime ID | 32 | 31 | -3.8% | -34.7% | -3.8% | 14.1% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vrolldown-pluginutils/bench/results/node-isolated.json node packages/vrolldown-pluginutils/bench/compare.cjs
OUTPUT=packages/vrolldown-pluginutils/bench/results/bun-isolated.json bun packages/vrolldown-pluginutils/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vrolldown-pluginutils results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
