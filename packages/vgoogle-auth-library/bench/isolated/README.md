# vgoogle-auth-library measurements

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

Recorded 2027-01-02T00:41:26.847Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| OAuth2 client creation | 1177 | 191 | -83.7% | -82.9% | -84.5% | 5.1% | lower time in every pair, beyond control spread |
| cached self-signed JWT headers | 333 | 378 | 13.5% | 13.5% | 11.9% | 2.8% | higher time in every pair, beyond control spread |
| self-signed JWT for new audiences | 844025 | 570499 | -32.7% | -32.4% | -34% | 2.6% | lower time in every pair, beyond control spread |
| cached OAuth2 request headers | 505 | 437 | -13.4% | -14.3% | -13% | 0.7% | lower time in every pair, beyond control spread |
| cached GoogleAuth project lookup | 44 | 44 | 1.1% | -0.5% | 1.7% | 4.1% | unestablished at this precision |
| forced JWT token exchange with stub transport | 837724 | 562133 | -33.2% | -32.3% | -34.1% | 2.3% | lower time in every pair, beyond control spread |
| RSA ID-token verification | 38592 | 21146 | -45.4% | -45.2% | -45.5% | 4.6% | lower time in every pair, beyond control spread |
| authenticated HTTP JSON request | 139860 | 99732 | -30% | -25.9% | -33.4% | 3.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T00:42:00.557Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| OAuth2 client creation | 846 | 169 | -79.9% | -80.4% | -79.4% | 2.9% | lower time in every pair, beyond control spread |
| cached self-signed JWT headers | 139 | 89 | -36% | -36.1% | -36% | 5% | lower time in every pair, beyond control spread |
| self-signed JWT for new audiences | 585387 | 501413 | -14.4% | -13.3% | -14.5% | 3.1% | lower time in every pair, beyond control spread |
| cached OAuth2 request headers | 254 | 270 | 6.4% | 5.1% | 6.6% | 2.4% | higher time in every pair, beyond control spread |
| cached GoogleAuth project lookup | 21 | 21 | -1.2% | -1.8% | -0.7% | 7% | unestablished at this precision |
| forced JWT token exchange with stub transport | 583296 | 505217 | -14.4% | -10.3% | -14.4% | 1.9% | lower time in every pair, beyond control spread |
| RSA ID-token verification | 17267 | 14576 | -15.1% | -15.9% | -14.7% | 1.3% | lower time in every pair, beyond control spread |
| authenticated HTTP JSON request | 59833 | 57336 | -4.2% | -4.2% | -3.3% | 5.6% | unestablished at this precision |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vgoogle-auth-library/bench/isolated/node-isolated.json node packages/vgoogle-auth-library/bench/compare.cjs
OUTPUT=packages/vgoogle-auth-library/bench/isolated/bun-isolated.json bun packages/vgoogle-auth-library/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vgoogle-auth-library isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
