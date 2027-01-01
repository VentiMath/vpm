# vtailwindcss-node measurements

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

Recorded 2027-01-01T07:47:40.722Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Minify media without a map | 135569 | 135589 | 0% | -0.7% | 0.8% | 2.4% | unestablished at this precision |
| Theme and plugin compilation | 12560615 | 12358240 | -2.8% | -3.1% | 1.9% | 7.7% | unestablished at this precision |
| Encode stylesheet map | 234372 | 151835 | -33.9% | -36.2% | -32.6% | 2.6% | lower time in every pair, beyond control spread |
| Minify and compose media map | 182692 | 173788 | -5.6% | -6.8% | -3% | 2.8% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T07:48:06.191Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Minify media without a map | 126692 | 126099 | -0.5% | -2.9% | 1.2% | 2.5% | unestablished at this precision |
| Theme and plugin compilation | 9805563 | 9538167 | -1.6% | 2% | -5.2% | 20.7% | unestablished at this precision |
| Encode stylesheet map | 149782 | 139068 | -6.7% | -7.3% | -3.2% | 24% | unestablished at this precision |
| Minify and compose media map | 157992 | 162067 | 1.9% | 0.1% | 2.9% | 12.5% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vtailwindcss-node/bench/release/node-isolated.json node packages/vtailwindcss-node/bench/compare.cjs
OUTPUT=packages/vtailwindcss-node/bench/release/bun-isolated.json bun packages/vtailwindcss-node/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vtailwindcss-node release compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
