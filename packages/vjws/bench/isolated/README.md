# vjws measurements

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

Recorded 2027-01-01T11:07:39.381Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode a Google token | 2056 | 1471 | -28.5% | -15.3% | -28.5% | 6% | unestablished at this precision |
| RS256 verify public key | 18980 | 19445 | 2.4% | 1.3% | 4.5% | 0.7% | unestablished at this precision |
| RS256 sign service claims | 609995 | 596031 | -3.1% | -3.6% | -2.9% | 4.2% | unestablished at this precision |
| HS256 verify 64 KiB | 55766 | 64499 | 13.3% | 14.7% | 4.8% | 0.7% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T11:07:56.272Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode a Google token | 1316 | 824 | -39.8% | -36.9% | -43.7% | 15% | lower time in every pair, beyond control spread |
| RS256 verify public key | 14003 | 13464 | -2.6% | -3.5% | 10.2% | 29.9% | unestablished at this precision |
| RS256 sign service claims | 511747 | 510845 | 0% | -0.2% | 2.8% | 22.3% | unestablished at this precision |
| HS256 verify 64 KiB | 48653 | 60267 | 25.3% | 23% | 28.9% | 6% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vjws/bench/isolated/node-isolated.json node packages/vjws/bench/isolated.cjs
OUTPUT=packages/vjws/bench/isolated/bun-isolated.json bun packages/vjws/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vjws isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
