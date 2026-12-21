# vlucide-react measurements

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

Recorded 2026-12-21T03:26:39.320Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Quest star SSR | 4857 | 6751 | -18.4% | 87.1% | -26.7% | 72.4% | unestablished at this precision |
| Reader arrows SSR | 8378 | 5775 | -40.5% | -48.3% | -23% | 27.9% | unestablished at this precision |
| Scratch pad SSR | 22559 | 10273 | -50.3% | -50.3% | -34.1% | 52.5% | unestablished at this precision |

## Bun 1.4.4

Recorded 2026-12-21T03:27:00.168Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Quest star SSR | 4369 | 5524 | 15.5% | 15.5% | 63.9% | 88.3% | unestablished at this precision |
| Reader arrows SSR | 7712 | 7026 | -7.7% | 169.3% | -17.5% | 73.4% | unestablished at this precision |
| Scratch pad SSR | 14784 | 12398 | -13.6% | 106.2% | -13.7% | 43.2% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vlucide-react/bench/results/node-isolated.json node packages/vlucide-react/bench/compare.cjs
OUTPUT=packages/vlucide-react/bench/results/bun-isolated.json bun packages/vlucide-react/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vlucide-react results compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
