# Historical benchmark

Superseded shared-process October 2026 measurements.

 on October 26, 2026. Cells are **etag / vetag**, median nanoseconds
per call across seven alternating samples of 50,000 calls after warmup. Inputs
are prepared outside timing and returned tag lengths are consumed.

| Workload | Node 24.22.1 | Bun 1.4.0 |
| --- | ---: | ---: |
| Empty body | 25 / 9 | 19 / 7 |
| Short ASCII | 619 / 386 | 468 / 241 |
| 1 KiB buffer | 952 / 748 | 716 / 644 |
| Approximately 32 KiB Unicode | 68,904 / 68,463 | 33,899 / 30,907 |
| File metadata | 139 / 75 | 74 / 58 |

Short-text tags took 38–49% less time. Larger Unicode hashing was close on Node
and about 9% faster on Bun. The table includes conversion/hashing work but no file
reads or HTTP I/O. Results vary; no application throughput gain is established.

