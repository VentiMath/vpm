# vbody-parser measurements

Each cell shows body-parser 2.4.0 followed by VPM in nanoseconds per call. Four process pairs alternate launch order. Two additional pairs run the upstream control against itself. Arrows indicate that every pair agreed beyond the control spread. A dot means the direction remains uncertain.

| Workload | Node 24.22.1 | Bun 1.4.4 |
| --- | ---: | ---: |
| JSON / 1 KiB | 75,035 → 75,398 · | 64,590 → 65,954 · |
| JSON / 64 KiB | 229,187 → 231,522 · | 193,154 → 192,622 · |
| JSON / verify | 72,905 → 70,736 · | 60,979 → 60,914 · |
| JSON / gzip 64 KiB | 243,421 → 236,470 · | 254,266 → 239,573 · |
| form / flat | 73,967 → 72,126 · | 62,926 → 60,932 · |
| form / nested | 69,799 → 68,319 · | 63,008 → 60,857 · |
| text / UTF-8 13 KiB | 137,373 → 138,707 · | 90,652 → 91,181 · |
| raw / 64 KiB | 89,354 → 85,245 · | 89,580 → 85,804 · |
| JSON / malformed | 81,653 → 81,915 · | 63,528 → 63,695 · |

These are complete HTTP round trips over loopback with a single keep-alive socket, the locked upstream dependency tree and small fixed-shape response summaries. The verify case stores the original bytes like the Functions Framework. No workload showed a consistent difference beyond the controls on either runtime.

[Workloads](compare.cjs) · [Node observations](node24-process.json) · [Bun observations](bun-process.json)
