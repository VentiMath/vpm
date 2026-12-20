# vfirebase-auth measurements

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

Recorded 2026-12-20T20:50:11.350Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| get cached ID token | 252 | 174 | -34.3% | -46.6% | -15.3% | 3.2% | unestablished at this precision |
| read account preview claim | 6839 | 3276 | -52.3% | -49.8% | -52.3% | 3.4% | lower time in every pair, beyond control spread |
| force ID token refresh on loopback | 202748 | 197555 | -11.1% | 96.9% | -20.1% | 20.3% | unestablished at this precision |
| email sign-in and lookup on loopback | 372725 | 346920 | -5.3% | -1.9% | -9.3% | 8.3% | unestablished at this precision |
| google.com ID token exchange and lookup on loopback | 337142 | 362342 | -6.5% | 10.9% | -28.2% | 7.2% | unestablished at this precision |
| apple.com ID token exchange and lookup on loopback | 311082 | 336608 | 5.2% | 53.3% | -0.3% | 3.2% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-20T20:50:36.825Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| get cached ID token | 221 | 92 | -58.1% | -63.5% | -55.8% | 7.3% | lower time in every pair, beyond control spread |
| read account preview claim | 4671 | 945 | -79.8% | -80.6% | -79.3% | 7.1% | lower time in every pair, beyond control spread |
| force ID token refresh on loopback | 80317 | 80905 | 1% | 0.5% | 1% | 6.5% | unestablished at this precision |
| email sign-in and lookup on loopback | 166719 | 158855 | -5.2% | -3.7% | -5.2% | 3.4% | unestablished at this precision |
| google.com ID token exchange and lookup on loopback | 166692 | 154064 | -8.5% | -8.6% | -7.6% | 9.4% | unestablished at this precision |
| apple.com ID token exchange and lookup on loopback | 166763 | 155275 | -8.5% | -6.1% | -14.1% | 8.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vfirebase-auth/bench/results/node-isolated.json node packages/vfirebase-auth/bench/compare.cjs
OUTPUT=packages/vfirebase-auth/bench/results/bun-isolated.json bun packages/vfirebase-auth/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vfirebase-auth results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
