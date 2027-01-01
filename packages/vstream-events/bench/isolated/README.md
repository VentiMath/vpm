# vstream-events measurements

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

Recorded 2027-01-01T11:18:33.682Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Notify starting with read | 248 | 241 | -3.5% | -2.3% | -3.9% | 1.4% | unestablished at this precision |
| Notify starting with write | 257 | 231 | -9.8% | -9.1% | -10.3% | 1.7% | lower time in every pair, beyond control spread |
| Decorate native stream | 158 | 246 | 55.2% | 56.6% | 16.5% | 2% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T11:18:49.062Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Notify starting with read | 206 | 195 | -5.2% | -7% | -3.5% | 18.4% | unestablished at this precision |
| Notify starting with write | 217 | 192 | -6.4% | -3.3% | -6.4% | 9.9% | unestablished at this precision |
| Decorate native stream | 136 | 211 | 59.7% | 31.5% | 64% | 3.4% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vstream-events/bench/isolated/node-isolated.json node packages/vstream-events/bench/isolated.cjs
OUTPUT=packages/vstream-events/bench/isolated/bun-isolated.json bun packages/vstream-events/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vstream-events isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
