# vgcp-metadata measurements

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

Recorded 2027-01-01T11:55:48.828Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Project ID over loopback HTTP | 154181 | 218701 | 43.6% | 8.3% | 82% | 19.4% | unestablished at this precision |
| Cached availability | 323 | 1031 | 219.2% | 219.2% | 218.8% | 4.1% | higher time in every pair, beyond control spread |
| Project ID | 3135 | 2009 | -35.9% | -35.9% | -37% | 6.1% | lower time in every pair, beyond control spread |
| Service account token | 2447 | 2938 | 20.2% | 20.2% | 19.1% | 7.4% | higher time in every pair, beyond control spread |
| Exact project number | 2724 | 2732 | -0.1% | 3% | -2.7% | 3.2% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T11:56:09.394Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Project ID over loopback HTTP | 60916 | 67585 | 7.1% | 17.1% | 4.7% | 21.9% | unestablished at this precision |
| Cached availability | 51 | 54 | 6.1% | 7.9% | 4.9% | 11.3% | unestablished at this precision |
| Project ID | 775 | 519 | -31.5% | -31.5% | -32.3% | 2.7% | lower time in every pair, beyond control spread |
| Service account token | 936 | 1005 | 8.7% | 8.7% | 11.2% | 6.5% | unestablished at this precision |
| Exact project number | 1211 | 966 | -19.5% | -16.1% | -24.7% | 3.2% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vgcp-metadata/bench/isolated/node-isolated.json node packages/vgcp-metadata/bench/isolated.cjs
OUTPUT=packages/vgcp-metadata/bench/isolated/bun-isolated.json bun packages/vgcp-metadata/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vgcp-metadata isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
