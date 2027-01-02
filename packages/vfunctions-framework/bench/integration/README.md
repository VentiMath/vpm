# vfunctions-framework measurements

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

Recorded 2027-01-02T02:37:13.765Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| webhook-raw-json | 111460 | 105539 | -3.4% | -4.1% | -3.4% | 4.5% | unestablished at this precision |
| http-get | 95510 | 91223 | -4.4% | -11.9% | 6.4% | 2.6% | unestablished at this precision |
| http-deep-path | 96130 | 90873 | -5.5% | -5.5% | 9.2% | 13.9% | unestablished at this precision |
| http-json | 105016 | 100668 | -2.8% | -2.8% | 1.9% | 89.5% | unestablished at this precision |
| http-form | 111295 | 94948 | -11% | -10.9% | -12.2% | 6.8% | unestablished at this precision |
| http-json-charset | 101217 | 90551 | -11.5% | -11.5% | -6.1% | 20.5% | unestablished at this precision |
| http-form-charset | 106724 | 89531 | -16.6% | -17.1% | -14.1% | 16.2% | unestablished at this precision |
| http-async-json | 104763 | 101848 | -1.7% | -5.6% | 1.8% | 15.6% | unestablished at this precision |
| cloud-event | 100190 | 92208 | -7% | -8.5% | -5.9% | 4.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T02:37:48.217Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| webhook-raw-json | 66720 | 62274 | -6.7% | -0.5% | -6.7% | 3.1% | unestablished at this precision |
| http-get | 59284 | 54034 | -8% | -8.9% | -7.1% | 6.5% | unestablished at this precision |
| http-deep-path | 61468 | 54505 | -12% | -6.3% | -22% | 84.1% | unestablished at this precision |
| http-json | 69351 | 62175 | -10% | -10% | -9.6% | 107.4% | unestablished at this precision |
| http-form | 76969 | 64212 | -15.5% | -12.7% | -20.1% | 110.2% | unestablished at this precision |
| http-json-charset | 74080 | 58858 | -20.8% | -23.9% | -18.5% | 106% | unestablished at this precision |
| http-form-charset | 77913 | 66672 | -14.2% | -12.8% | -15.2% | 178.1% | unestablished at this precision |
| http-async-json | 73955 | 65725 | -10.1% | -8.7% | -12.6% | 164.3% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/requests.cjs:

```sh
OUTPUT=packages/vfunctions-framework/bench/integration/node-isolated.json node packages/vfunctions-framework/bench/requests.cjs
OUTPUT=packages/vfunctions-framework/bench/integration/bun-isolated.json bun packages/vfunctions-framework/bench/requests.cjs
node scripts/render-bench-report.cjs packages/vfunctions-framework integration requests.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
