# vjwa measurements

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

Recorded 2027-01-01T10:49:56.568Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| RS256 verify KeyObject | 18128 | 17981 | -2% | -2.8% | 0.1% | 4.7% | unestablished at this precision |
| RS256 verify repeated PEM | 35716 | 18022 | -49.3% | -49.7% | -49.1% | 1.6% | lower time in every pair, beyond control spread |
| RS256 sign KeyObject | 575697 | 565733 | -1.1% | -2.2% | -1.1% | 2.3% | unestablished at this precision |
| HS256 sign | 1626 | 1508 | -7.8% | -7.8% | 3% | 11.8% | unestablished at this precision |
| HS256 verify | 1904 | 2020 | 5.8% | 4.7% | 5.8% | 2.8% | unestablished at this precision |

## Bun 1.5.0

Recorded 2027-01-01T10:50:16.418Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| RS256 verify KeyObject | 12602 | 12641 | -0.1% | -0.1% | 0.7% | 5.3% | unestablished at this precision |
| RS256 verify repeated PEM | 15703 | 12570 | -20% | -20.2% | -19.6% | 4.7% | lower time in every pair, beyond control spread |
| RS256 sign KeyObject | 498066 | 499042 | 0.2% | 0.2% | 0.2% | 5.4% | unestablished at this precision |
| HS256 sign | 498 | 330 | -33.4% | -32.6% | -33.9% | 8.5% | lower time in every pair, beyond control spread |
| HS256 verify | 590 | 520 | -12% | -11% | -12.5% | 16.8% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/isolated.cjs:

```sh
OUTPUT=packages/vjwa/bench/isolated/node-isolated.json node packages/vjwa/bench/isolated.cjs
OUTPUT=packages/vjwa/bench/isolated/bun-isolated.json bun packages/vjwa/bench/isolated.cjs
node scripts/render-bench-report.cjs packages/vjwa isolated isolated.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
