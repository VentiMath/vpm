# vgoogle-cloud-storage measurements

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

Recorded 2027-01-02T00:39:06.646Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](node-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Storage construction | 996 | 666 | -33.1% | -32.9% | -33.2% | 2% | lower time in every pair, beyond control spread |
| custom endpoint construction | 1062 | 1180 | 10.6% | 12% | 9.9% | 1.8% | higher time in every pair, beyond control spread |
| bucket + file handles | 16498 | 627 | -96.2% | -96.3% | -96.1% | 3% | lower time in every pair, beyond control spread |
| v2 signed URL / RSA fixture | 841749 | 567968 | -32.7% | -32.8% | -32.4% | 2.5% | lower time in every pair, beyond control spread |
| v4 signed URL / RSA fixture | 852698 | 577435 | -32.7% | -32.7% | -33.7% | 0.2% | lower time in every pair, beyond control spread |
| signer / v2 preparation without RSA | 3522 | 2991 | -15.2% | -14% | -15.4% | 0.3% | lower time in every pair, beyond control spread |
| signer / v4 preparation without RSA | 11746 | 8651 | -26.1% | -25.9% | -27.7% | 2.3% | lower time in every pair, beyond control spread |
| signer / canonical headers | 458 | 776 | 68.9% | 68.9% | 67.4% | 0.9% | higher time in every pair, beyond control spread |
| signer / canonical query | 1428 | 959 | -33% | -33% | -33.8% | 1.8% | lower time in every pair, beyond control spread |
| CRC32C / 64KiB | 332084 | 40787 | -87.7% | -87.9% | -87.6% | 1.8% | lower time in every pair, beyond control spread |
| CRC32C / 64B | 730 | 140 | -80.8% | -80% | -82.3% | 3.3% | lower time in every pair, beyond control spread |
| CRC32C / 64KiB in 1KiB chunks | 330737 | 41850 | -87.4% | -87.4% | -87.4% | 2% | lower time in every pair, beyond control spread |
| CRC32C / resumed 32KiB | 165380 | 20554 | -87.6% | -87.6% | -87.7% | 2.4% | lower time in every pair, beyond control spread |
| hash stream / 64KiB / md5 | 98142 | 95574 | -3% | -3.5% | -2.5% | 1.3% | unestablished at this precision |
| hash stream / 64KiB / crc32c | 332977 | 42533 | -87.3% | -87.3% | -87.2% | 3% | lower time in every pair, beyond control spread |
| hash stream / 64KiB / both | 430031 | 135808 | -68.4% | -68.3% | -68.6% | 0.6% | lower time in every pair, beyond control spread |
| HTTP object metadata | 174527 | 113310 | -31.4% | -8.7% | -31.4% | 0.5% | unestablished at this precision |
| HTTP automatic listing / one page | 185562 | 112716 | -38.9% | -39.3% | -38.9% | 10.5% | lower time in every pair, beyond control spread |
| HTTP multipart upload / 64KiB + CRC32C | 723629 | 380036 | -48.7% | -48.7% | -48.5% | 3.9% | lower time in every pair, beyond control spread |
| HTTP resumable upload / 64KiB + CRC32C | 1085728 | 518725 | -52.6% | -52.7% | -52.6% | 7.6% | lower time in every pair, beyond control spread |
| HTTP download / 64KiB + CRC32C | 290740 | 255777 | -11.5% | -9.7% | -11.5% | 4.3% | lower time in every pair, beyond control spread |

## Bun 1.5.0

Recorded 2027-01-02T00:40:52.276Z on Apple M1 Pro, darwin/arm64.

[Raw samples, processes, controls and source hashes](bun-isolated.json).

| Case | Upstream ns | VPM ns | Change | Upstream first | VPM first | Largest control | Evidence |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Storage construction | 771 | 281 | -63.9% | -63.8% | -64% | 0.7% | lower time in every pair, beyond control spread |
| custom endpoint construction | 818 | 499 | -39% | -37.7% | -39.8% | 3.9% | lower time in every pair, beyond control spread |
| bucket + file handles | 16663 | 1105 | -93.4% | -93.7% | -93% | 2.1% | lower time in every pair, beyond control spread |
| v2 signed URL / RSA fixture | 605070 | 514763 | -14.9% | -15.8% | -14.9% | 3.4% | lower time in every pair, beyond control spread |
| v4 signed URL / RSA fixture | 616426 | 515057 | -15.9% | -17.7% | -15.3% | 0.9% | lower time in every pair, beyond control spread |
| signer / v2 preparation without RSA | 2318 | 1891 | -17.7% | -17.7% | -17.9% | 5.3% | lower time in every pair, beyond control spread |
| signer / v4 preparation without RSA | 7332 | 5277 | -28.3% | -30% | -27% | 4% | lower time in every pair, beyond control spread |
| signer / canonical headers | 288 | 434 | 50.6% | 49.7% | 53.2% | 1.1% | higher time in every pair, beyond control spread |
| signer / canonical query | 799 | 605 | -24.9% | -26.5% | -23.9% | 1.3% | lower time in every pair, beyond control spread |
| CRC32C / 64KiB | 451390 | 38257 | -91.5% | -91.6% | -91.5% | 2.3% | lower time in every pair, beyond control spread |
| CRC32C / 64B | 593 | 89 | -84.8% | -84.8% | -84.9% | 9.9% | lower time in every pair, beyond control spread |
| CRC32C / 64KiB in 1KiB chunks | 468172 | 38092 | -91.8% | -91.8% | -91.8% | 1.1% | lower time in every pair, beyond control spread |
| CRC32C / resumed 32KiB | 231495 | 19321 | -91.6% | -91.7% | -91.6% | 0.8% | lower time in every pair, beyond control spread |
| hash stream / 64KiB / md5 | 105187 | 103891 | -1% | -0.5% | -1.7% | 2.9% | unestablished at this precision |
| hash stream / 64KiB / crc32c | 469104 | 39581 | -91.6% | -91.5% | -91.7% | 1% | lower time in every pair, beyond control spread |
| hash stream / 64KiB / both | 563847 | 142163 | -74.9% | -74.7% | -74.9% | 0.6% | lower time in every pair, beyond control spread |
| HTTP object metadata | 79024 | 85487 | 4.8% | 3.7% | 9.4% | 1.4% | higher time in every pair, beyond control spread |
| HTTP automatic listing / one page | 94055 | 85303 | -9.6% | -1.3% | -11% | 8.8% | unestablished at this precision |
| HTTP multipart upload / 64KiB + CRC32C | 762995 | 362089 | -53.3% | -50.4% | -55% | 9.8% | lower time in every pair, beyond control spread |
| HTTP resumable upload / 64KiB + CRC32C | 910404 | 418782 | -54.6% | -50.3% | -56.1% | 3.8% | lower time in every pair, beyond control spread |
| HTTP download / 64KiB + CRC32C | 160449 | 198500 | 23.6% | 23.5% | 23.6% | 5.7% | higher time in every pair, beyond control spread |

## Reproduce

Run these commands from the repository root after installing the pinned
fixtures used by bench/compare.cjs:

```sh
OUTPUT=packages/vgoogle-cloud-storage/bench/isolated/node-isolated.json node packages/vgoogle-cloud-storage/bench/compare.cjs
OUTPUT=packages/vgoogle-cloud-storage/bench/isolated/bun-isolated.json bun packages/vgoogle-cloud-storage/bench/compare.cjs
node scripts/render-bench-report.cjs packages/vgoogle-cloud-storage isolated compare.cjs
```

The renderer verifies the source hashes and recording structure before writing
this page. File hashes are SHA-256; directory hashes cover a sorted recursive
name/hash manifest. Historical reports remain in repository history.
