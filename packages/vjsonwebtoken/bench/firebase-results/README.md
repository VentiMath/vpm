# vjsonwebtoken measurements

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

Recorded 2027-01-01T11:08:18.689Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode complete ID token | 2325 | 1725 | -26.5% | -26.8% | -24.8% | 3.5% | lower time in every pair, beyond control spread |
| RS256 verify with reused public PEM | 42939 | 23721 | -44.7% | -41.3% | -44.7% | 9.4% | lower time in every pair, beyond control spread |
| Admin verifyIdToken with cached certificate | 45781 | 28987 | -37.1% | -38.1% | -36.5% | 3.7% | lower time in every pair, beyond control spread |
| Admin verify caller and second identity | 93409 | 55475 | -39.6% | -12.4% | -40.4% | 1.1% | unestablished at this precision |
| Admin reject expired token | 59408 | 44843 | -24.2% | -16.8% | -24.2% | 0.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T11:08:39.903Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode complete ID token | 1570 | 974 | -37.9% | -38.8% | -37.2% | 0.9% | lower time in every pair, beyond control spread |
| RS256 verify with reused public PEM | 20247 | 15375 | -24.3% | -24.8% | -23.6% | 2.9% | lower time in every pair, beyond control spread |
| Admin verifyIdToken with cached certificate | 23320 | 17908 | -23.3% | -24.5% | -21.9% | 2.8% | lower time in every pair, beyond control spread |
| Admin verify caller and second identity | 46217 | 36155 | -21.8% | -24.9% | -19.8% | 5.2% | lower time in every pair, beyond control spread |
| Admin reject expired token | 26622 | 20746 | -22.1% | -20.6% | -22.1% | 2.4% | lower time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/firebase.cjs:

```sh
OUTPUT=packages/vjsonwebtoken/bench/firebase-results/node-isolated.json node packages/vjsonwebtoken/bench/firebase.cjs
OUTPUT=packages/vjsonwebtoken/bench/firebase-results/bun-isolated.json bun packages/vjsonwebtoken/bench/firebase.cjs
node scripts/render-bench-report.cjs packages/vjsonwebtoken firebase-results firebase.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
