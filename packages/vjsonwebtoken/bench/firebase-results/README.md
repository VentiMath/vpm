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

Recorded 2027-01-01T09:04:36.242Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode complete ID token | 2387 | 1630 | -32.2% | -33.5% | -30.6% | 1.4% | lower time in every pair, beyond control spread |
| RS256 verify with reused public PEM | 44302 | 23576 | -46.7% | -46.5% | -47.7% | 1.1% | lower time in every pair, beyond control spread |
| Admin verifyIdToken with cached certificate | 48976 | 29063 | -39.6% | -46.4% | -39.6% | 0.3% | lower time in every pair, beyond control spread |
| Admin verify caller and second identity | 95121 | 56574 | -40.4% | -40.1% | -41.2% | 3.4% | lower time in every pair, beyond control spread |
| Admin reject expired token | 60975 | 46552 | -24.2% | -24.6% | -21.8% | 1.6% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-01T09:04:57.041Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Decode complete ID token | 1558 | 1003 | -35.7% | -35.4% | -35.7% | 6.4% | lower time in every pair, beyond control spread |
| RS256 verify with reused public PEM | 20810 | 15403 | -25.4% | -24.7% | -25.7% | 2.6% | lower time in every pair, beyond control spread |
| Admin verifyIdToken with cached certificate | 23862 | 17914 | -25.4% | -24.7% | -25.5% | 3.9% | lower time in every pair, beyond control spread |
| Admin verify caller and second identity | 47641 | 35538 | -25.4% | -24.5% | -26.3% | 29.8% | unestablished at this precision |
| Admin reject expired token | 27643 | 20205 | -26.7% | -27.4% | -26.1% | 2.7% | lower time in every pair, beyond control spread |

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
