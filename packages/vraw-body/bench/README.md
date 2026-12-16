# vraw-body measurements

Each cell shows raw-body 3.0.2 followed by VPM in nanoseconds per call. Four process pairs alternate launch order. Two additional pairs run the upstream control against itself. Arrows indicate that every pair agreed beyond the control spread. A dot means the direction remains uncertain.

| Workload | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| Buffer 1 KiB / promise | 980 → 1,005 · | 823 → 891 · |
| Buffer 1 KiB / callback | 1,040 → 1,025 · | 976 → 960 · |
| Buffer 1 KiB / callback + bounds | 1,055 → 1,054 · | 1,000 → 1,031 · |
| Buffer 64 KiB / one chunk | 3,774 → 3,899 · | 3,800 → 3,983 · |
| Buffer 64 KiB / 64 chunks | 9,493 → 8,924 · | 8,486 → 10,549 ↑ |
| UTF-8 1 KiB | 1,466 → 1,506 · | 1,071 → 1,097 · |
| UTF-8 1 KiB / callback + bounds | 1,428 → 1,507 · | 1,148 → 1,196 · |
| UTF-8 16 chunks | 41,834 → 42,227 · | 20,210 → 20,469 · |
| Shift-JIS 8 KiB | 30,593 → 53,297 ↑ | 21,185 → 78,229 ↑ |

These calls include a fresh PassThrough, bounds checks where specified, delivery and result assembly. UTF-8 shows no consistent difference beyond the controls. Bun takes longer on 64 separate binary writes. VPM snapshots each chunk during delivery to tolerate buffer reuse. Shift-JIS decoding remains slower on both runtimes. These timings include the different codec implementations.

[Workloads](compare.cjs) · [Node observations](node24-process.json) · [Bun observations](bun-process.json)
